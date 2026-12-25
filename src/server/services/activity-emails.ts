import "server-only";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { after } from "next/server";
import { db, schema } from "../db";
import { env } from "../env";
import { HttpError } from "../http/errors";
import { ACCOUNT_LIMITS, rateLimit } from "../http/rate-limit";
import { mailHtml, sendMail } from "./mailer";
import { oneLine } from "@/lib/validation";

/**
 * Emails about activity: new followers (and follow requests), and unread messages. On by default,
 * each with its own switch in Settings and an unsubscribe link that works signed out.
 *
 * - Followers: the first one is emailed right away, then at most one email a day; the daily cron
 *   collects the rest. Nobody is emailed about the same follower twice.
 * - Messages: one email per unread stretch of a chat, not one per message, and at most five a day
 *   to one person. It waits half a minute
 *   and is skipped if the message was read by then (an open chat marks it read within seconds). What the message says is never in the email.
 *
 * Every send is claimed in `activity_emails` first, so two requests at once can't both send.
 */

/** Under a day, so the cron (same time every day) isn't held back by yesterday's email. */
const FOLLOW_GAP = sql`interval '20 hours'`;
/** Older follows / messages than this aren't news any more. */
const FRESH = sql`interval '7 days'`;

/** Time to read (or unsend) a message before it's emailed. Routes that send messages set maxDuration above it. */
export const MESSAGE_EMAIL_DELAY_MS = 30_000;

/** Run after the response is sent, so the person following or writing never waits for an email. */
export function inBackground(task: () => Promise<unknown>, delayMs = 0) {
  after(async () => {
    try {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      await task();
    } catch (err) {
      console.error("Activity email failed:", err);
    }
  });
}

interface Person extends Record<string, unknown> {
  username: string;
  first_name: string;
  last_name: string;
}

/**
 * Names are typed by users (or come from Google): keep them on one line, and a word joiner after
 * dots (look-alikes too) and slashes keeps mail apps from turning one into a link.
 */
const noLink = (s: string) => oneLine(s).replace(/[.:/。．｡]/g, "$&\u2060");

/** "Traveler" is sign-up's placeholder until the user sets a name. */
const nameOf = (p: Person) => noLink(p.first_name === "Traveler" && !p.last_name ? `@${p.username}` : `${p.first_name} ${p.last_name}`);

type Recipient = Pick<typeof schema.users.$inferSelect, "email" | "firstName" | "unsubscribeToken">;
export type UnsubscribeKind = "follows" | "messages";

async function send(to: Recipient, kind: UnsubscribeKind, mail: { subject: string; line: string; button: { label: string; url: string } }) {
  const greeting = to.firstName && to.firstName !== "Traveler" ? `Hi ${noLink(to.firstName)},` : "Hi,";
  const query = `t=${to.unsubscribeToken}&k=${kind}`;
  const footer = `You get this because ${kind === "follows" ? "Follower emails" : "Message emails"} is on in your Tripfolio settings.`;
  const footerLink = { label: "Turn it off", url: `${env.appUrl}/unsubscribe?${query}` };
  await sendMail({
    to: to.email,
    subject: mail.subject,
    text: `${greeting}\n\n${mail.line}\n\n${mail.button.label}: ${mail.button.url}\n\n${footer} ${footerLink.label}: ${footerLink.url}`,
    html: mailHtml({ greeting, lines: [mail.line], button: mail.button, footer, footerLink }),
    unsubscribeUrl: `${env.appUrl}/api/unsubscribe?${query}`,
  });
}

// ─── Followers ───────────────────────────────────────────────────────────────

/** Recent follows (or requests) by confirmed accounts that `u` hasn't been emailed about. */
const newFollowsSql = sql`
  FROM ${schema.follows} f
  JOIN ${schema.users} a ON a.id = f.follower_id AND a.email_verified_at IS NOT NULL
  WHERE f.following_id = u.id AND f.created_at > now() - ${FRESH}
    AND NOT EXISTS (SELECT 1 FROM ${schema.activityEmails} e WHERE e.user_id = u.id AND e.kind = 'FOLLOW' AND e.actor_user_id = f.follower_id)`;

export async function emailNewFollowers(userId: string) {
  const claimed = await db.transaction(async (tx) => {
    // The row lock makes two follows at once take turns, so the second sees the first one's email.
    const [to] = await tx.select().from(schema.users).where(eq(schema.users.id, userId)).for("update");
    if (!to?.emailVerifiedAt || to.isTestUser || !to.notifyFollows || !to.emailFollows) return null;
    const { rows: recent } = await tx.execute(sql`
      SELECT 1 FROM ${schema.activityEmails} WHERE user_id = ${userId} AND kind = 'FOLLOW' AND sent_at > now() - ${FOLLOW_GAP} LIMIT 1`);
    if (recent.length) return null;
    const { rows } = await tx.execute<Person & { id: string; status: "PENDING" | "ACCEPTED" }>(sql`
      SELECT a.id, a.username, a.first_name, a.last_name, f.status
      FROM ${schema.users} u CROSS JOIN LATERAL (SELECT f.* ${newFollowsSql}) f JOIN ${schema.users} a ON a.id = f.follower_id
      WHERE u.id = ${userId} ORDER BY f.created_at DESC`);
    if (!rows.length) return null;
    await tx.insert(schema.activityEmails).values(rows.map((r) => ({ userId, actorUserId: r.id, kind: "FOLLOW" as const }))).onConflictDoNothing();
    return { to, people: rows };
  });
  if (!claimed) return false;

  const { to, people } = claimed;
  const [first] = people;
  const others = people.length - 1;
  const who = others ? `${nameOf(first)} and ${others} ${others === 1 ? "other" : "others"}` : nameOf(first);
  const requests = people.some((p) => p.status === "PENDING");
  await send(
    to,
    "follows",
    requests
      ? {
          subject: `${who} asked to follow you`,
          line: `${who} asked to follow you on Tripfolio. Accept to let them see your map and trips.`,
          button: { label: others ? "See requests" : "See the request", url: `${env.appUrl}/friends?tab=requests` },
        }
      : {
          subject: `${who} started following you`,
          line: `${who} started following you on Tripfolio. See where they've been, and follow back to compare maps.`,
          button: others
            ? { label: "See your new followers", url: `${env.appUrl}/notifications` }
            : { label: "See their map", url: `${env.appUrl}/u/${first.username}` },
        },
  );
  return true;
}

// ─── Messages ────────────────────────────────────────────────────────────────

/**
 * Caps message emails to one person across all senders, so many accounts writing at once can't
 * flood an inbox or use up the sending quota. Over it the email is skipped, not held for later.
 */
async function underMessageCap(userId: string) {
  try {
    await rateLimit(`email:messages:${userId}`, ACCOUNT_LIMITS.messageEmail);
    return true;
  } catch (err) {
    if (err instanceof HttpError && err.code === "RATE_LIMITED") return false;
    throw err;
  }
}

/** Tell the other person in the chat that `senderId` wrote to them. */
export async function emailNewMessage(conversationId: string, senderId: string) {
  const { rows } = await db.execute<Person & { user_id: string; state: string; initiator_id: string }>(sql`
    SELECT m.user_id, a.username, a.first_name, a.last_name, c.state, c.initiator_id
    FROM ${schema.conversationMembers} m
    JOIN ${schema.conversations} c ON c.id = m.conversation_id
    JOIN ${schema.users} a ON a.id = ${senderId}
    JOIN ${schema.users} u ON u.id = m.user_id
    WHERE m.conversation_id = ${conversationId} AND m.user_id <> ${senderId}
      AND u.email_messages AND NOT u.is_test_user AND u.email_verified_at IS NOT NULL
      AND EXISTS (SELECT 1 FROM ${schema.messages} x WHERE x.conversation_id = c.id AND x.sender_id = ${senderId} AND x.deleted_at IS NULL
        AND x.created_at > m.last_read_at AND (m.cleared_at IS NULL OR x.created_at > m.cleared_at))`);
  const chat = rows[0];
  if (!chat) return false;

  // Again only if they read the chat since the last email (and an hour passed), or it's been a day.
  const { rows: claimed } = await db.execute(sql`
    INSERT INTO ${schema.activityEmails} AS e (user_id, actor_user_id, kind) VALUES (${chat.user_id}, ${senderId}, 'MESSAGE')
    ON CONFLICT (user_id, kind, actor_user_id) DO UPDATE SET sent_at = now()
    WHERE e.sent_at < now() - interval '1 day'
      OR (e.sent_at < now() - interval '1 hour' AND e.sent_at < (
        SELECT last_read_at FROM ${schema.conversationMembers} WHERE conversation_id = ${conversationId} AND user_id = ${chat.user_id}))
    RETURNING 1`);
  if (!claimed.length) return false;
  // After the claim, so only emails that would really go out count towards the cap.
  if (!(await underMessageCap(chat.user_id))) return false;

  const to =await db.query.users.findFirst({ where: eq(schema.users.id, chat.user_id) });
  if (!to) return false;
  const name = nameOf(chat);
  const request = chat.state === "REQUEST" && chat.initiator_id === senderId;
  await send(to, "messages", {
    subject: request ? `${name} wants to send you a message` : `New message from ${name}`,
    line: request ? `${name} sent you a message request on Tripfolio. Read it and decide if you want to reply.` : `${name} sent you a message on Tripfolio.`,
    button: { label: "Read the message", url: `${env.appUrl}/messages/t/${chat.username}` },
  });
  return true;
}

// ─── Daily cron ──────────────────────────────────────────────────────────────

/** Sends what was held back: followers past the first of the day, and messages too close to the chat's previous email. */
export async function sendHeldActivityEmails() {
  const { rows: users } = await db.execute<{ id: string }>(sql`SELECT u.id FROM ${schema.users} u WHERE EXISTS (SELECT 1 ${newFollowsSql})`);
  const { rows: chats } = await db.execute<{ conversation_id: string; sender_id: string }>(sql`
    SELECT DISTINCT x.conversation_id, x.sender_id
    FROM ${schema.messages} x
    JOIN ${schema.conversationMembers} m ON m.conversation_id = x.conversation_id AND m.user_id <> x.sender_id
    LEFT JOIN ${schema.activityEmails} e ON e.user_id = m.user_id AND e.actor_user_id = x.sender_id AND e.kind = 'MESSAGE'
    WHERE x.deleted_at IS NULL AND x.created_at > now() - ${FRESH} AND x.created_at > m.last_read_at
      AND (m.cleared_at IS NULL OR x.created_at > m.cleared_at) AND (e.sent_at IS NULL OR x.created_at > e.sent_at)
      AND NOT EXISTS (SELECT 1 FROM ${schema.blocks} b WHERE (b.blocker_id = m.user_id AND b.blocked_id = x.sender_id) OR (b.blocker_id = x.sender_id AND b.blocked_id = m.user_id))`);
  let follows = 0;
  let messages = 0;
  for (const u of users) if (await emailNewFollowers(u.id)) follows++;
  for (const c of chats) if (await emailNewMessage(c.conversation_id, c.sender_id)) messages++;
  return { follows, messages };
}

// ─── Unsubscribe ─────────────────────────────────────────────────────────────

/** Turns one kind of email off. An unknown token changes nothing and isn't reported. */
export async function unsubscribe(token: string, kind: UnsubscribeKind) {
  await db
    .update(schema.users)
    .set(kind === "follows" ? { emailFollows: false } : { emailMessages: false })
    .where(and(eq(schema.users.unsubscribeToken, token), isNotNull(schema.users.emailVerifiedAt)));
}
