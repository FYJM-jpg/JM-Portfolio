"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const NAV_ITEMS = [
  { id: "journey", label: "Journey" },
  { id: "projects", label: "Projects" },
] as const;

export type NavId = (typeof NAV_ITEMS)[number]["id"];

export default function SiteNav({
  activeNav,
  onNavigate,
}: {
  activeNav: NavId;
  onNavigate: (id: NavId) => void;
}) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("");

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const go = (id: NavId) => {
    setOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header
        className="site-nav fixed top-0 left-0 right-0 z-40 border-b backdrop-blur-xl"
        style={{
          background: "rgba(15, 23, 42, 0.82)",
          borderColor: "var(--border-color)",
          paddingTop: "env(safe-area-inset-top, 0px)",
        }}
      >
        {/* Status bar — reference-style */}
        <div
          className="hidden sm:flex items-center justify-between px-4 md:px-6 h-7 text-[10px] font-mono border-b"
          style={{ borderColor: "var(--border-color)", color: "#52525b" }}
        >
          <span>
            <a href="/portfolio" className="hover:underline">~/jm/portfolio</a>
            <span className="text-[#333344]"> · main</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#27c93f] animate-pulse" />
              <span style={{ color: "var(--neon-green)" }}>LIVE</span>
            </span>
            <span className="tabular-nums">{time}</span>
          </span>
        </div>

        <div className="site-nav__inner max-w-5xl mx-auto flex items-center justify-between px-4 md:px-6 h-12 md:h-14">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="group flex items-center gap-1.5 font-display font-bold text-sm md:text-base tracking-tight min-w-0"
            style={{ color: "var(--text-primary)" }}
          >
            <span className="text-[var(--neon-cyan)] neon-text shrink-0">$</span>
            <span className="group-hover:text-[var(--neon-cyan)] transition-colors truncate">JM</span>
            <span className="text-[#333344] shrink-0">_</span>
            <span className="cursor-blink hidden sm:inline" />
          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => go(t.id)}
                className="relative px-3.5 py-1.5 text-xs rounded font-mono tracking-wide transition-all"
                style={{
                  color: activeNav === t.id ? "var(--neon-cyan)" : "#52525b",
                  background: activeNav === t.id ? "rgba(0,240,255,0.06)" : "transparent",
                  border: `1px solid ${activeNav === t.id ? "rgba(0,240,255,0.2)" : "transparent"}`,
                }}
              >
                {activeNav === t.id && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded"
                    style={{ background: "rgba(0,240,255,0.05)" }}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            ))}
          </nav>

          {/* Mobile: LIVE + menu */}
          <div className="flex md:hidden items-center gap-3">
            <span className="text-[9px] font-mono text-[#52525b] tabular-nums">{time}</span>
            <button
              type="button"
              aria-label={open ? "关闭菜单" : "打开菜单"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="site-nav__burger"
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="关闭菜单"
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.nav
              className="fixed top-0 right-0 z-50 h-full w-[min(280px,85vw)] flex flex-col md:hidden"
              style={{
                background: "rgba(13,13,20,0.98)",
                borderLeft: "1px solid var(--border-color)",
                paddingTop: "calc(env(safe-area-inset-top, 0px) + 3.5rem)",
                paddingBottom: "env(safe-area-inset-bottom, 0px)",
              }}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
            >
              <p className="px-5 pb-3 text-[10px] font-mono text-[#52525b] border-b" style={{ borderColor: "var(--border-color)" }}>
                ~/jm/portfolio · navigate
              </p>
              <div className="flex flex-col gap-1 p-3 flex-1">
                {NAV_ITEMS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => go(t.id)}
                    className="text-left px-4 py-3 rounded-lg text-sm font-mono transition-colors"
                    style={{
                      color: activeNav === t.id ? "var(--neon-cyan)" : "#a1a1aa",
                      background: activeNav === t.id ? "rgba(0,240,255,0.08)" : "transparent",
                      border: `1px solid ${activeNav === t.id ? "rgba(0,240,255,0.15)" : "transparent"}`,
                    }}
                  >
                    <span className="text-[#52525b] mr-2">{">"}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
