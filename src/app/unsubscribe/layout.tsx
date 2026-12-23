import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Email settings | Tripfolio",
  description: "Turn off an email from Tripfolio.",
  alternates: { canonical: "/unsubscribe" },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: LayoutProps<"/unsubscribe">) {
  return children;
}
