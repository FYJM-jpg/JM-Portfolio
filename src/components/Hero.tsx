"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { summaryToAboutLines, type SiteProfile, type SiteData } from "@/lib/projects";

const DEFAULT_HERO = {
  name: "Jamie",
  fullTitle: "AI Product Manager & Builder",
  location: "Shenzhen, CN",
  taglines: [
    "I build things that matter.",
    "Vibe Coding practitioner.",
    "Women in Tech advocate.",
  ],
  links: [
    { label: "GitHub", href: "https://github.com/FYJM-jpg", icon: "gh" },
    { label: "Email", href: "mailto:yangjingming.fu@gmail.com", icon: "mail" },
    { label: "小红书", href: "非要芥末", icon: "xhs" },
    { label: "微信", href: "18140053530", icon: "wx" },
  ],
  badges: ["Huawei", "McGill QS#27", "WiT", "Vibe Coder", "Stacy Moon", "RoarCycle"],
};

/* ── Social link helpers ─────────────────────── */
type HeroLink = { label: string; href: string; icon: string };

function isClipboardLink(link: HeroLink): boolean {
  if (link.icon === "xhs" || link.icon === "wx") return true;
  const href = link.href.trim();
  if (!href || href === "#") return false;
  return !href.startsWith("http") && !href.startsWith("mailto:") && !href.startsWith("tel:");
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function HeroSocialLink({
  link,
  onCopy,
}: {
  link: HeroLink;
  onCopy: (label: string, value: string, ok: boolean) => void;
}) {
  const copyable = isClipboardLink(link);

  if (copyable) {
    return (
      <button
        type="button"
        className="hero-link hero-link--copy text-xs group"
        onClick={async () => {
          const ok = await copyTextToClipboard(link.href.trim());
          onCopy(link.label, link.href.trim(), ok);
        }}
        aria-label={`复制${link.label}账号：${link.href}`}
      >
        <LinkIcon type={link.icon} />
        <span>{link.label}</span>
        <span className="hero-link__copy-hint" aria-hidden="true">复制</span>
      </button>
    );
  }

  return (
    <a
      href={link.href}
      target={link.href.startsWith("http") ? "_blank" : undefined}
      rel={link.href.startsWith("http") ? "noreferrer" : undefined}
      className="hero-link text-xs group"
    >
      <LinkIcon type={link.icon} />
      <span>{link.label}</span>
      <span className="group-hover:opacity-100 opacity-0 transition-opacity text-[var(--neon-cyan)]" aria-hidden="true">→</span>
    </a>
  );
}

/* ── Typewriter hook ─────────────────────────── */
function useTypewriter(words: string[], speed = 80, deleteSpeed = 40, pause = 2000) {
  const [text, setText] = useState("");
  const [wordIndex, setWordIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = words[wordIndex];
    const timeout = setTimeout(
      () => {
        if (!isDeleting) {
          setText(current.substring(0, text.length + 1));
          if (text === current) {
            setTimeout(() => setIsDeleting(true), pause);
          }
        } else {
          setText(current.substring(0, text.length - 1));
          if (text === "") {
            setIsDeleting(false);
            setWordIndex((prev) => (prev + 1) % words.length);
          }
        }
      },
      isDeleting ? deleteSpeed : speed
    );
    return () => clearTimeout(timeout);
  }, [text, isDeleting, wordIndex, words, speed, deleteSpeed, pause]);

  return text;
}

/* ── Matrix rain background (CSS-only particles) ── */
function MatrixBg() {
  const [height, setHeight] = useState(800);
  useEffect(() => { setHeight(window.innerHeight); }, []);
  return (
    <div className="hero-matrix absolute inset-0 overflow-hidden pointer-events-none opacity-[0.06]">
      {Array.from({ length: 20 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-[10px] font-mono neon-green-text"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-20px`,
          }}
          animate={{
            y: [0, height + 100],
            opacity: [0, 0.8, 0.8, 0],
          }}
          transition={{
            duration: 4 + Math.random() * 6,
            repeat: Infinity,
            delay: Math.random() * 5,
            ease: "linear",
          }}
        >
          {Array.from({ length: 12 + Math.floor(Math.random() * 16) })
            .map(() => String.fromCharCode(0x30A0 + Math.random() * 96))
            .join("")}
        </motion.div>
      ))}
    </div>
  );
}

/* ── Icon helper ─────────────────────────────── */
function LinkIcon({ type }: { type: string }) {
  switch (type) {
    case "gh":
      return (
        <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
        </svg>
      );
    case "mail":
      return (
        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="M22 6L12 13 2 6" />
        </svg>
      );
    default:
      return (
        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
        </svg>
      );
  }
}

/* ── Animation variants ───────────────────────── */
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: "easeOut" as const },
});

const scaleIn = {
  initial: { opacity: 0, scale: 0.92 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.5, ease: "easeOut" as const },
};

/* ── Component ───────────────────────────────── */
export default function Hero({
  onScrollToJourney,
  profile,
  siteData,
}: {
  onScrollToJourney?: () => void;
  profile?: SiteProfile | null;
  siteData?: SiteData | null;
}) {
  const typewriterText = useTypewriter(
    siteData?.hero.taglines && siteData.hero.taglines.length > 0
      ? siteData.hero.taglines
      : DEFAULT_HERO.taglines
  );
  const terminalRef = useRef<HTMLDivElement>(null);
  const [terminalVisible, setTerminalVisible] = useState(false);
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const copyToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showCopyToast = (message: string) => {
    if (copyToastTimer.current) clearTimeout(copyToastTimer.current);
    setCopyToast(message);
    copyToastTimer.current = setTimeout(() => setCopyToast(null), 2600);
  };

  const handleCopyResult = (label: string, _value: string, ok: boolean) => {
    showCopyToast(ok ? `${label} 已复制到剪贴板` : `${label} 复制失败，请手动复制`);
  };

  useEffect(() => {
    return () => {
      if (copyToastTimer.current) clearTimeout(copyToastTimer.current);
    };
  }, []);

  const displayName = profile?.name
    ? (profile.name.match(/\(([^)]+)\)/)?.[1] ?? profile.name.split(/\s+/)[0])
    : DEFAULT_HERO.name;
  const displayTitle = profile?.title || DEFAULT_HERO.fullTitle;
  const displayLocation = profile?.location || DEFAULT_HERO.location;
  const aboutLines = siteData?.hero.about && siteData.hero.about.length > 0
    ? siteData.hero.about
    : profile?.summary
      ? summaryToAboutLines(profile.summary, 4)
      : [
          "> 华为财经风控 AI 产品负责人，麦吉尔大学经济学+统计/计算机背景。",
          "> Vibe Coding 独立交付智能全检 Agent MVP，方案获专家评审通过。",
          "> Stacy Moon 主理人 · RoarCycle 循练创始人 · Women in Tech 倡导者。",
        ];

  const links = siteData?.links && siteData.links.length > 0
    ? siteData.links.map((l) =>
        l.icon === "mail" && profile?.email
          ? { ...l, href: `mailto:${profile.email}` }
          : l
      )
    : DEFAULT_HERO.links;

  const _stats = siteData?.hero.stats ?? [];

  // Staggered terminal line reveal
  useEffect(() => {
    const timer = setTimeout(() => setTerminalVisible(true), 800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="hero-section relative min-h-[100dvh] min-h-screen flex flex-col justify-center">
      <MatrixBg />

      <div
        className="hero-glow absolute top-1/4 left-1/2 -translate-x-1/2 w-[min(500px,90vw)] h-[min(400px,50vh)] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(ellipse, rgba(0,240,255,0.07) 0%, transparent 70%)",
          filter: "blur(60px)",
        }}
      />

      <div className="hero-inner relative z-10 w-full max-w-5xl mx-auto">
        {/* ── Terminal Window Header ────────── */}
        <motion.div {...fadeUp(0)} className="mb-8 sm:mb-12">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-t-lg bg-black/50 border border-b-0 border-[#1e1e2a] text-xs text-[var(--text-muted)]">
            <span className="flex gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
            </span>
            <a href="/portfolio" target="_blank" rel="noopener noreferrer" className="ml-2 font-mono text-[var(--text-muted)] hover:text-[var(--neon-cyan)] transition-colors">~/jm/portfolio</a>
          </div>
        </motion.div>

        <div className="flex flex-col lg:flex-row items-center lg:items-start gap-12 lg:gap-20">
          <div className="hero-content flex-1 min-w-0 w-full order-2 lg:order-1">
            <div className="hero-intro">
              <motion.div {...fadeUp(0.1)}>
                <div className="flex items-center gap-2 text-sm">
                  <span className="neon-green-text font-semibold">❯</span>
                  <span className="text-[var(--text-muted)]">$</span>
                  <span className="text-[var(--text-secondary)]">whoami</span>
                </div>
              </motion.div>

              <motion.h1
                {...fadeUp(0.2)}
                className="hero-title font-display text-[clamp(2.5rem,10vw,7rem)] font-extrabold leading-[0.95] tracking-tight"
                style={{ color: varColor("--text-primary") }}
              >
                <span className="neon-text" style={{ color: varColor("--neon-cyan") }}>{displayName}</span>
                <span className="text-[var(--text-subtle)]">_</span>
              </motion.h1>

              <motion.div {...fadeUp(0.3)} className="min-h-[2.25rem]">
                <p className="text-base sm:text-lg md:text-xl font-light break-words leading-relaxed" style={{ color: "var(--neon-cyan)" }}>
                  {"// "}{typewriterText}
                  <span className="cursor-blink" />
                </p>
              </motion.div>

              <motion.div {...fadeUp(0.35)} className="hero-location-row">
                <span className="cyber-badge">{displayLocation}</span>
                <span className="hero-location-row__sep hidden sm:inline" aria-hidden="true">·</span>
                <span className="cyber-badge hero-location-row__title">{displayTitle}</span>
              </motion.div>
            </div>

            <motion.div ref={terminalRef} {...fadeUp(0.4)} className="hero-terminal">
              <div className="terminal-window overflow-hidden">
                <div className="terminal-header">
                  <span className="terminal-dot red" />
                  <span className="terminal-dot yellow" />
                  <span className="terminal-dot green" />
                  <span className="ml-3 text-[10px] text-[var(--text-muted)] font-mono">about.sh</span>
                </div>
                <div className="terminal-body hero-terminal__body">
                  {aboutLines.map((line, i) => (
                    <motion.p
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={terminalVisible ? { opacity: 1, x: 0 } : {}}
                      transition={{ duration: 0.3, delay: 0.5 + i * 0.15 }}
                      className="hero-terminal__line break-words"
                    >
                      <span
                        dangerouslySetInnerHTML={{
                          __html: line
                            .replace(/^(> )/, `<span class="terminal-prompt">$1</span>`)
                            .replace(/([：:].+)$/, `<span class="terminal-command">$1</span>`),
                        }}
                      />
                    </motion.p>
                  ))}
                </div>
              </div>
            </motion.div>

            <motion.div {...fadeUp(0.65)} className="hero-meta">
              <div className="hero-meta__links">
                {links.map((l) => (
                  <HeroSocialLink key={l.label} link={l} onCopy={handleCopyResult} />
                ))}
              </div>

              <div className="hero-meta__badges">
                {(siteData?.hero.badges && siteData.hero.badges.length > 0
                  ? siteData.hero.badges
                  : DEFAULT_HERO.badges
                ).map((b) => (
                  <span key={b} className="cyber-tag">{b}</span>
                ))}
              </div>
            </motion.div>
          </div>

          <motion.div {...scaleIn}
            className="hero-avatar shrink-0 w-36 h-44 sm:w-44 sm:h-56 lg:w-52 lg:h-64 rounded-lg overflow-hidden relative order-1 lg:order-2 mx-auto lg:mx-0"
          >
            {/* 1. Image layer — direct child, not inside the masked border */}
            <div className="w-full h-full rounded-lg overflow-hidden bg-[#0d0d14]">
              <img
                src="/avatar.png"
                alt="JM — Jamie Fu"
                className="w-full h-full object-cover object-top"
                style={{ filter: "contrast(1.05) saturate(1.1)" }}
              />
            </div>

            {/* 2. Gradient border overlay — absolute positioned so it does NOT mask the image */}
            <div
              className="absolute inset-0 rounded-lg pointer-events-none"
              style={{
                background: "linear-gradient(135deg, rgba(0,240,255,0.25), rgba(0,240,255,0.08), rgba(125,211,252,0.10))",
                padding: "1.5px",
                WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                WebkitMaskComposite: "xor",
                maskComposite: "exclude",
              }}
            />

            <div className="absolute inset-0 scanlines rounded-lg pointer-events-none" />

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="absolute -bottom-2 -right-2 flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0a0a0f] border border-[#1e1e2a] text-[9px]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#00d4aa] animate-pulse" />
              <span style={{ color: "var(--accent-success)" }}>ONLINE</span>
            </motion.div>
          </motion.div>
        </div>

        <motion.div {...fadeUp(0.9)} className="hero-scroll-cta">
          <button
            type="button"
            onClick={onScrollToJourney}
            className="cyber-btn hero-scroll-cta__btn"
          >
            <span>Explore Journey</span>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 5v14M19 12l-7 7-7-7" />
            </svg>
          </button>
          <span className="hero-scroll-hint text-[10px] uppercase animate-bounce-subtle">
            [ scroll ]
          </span>
        </motion.div>
      </div>

      {copyToast && (
        <div className="hero-copy-toast" role="status" aria-live="polite">
          <span className="hero-copy-toast__dot" aria-hidden="true" />
          {copyToast}
        </div>
      )}
    </section>
  );
}

/* ── Helper to read CSS variables in JSX ─────── */
function varColor(name: string): string {
  return `var(${name})`;
}
