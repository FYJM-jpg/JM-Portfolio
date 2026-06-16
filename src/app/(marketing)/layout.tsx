import type { Metadata } from "next";
import { IBM_Plex_Sans, Syne } from "next/font/google";
import "./landing.css";

const syne = Syne({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-landing-display",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-landing-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Jamie Fu — AI Product · Builder",
  description:
    "AI 产品负责人 · 从 0 到 1 孵化 Agent 与全栈落地 · 华为财经风控 · McGill",
};

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`landing-root ${syne.variable} ${ibmPlexSans.variable}`}
      style={{
        ["--ld-font-display" as string]: "var(--font-landing-display), sans-serif",
        ["--ld-font-body" as string]: "var(--font-landing-body), sans-serif",
      }}
    >
      {children}
    </div>
  );
}
