import Link from "next/link";
import { buttonClass } from "@/components/button-class";

// "Log In" + "Get Started" for the public page headers. On phones the buttons are tighter and the
// primary says "Sign Up", so the logo is never covered (down to 320px).
const compact = "h-10 px-3.5 max-[359px]:px-2 max-[359px]:text-[13px] sm:h-11 sm:px-5";

export function HeaderAuthButtons() {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <Link href="/login" className={buttonClass("secondary", "md", compact)}>
        Log In
      </Link>
      <Link href="/register" className={buttonClass("primary", "md", compact)}>
        <span className="sm:hidden">Sign Up</span>
        <span className="hidden sm:inline">Get Started</span>
      </Link>
    </div>
  );
}
