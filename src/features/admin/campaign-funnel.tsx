import { DEVICE_LABEL } from "@/lib/device";
import type { CampaignFunnel, FunnelStep } from "@/server/services/campaign-steps";
import { DEVICE_COLOR, DEVICE_ORDER, dateTime, fmt } from "./admin-format";

/**
 * The newest ad's path: home page → register → signed up → onboarding → done. Every funnel slice is labeled, so its
 * color is decoration; device colors are the shared ones. Every number is printed as text.
 */
const STEPS: { key: FunnelStep; label: string; short: string }[] = [
  { key: "landing", label: "נכנסו לאתר", short: "נכנסו" },
  { key: "register", label: "הגיעו לעמוד ההרשמה", short: "הרשמה" },
  { key: "signup", label: "נרשמו", short: "נרשמו" },
  { key: "onboarding", label: "הגיעו ל-onboarding", short: "onboarding" },
  { key: "done", label: "סיימו onboarding", short: "סיימו" },
];

const dayLabel = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "numeric", timeZone: "UTC" });
/** Share of `of`, or null when there's nothing to divide by, or when `of` started being counted later. */
const share = (n: number, of: number) => (of && n <= of ? n / of : null);
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);

/** Each step is a slice of the funnel, narrowing from TOP to BOTTOM percent of the width. */
const TOP = 100;
const BOTTOM = 46;
const SLICE_COLOR: Record<FunnelStep, string> = {
  landing: "bg-[#2563eb]",
  register: "bg-[#c2410c]",
  signup: "bg-[#6d28d9]",
  onboarding: "bg-[#db2777]",
  done: "bg-[#047857]",
};

/** The slices' shape is fixed, so the small last steps stay readable; the numbers and shares are the data. */
function Funnel({ total }: { total: CampaignFunnel["total"] }) {
  const edge = (i: number) => (100 - (TOP - ((TOP - BOTTOM) * i) / STEPS.length)) / 2;
  const waiting = total.signup - total.onboarding;
  return (
    <div>
      <ol className="grid gap-1">
        {STEPS.map((s, i) => (
          <li
            key={s.key}
            className={`flex h-20 flex-col items-center justify-center text-white ${SLICE_COLOR[s.key]}`}
            style={{ clipPath: `polygon(${edge(i)}% 0, ${100 - edge(i)}% 0, ${100 - edge(i + 1)}% 100%, ${edge(i + 1)}% 100%)` }}
          >
            <span className="text-xs font-medium sm:text-sm">{s.label}</span>
            <span className="text-2xl leading-tight font-bold tabular-nums">
              {fmt.format(total[s.key])}
              {i > 0 && <span className="text-base font-semibold"> ({pct(share(total[s.key], total[STEPS[i - 1].key]))})</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-center text-xs text-muted">האחוז בסוגריים הוא מתוך השלב שמעליו</p>
      <p className="mt-3 rounded-xl bg-surface-2 px-4 py-3 text-sm">
        מתוך {fmt.format(total.signup)} שנרשמו: {fmt.format(total.signup - total.signupGoogle)} במייל, וצריכים ללחוץ על הכפתור במייל, ו-{fmt.format(total.signupGoogle)} עם Google, שממשיכים ישר.
        {waiting > 0 && <strong> {fmt.format(waiting)} עוד לא לחצו על הכפתור במייל.</strong>}
      </p>
    </div>
  );
}

function Ring({ label, value }: { label: string; value: number | null }) {
  const R = 42;
  const length = 2 * Math.PI * R;
  const filled = Math.min(1, value ?? 0) * length;
  return (
    <figure className="flex flex-col items-center gap-2 text-center">
      <svg viewBox="0 0 100 100" className="size-24 sm:size-28" role="img" aria-label={`${label}: ${pct(value)}`}>
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="9" className="stroke-brand-soft" />
        {filled > 0 && (
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="9" strokeDasharray={`${filled} ${length}`} transform="rotate(-90 50 50)" className="stroke-brand" />
        )}
        <text x="50" y="57" textAnchor="middle" className="fill-fg text-[20px] font-bold">
          {pct(value)}
        </text>
      </svg>
      <figcaption className="text-xs text-muted">{label}</figcaption>
    </figure>
  );
}

/** One small bar chart per step, each on its own scale: the later steps are too small to share one. */
function Days({ days }: { days: CampaignFunnel["days"] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-3 lg:grid-cols-5">
      {STEPS.map((s) => {
        const max = Math.max(1, ...days.map((d) => d[s.key]));
        return (
          <div key={s.key}>
            <h4 className="text-xs text-muted">{s.label}</h4>
            <div className="mt-2 flex h-28 items-end gap-1 border-b border-border" dir="ltr">
              {days.map((d) => (
                <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${dayLabel.format(new Date(d.day))}: ${d[s.key]}`}>
                  <span className="text-xs tabular-nums">{d[s.key] ? fmt.format(d[s.key]) : ""}</span>
                  <span className="w-full max-w-10 rounded-t-[4px] bg-brand" style={{ height: `${(d[s.key] / max) * 80}%`, minHeight: d[s.key] ? 4 : 0 }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-1 text-[11px] text-muted" dir="ltr">
              {days.map((d, i) => (
                <span key={d.day} className="min-w-0 flex-1 text-center tabular-nums">
                  {days.length <= 7 || i % 3 === 0 ? dayLabel.format(new Date(d.day)) : ""}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Devices({ devices, landing }: { devices: CampaignFunnel["devices"]; landing: number }) {
  const rows = DEVICE_ORDER.flatMap((key) => devices.filter((d) => d.device === key));
  return (
    <div>
      <div className="flex h-5 gap-0.5 overflow-hidden rounded-full bg-surface-2">
        {rows.map((d) => d.landing > 0 && <span key={d.device} className={DEVICE_COLOR[d.device]} style={{ width: `${(d.landing / landing) * 100}%` }} title={`${DEVICE_LABEL[d.device]}: ${d.landing}`} />)}
      </div>
      <div className="mt-3 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th className="pb-1.5 text-start font-medium">מכשיר</th>
            {STEPS.map((s) => (
              <th key={s.key} className="ps-2 pb-1.5 text-end font-medium">{s.short}</th>
            ))}
            <th className="ps-2 pb-1.5 text-end font-medium">הגיעו לסוף</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((d) => (
            <tr key={d.device} className="border-t border-border">
              <td className="py-1.5 whitespace-nowrap">
                <span className={`me-2 inline-block size-2.5 rounded-sm ${DEVICE_COLOR[d.device]}`} />
                {DEVICE_LABEL[d.device]}
              </td>
              {STEPS.map((s) => (
                <td key={s.key} className="py-1.5 text-end">{fmt.format(d[s.key])}</td>
              ))}
              <td className="py-1.5 text-end font-bold">{pct(share(d.done, d.landing))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

/** What people did on the sign-up page: never tried, or tried and got stuck. */
function SignupForm({ form }: { form: CampaignFunnel["form"] }) {
  const rows = form && [
    { label: "ראו את עמוד ההרשמה", n: form.form },
    { label: "יצאו בלי לגעת בכלום", n: Math.max(0, form.form - form.form_start) },
    { label: "התחילו (הקלידו או לחצו על כפתור)", n: form.form_start },
    { label: "לחצו על Create Account", n: form.press_email },
    { label: "קיבלו שגיאה", n: form.form_error },
    { label: "נרשמו במייל", n: form.signedUp },
    { label: "לחצו על Google", n: form.press_google },
  ];
  return (
    <div className="mt-8">
      <h3 className="text-sm font-medium">מה עשו בעמוד ההרשמה</h3>
      {form && rows ? (
        <>
          <p className="mt-0.5 mb-3 text-xs text-muted">נספר מ-{dateTime.format(new Date(form.since))} · האחוז הוא מתוך מי שראו את העמוד מאז</p>
          <ul className="grid gap-2.5">
            {rows.map((r) => (
              <li key={r.label} className="text-sm">
                <div className="flex justify-between gap-3">
                  <span>{r.label}</span>
                  <span className="font-bold tabular-nums">
                    {fmt.format(r.n)} <span className="font-normal text-muted">({pct(share(r.n, form.form))})</span>
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(share(r.n, form.form) ?? 0) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {form.form_error > 0 && (
            <p className="mt-3 rounded-xl bg-surface-2 px-4 py-3 text-sm">
              השגיאות: {fmt.format(form.error_email)} באימייל, {fmt.format(form.error_password)} בסיסמה, {fmt.format(form.error_other)} אחרות. אותו ביקור יכול להופיע ביותר מאחת, וגם מי שקיבל שגיאה יכול היה להצליח אחר כך.
            </p>
          )}
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">יופיע כאן אחרי הכניסה הבאה מהמודעה לעמוד ההרשמה.</p>
      )}
    </div>
  );
}

/** Everyone the ad brought since it started: the earlier visitors from Vercel, plus our own count. */
function SinceStart({ earlier, counted }: { earlier: NonNullable<CampaignFunnel["earlier"]>; counted: number }) {
  return (
    <div className="mt-5 rounded-xl bg-surface-2 p-4">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-4xl font-bold tabular-nums">{fmt.format(earlier.landing + counted)}</span>
        <span className="text-sm font-medium">נכנסו מהמודעה מאז שהתחילה, ב-{dayLabel.format(new Date(earlier.since))}</span>
      </p>
      <p className="mt-2 text-sm">
        {fmt.format(earlier.landing)} לפני שהפאנל התחיל לספור (לפי Vercel) + {fmt.format(counted)} מאז
      </p>
      <p className="mt-1 text-xs text-muted">
        מתוך ה-{fmt.format(earlier.landing)}, לפחות {fmt.format(earlier.registerAtLeast)} הגיעו להרשמה. Vercel מאבד את המודעה במעבר בין עמודים, אז המספר האמיתי כנראה גבוה יותר, וכמה הגיעו ל-onboarding לא ידוע.
        לכן השלבים והאחוזים למטה הם רק מאז שהפאנל סופר.
      </p>
    </div>
  );
}

export function CampaignFunnelPanel({ funnel }: { funnel: CampaignFunnel }) {
  const { total: t, since, earlier } = funnel;
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-lg font-bold">המודעה האחרונה: {funnel.name}</h2>
      <p className="mt-0.5 text-xs text-muted">
        רק מי שנכנס מהקישור של המודעה (<bdi dir="ltr">{funnel.id}</bdi>) · ביקורים, לא אנשים ·{" "}
        {since ? `נספר מ-${dateTime.format(new Date(since))}` : "הפאנל עוד לא ספר ביקורים"}
      </p>
      {earlier && <SinceStart earlier={earlier} counted={t.landing} />}
      {since ? (
        <div className="mt-5 grid gap-8 lg:grid-cols-2">
          <Funnel total={t} />
          <div className="grid content-start gap-7">
            <div>
              <h3 className="mb-3 text-sm font-medium">אחוזי מעבר</h3>
              <div className="grid grid-cols-3 gap-x-2 gap-y-5">
                <Ring label="מהכניסה לעמוד ההרשמה" value={share(t.register, t.landing)} />
                <Ring label="מעמוד ההרשמה לנרשמו" value={share(t.signup, t.register)} />
                <Ring label="מנרשמו ל-onboarding" value={share(t.onboarding, t.signup)} />
                <Ring label="מ-onboarding לסיום" value={share(t.done, t.onboarding)} />
                <Ring label="מההתחלה ועד הסוף" value={share(t.done, t.landing)} />
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium">לפי מכשיר</h3>
              <Devices devices={funnel.devices} landing={t.landing} />
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">השלבים והאחוזים יופיעו כאן אחרי הכניסה הבאה מהמודעה.</p>
      )}
      <SignupForm form={funnel.form} />
      {funnel.days.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-3 text-sm font-medium">לפי יום</h3>
          <Days days={funnel.days} />
        </div>
      )}
    </section>
  );
}
