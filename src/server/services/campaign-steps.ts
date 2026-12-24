import "server-only";
import { sql } from "drizzle-orm";
import { CAMPAIGNS, FORM_STEPS, type CampaignId, type CampaignStep, type EarlierVisits, type FormStep } from "@/lib/campaign";
import { deviceFromUserAgent, type Device } from "@/lib/device";
import { db, schema } from "../db";

export async function recordCampaignStep(campaign: CampaignId, step: CampaignStep, userAgent: string | null) {
  const t = schema.campaignSteps;
  await db
    .insert(t)
    .values({ campaign, step, device: deviceFromUserAgent(userAgent) ?? "unknown", hour: sql`date_trunc('hour', now())` })
    .onConflictDoUpdate({ target: [t.campaign, t.step, t.device, t.hour], set: { hits: sql`${t.hits} + 1` } });
}

/** A new account from an ad visit. Counting must never get in the way of signing up. */
export async function countAdSignup(campaign: CampaignId | undefined, step: "signup_email" | "signup_google", userAgent: string | null) {
  if (campaign) await recordCampaignStep(campaign, step, userAgent).catch((err) => console.error("Ad sign-up not counted:", err));
}

/** `signup`: accounts created, by email or Google. */
export type FunnelStep = "landing" | "register" | "signup" | "onboarding" | "done";
type Steps = Record<FunnelStep, number>;
export interface CampaignFunnel {
  id: string;
  name: string;
  /** First counted hour; null before anything was counted. */
  since: string | null;
  total: Steps & { signupGoogle: number };
  /** On /register, since that started being counted; null until then. `signedUp` is by email, from that hour on. */
  form: (Record<FormStep, number> & { since: string; signedUp: number }) | null;
  /** What the ad brought before our own count, from Vercel Analytics; not part of `total` or `devices`. */
  earlier: { since: string; landing: number; registerAtLeast: number } | null;
  /** Israel-time days, oldest first, without gaps. Home page visits include the earlier ones. */
  days: ({ day: string } & Steps)[];
  devices: ({ device: Device | "unknown" } & Steps)[];
}

const STEP_SUMS = sql`
  coalesce(sum(hits) filter (where step = 'landing'), 0)::int    as landing,
  coalesce(sum(hits) filter (where step = 'register'), 0)::int   as register,
  coalesce(sum(hits) filter (where step in ('signup_email', 'signup_google')), 0)::int as signup,
  coalesce(sum(hits) filter (where step = 'onboarding'), 0)::int as onboarding,
  coalesce(sum(hits) filter (where step = 'done'), 0)::int       as done`;

/** The newest ad's path from the home page to the end of onboarding. */
export async function getCampaignFunnel(): Promise<CampaignFunnel> {
  const { id, name, earlier }: { id: string; name: string; earlier?: EarlierVisits } = CAMPAIGNS[0];
  const earlierDays = Object.entries(earlier?.landingByDay ?? {}).sort(([a], [b]) => a.localeCompare(b));
  const earlierRows = sql.join(earlierDays.map(([day, hits]) => sql` union all select 'landing', ${hits}::int, ${day}::date`), sql``);
  const from = sql`from ${schema.campaignSteps} where campaign = ${id}`;
  const [total, days, devices, form] = await Promise.all([
    db.execute<CampaignFunnel["total"] & { since: string | null }>(sql`select ${STEP_SUMS},
      coalesce(sum(hits) filter (where step = 'signup_google'), 0)::int as "signupGoogle", to_char(min(hour) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as since ${from}`),
    db.execute<{ day: string } & Steps>(sql`
      with s as (select step, hits, (hour at time zone 'Asia/Jerusalem')::date as d ${from}${earlierRows}),
           -- The last two weeks at most, so the bars stay readable.
           span as (select generate_series(greatest(min(d), max(d) - 13), max(d), '1 day')::date as d from s)
      select to_char(span.d, 'YYYY-MM-DD') as day, ${STEP_SUMS} from span left join s using (d) group by span.d order by span.d`),
    db.execute<{ device: Device | "unknown" } & Steps>(sql`select device, ${STEP_SUMS} ${from} group by device`),
    db.execute<{ step: FormStep | "signup_email"; hits: number; since: string }>(sql`
      with s as (select step, hits, hour ${from}), start as (select min(hour) as hour from s where step = 'form')
      select step, sum(hits)::int as hits, to_char(start.hour at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as since
      from s join start on s.hour >= start.hour group by step, start.hour`),
  ]);
  const { since, ...sums } = total.rows[0];
  const hits = (step: FormStep | "signup_email") => form.rows.find((r) => r.step === step)?.hits ?? 0;
  return {
    id,
    name,
    since,
    total: sums,
    form: form.rows.length
      ? { ...(Object.fromEntries(FORM_STEPS.map((s) => [s, hits(s)])) as Record<FormStep, number>), since: form.rows[0].since, signedUp: hits("signup_email") }
      : null,
    earlier: earlier && earlierDays.length ? { since: earlierDays[0][0], landing: earlierDays.reduce((n, [, hits]) => n + hits, 0), registerAtLeast: earlier.registerAtLeast } : null,
    days: days.rows,
    devices: devices.rows,
  };
}
