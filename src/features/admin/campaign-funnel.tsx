import type { CampaignStep } from "@/lib/campaign";
import { DEVICE_LABEL } from "@/lib/device";
import type { CampaignFunnel } from "@/server/services/campaign-steps";
import { DEVICE_COLOR, DEVICE_ORDER, dateTime, fmt } from "./admin-format";

/**
 * The newest ad's path: home page → register → onboarding. One hue throughout (the steps are one
 * measure, getting smaller); device colors are the shared ones. Every number is printed as text.
 */
const STEPS: { key: CampaignStep; label: string; path: string }[] = [
  { key: "landing", label: "הגיעו לדף הראשי", path: "/" },
  { key: "register", label: "הגיעו להרשמה", path: "/register" },
  { key: "onboarding", label: "הגיעו ל-onboarding", path: "/onboarding" },
];

const dayLabel = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "numeric", timeZone: "UTC" });
/** Share of `of`, or null when there's nothing to divide by. */
const share = (n: number, of: number) => (of ? n / of : null);
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);

function Funnel({ total }: { total: CampaignFunnel["total"] }) {
  const max = Math.max(1, ...STEPS.map((s) => total[s.key]));
  return (
    <ol className="grid">
      {STEPS.map((s, i) => {
        const value = total[s.key];
        const prev = i ? total[STEPS[i - 1].key] : 0;
        return (
          <li key={s.key}>
            {i > 0 && (
              <div className="flex items-center justify-center gap-2 py-2 text-sm">
                <span aria-hidden className="text-muted">↓</span>
                <span className="font-bold tabular-nums">{pct(share(value, prev))}</span>
                <span className="text-muted">המשיכו{prev > value && ` · ${fmt.format(prev - value)} עצרו כאן`}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">
                {s.label} <bdi dir="ltr" className="text-xs text-muted">{s.path}</bdi>
              </span>
              <span className="text-xs text-muted tabular-nums">{pct(share(value, total.landing))} מהמבקרים</span>
            </div>
            <div className="relative mt-1.5 flex h-14 items-center justify-center rounded-xl bg-surface-2">
              <div className="h-full rounded-xl bg-brand" style={{ width: `${(value / max) * 100}%`, minWidth: value ? 4 : 0 }} />
              <span className="absolute rounded-full bg-surface px-3 py-0.5 text-xl font-bold tabular-nums shadow-soft">{fmt.format(value)}</span>
            </div>
          </li>
        );
      })}
    </ol>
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
    <div className="grid gap-6 sm:grid-cols-3 sm:gap-10">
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
      <table className="mt-3 w-full text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th className="pb-1.5 text-start font-medium">מכשיר</th>
            <th className="pb-1.5 text-end font-medium">דף ראשי</th>
            <th className="pb-1.5 text-end font-medium">הרשמה</th>
            <th className="pb-1.5 text-end font-medium">onboarding</th>
            <th className="pb-1.5 text-end font-medium">הגיעו לסוף</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((d) => (
            <tr key={d.device} className="border-t border-border">
              <td className="py-1.5">
                <span className={`me-2 inline-block size-2.5 rounded-sm ${DEVICE_COLOR[d.device]}`} />
                {DEVICE_LABEL[d.device]}
              </td>
              <td className="py-1.5 text-end">{fmt.format(d.landing)}</td>
              <td className="py-1.5 text-end">{fmt.format(d.register)}</td>
              <td className="py-1.5 text-end">{fmt.format(d.onboarding)}</td>
              <td className="py-1.5 text-end font-bold">{pct(share(d.onboarding, d.landing))}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
              <div className="grid grid-cols-3 gap-2">
                <Ring label="מהדף הראשי להרשמה" value={share(t.register, t.landing)} />
                <Ring label="מההרשמה ל-onboarding" value={share(t.onboarding, t.register)} />
                <Ring label="מההתחלה ועד הסוף" value={share(t.onboarding, t.landing)} />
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
      {funnel.days.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-3 text-sm font-medium">לפי יום</h3>
          <Days days={funnel.days} />
        </div>
      )}
    </section>
  );
}
