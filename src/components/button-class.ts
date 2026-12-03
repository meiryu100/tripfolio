import { cn } from "@/lib/utils";

// Button styles live outside the client-only ui.tsx so server components can use them too.

export type Variant = "primary" | "secondary" | "ghost" | "danger" | "visited" | "wishlist";
export type Size = "sm" | "md" | "lg";

// "Sky": every button is a pill; the primary is one solid blue (no gradient), the rest are calm.
const variants: Record<Variant, string> = {
  primary: "bg-brand text-brand-fg shadow-soft hover:shadow-glow hover:brightness-105 active:shadow-pressed",
  secondary: "bg-surface text-fg border border-border shadow-soft hover:bg-surface-2 active:shadow-pressed",
  ghost: "text-fg hover:bg-surface-2 active:shadow-pressed",
  danger: "bg-danger text-white shadow-soft hover:brightness-110 active:shadow-pressed",
  visited: "bg-visited text-on-status shadow-soft hover:brightness-110 active:shadow-pressed",
  wishlist: "bg-wishlist text-on-status shadow-soft hover:brightness-110 active:shadow-pressed",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-13 px-7 text-base gap-2",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center rounded-full font-bold transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] select-none whitespace-nowrap active:translate-y-px",
    "disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-bright",
    variants[variant],
    sizes[size],
    className,
  );
}
