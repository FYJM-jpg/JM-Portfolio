import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "JM // Terminal",
  description: "AI Product Manager · Builder · Women in Tech — Cyberpunk Portfolio",
};

export default function PortfolioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
