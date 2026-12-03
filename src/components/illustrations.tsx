import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Flat pastel travel scene for the "Sky" look: a small round world with mountains, hills and a
 * lake, clouds drifting past and a plane on a dashed route. Decorative; colors come from the
 * --ill-* theme tokens so it has a night version in dark mode.
 */
export function SkyScene({ className, plane = true }: { className?: string; plane?: boolean }) {
  const id = useId().replace(/:/g, "");
  const clip = `sky-world-${id}`;
  return (
    <svg viewBox="0 0 400 320" className={cn("block", className)} aria-hidden fill="none">
      <defs>
        <clipPath id={clip}>
          <circle cx="200" cy="170" r="138" />
        </clipPath>
      </defs>

      {/* The little world */}
      <circle cx="200" cy="170" r="138" fill="var(--ill-sky)" />
      <g clipPath={`url(#${clip})`}>
        <circle cx="262" cy="104" r="24" fill="var(--ill-sun)" />
        {/* Far range with snow caps */}
        <path d="M40 230 L118 128 L160 176 L214 104 L262 168 L300 132 L372 230 Z" fill="var(--ill-mtn-far)" />
        <path d="M118 128 L102 149 L114 146 L124 156 L134 145 Z M214 104 L196 128 L210 124 L220 134 L232 124 Z M300 132 L288 148 L298 146 L306 152 L312 146 Z" fill="var(--ill-snow)" />
        {/* Near range */}
        <path d="M20 250 L96 176 L150 224 L208 160 L278 232 L318 196 L390 250 Z" fill="var(--ill-mtn-near)" />
        {/* Rolling hills and a lake */}
        <path d="M40 252 C100 214 150 226 206 240 C262 254 312 222 372 236 L372 320 L40 320 Z" fill="var(--ill-hill-far)" />
        <path d="M30 280 C96 250 150 262 214 272 C270 281 318 256 380 266 L380 320 L30 320 Z" fill="var(--ill-hill-near)" />
        <ellipse cx="236" cy="272" rx="38" ry="7" fill="var(--ill-lake)" />
        {/* A few pines */}
        <path d="M108 262 l9 -24 l9 24 Z M124 266 l7 -18 l7 18 Z M300 254 l8 -22 l8 22 Z" fill="var(--ill-pine)" />
      </g>

      {/* Clouds drift outside the world too */}
      <g fill="var(--ill-cloud)">
        <path d="M58 126 a18 18 0 0 1 34 -6 a14 14 0 0 1 22 12 h-56 Z" />
        <path d="M286 196 a16 16 0 0 1 30 -5 a12 12 0 0 1 20 11 h-50 Z" />
        <path d="M150 58 a12 12 0 0 1 22 -4 a9 9 0 0 1 15 8 h-37 Z" opacity="0.9" />
      </g>

      {plane && (
        <>
          <path d="M44 214 C90 120 190 70 300 66" stroke="var(--ill-route)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2 9" />
          {/* Plane, pointing along the route */}
          <g transform="translate(318 62) rotate(-8)">
            <path d="M-26 0 L10 -3 Q18 -3 20 0 Q18 3 10 3 L-26 0 Z" fill="var(--ill-plane)" />
            <path d="M-4 -2 L-14 -16 L-8 -16 L6 -2 Z M-4 2 L-14 16 L-8 16 L6 2 Z" fill="var(--ill-plane-wing)" />
            <path d="M-22 -1 L-27 -9 L-23 -9 L-17 -1 Z" fill="var(--ill-plane-wing)" />
          </g>
        </>
      )}
    </svg>
  );
}
