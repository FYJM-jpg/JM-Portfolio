"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useSiteData } from "@/hooks/useSiteData";
import { isAdminEnabled } from "@/lib/admin";
import { summaryToAboutLines, type Project } from "@/lib/projects";

const DEFAULT_STATS = [
  { label: "Projects", value: "8+" },
  { label: "AI Agents", value: "3" },
  { label: "Live Since", value: "2025" },
];

const ABOUT_HIGHLIGHTS = [
  { icon: "🏦", value: "~3 yrs", label: "Financial Risk Control", sub: "华为财经风控 AI 产品负责人" },
  { icon: "🤖", value: "3 Agents", label: "AI Agent Products", sub: "Stacy Moon · RoarCycle · herInspiration" },
  { icon: "🎓", value: "McGill", label: "QS World #27", sub: "Economics + Stats/CS 双背景" },
] as const;

function useScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return progress;
}

function useReveal(delay = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    const timer = window.setTimeout(() => observer.observe(el), delay);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [delay]);

  return { ref, visible };
}

function TransmissionBeam({ progress }: { progress: number }) {
  return (
    <div
      className="landing-beam"
      aria-hidden
      style={{ "--beam-progress": `${progress}%` } as React.CSSProperties}
    >
      <div className="landing-beam__track" />
      <div className="landing-beam__fill" />
      <div className="landing-beam__node" />
    </div>
  );
}

function WorkCard({ project, index }: { project: Project; index: number }) {
  const reduceMotion = useReducedMotion();
  const scopeLabel = project.scope === "work" ? "Work" : "Personal";

  return (
    <motion.article
      className="landing-work-card"
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8%" }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="landing-work-card__top">
        <span className="landing-work-card__scope">{scopeLabel}</span>
        {project.status && (
          <span className="landing-work-card__status">{project.status}</span>
        )}
      </div>
      <h3 className="landing-work-card__name">{project.name}</h3>
      <p className="landing-work-card__desc">{project.desc}</p>
      {project.tags.length > 0 && (
        <div className="landing-work-card__tags">
          {project.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="landing-work-card__tag">
              {tag}
            </span>
          ))}
        </div>
      )}
    </motion.article>
  );
}

export default function LandingPage() {
  const beamProgress = useScrollProgress();
  const reduceMotion = useReducedMotion();
  const heroReveal = useReveal(0);
  const aboutReveal = useReveal(60);
  const { profile, site, projects, loading, updated } = useSiteData();

  const displayName =
    profile?.name?.match(/\(([^)]+)\)/)?.[1] ??
    site?.hero.name ??
    "Jamie";
  const fullName = profile?.name ?? "傅杨晶铭 (Jamie)";
  const title =
    profile?.title ?? site?.hero.fullTitle ?? "AI Product Manager · Builder";
  const location = profile?.location ?? site?.hero.location ?? "深圳";
  const education = profile?.education ?? "";
  const badges =
    site?.hero.badges?.length ? site.hero.badges : ["Huawei", "McGill", "WiT"];
  const stats =
    site?.hero.stats?.length && site.hero.stats.length >= 3
      ? site.hero.stats.slice(0, 3)
      : DEFAULT_STATS;
  const skills =
    site?.skills?.length ? site.skills : [
      "AI Product Management",
      "0→1 Incubation",
      "Vibe Coding",
      "LangChain / RAG",
      "Next.js",
      "Financial Risk Control",
    ];
  const links = site?.links?.filter((l) => l.href.startsWith("http") || l.href.startsWith("mailto")) ?? [
    { label: "GitHub", href: "https://github.com/FYJM-jpg", icon: "gh" },
    { label: "Email", href: "mailto:yangjingming.fu@outlook.com", icon: "mail" },
  ];

  const featured = projects
    .filter((p) => p.highlight)
    .concat(projects.filter((p) => !p.highlight))
    .slice(0, 3);

  const lede =
    site?.hero.about?.[0]?.replace(/^>\s*/, "") ??
    profile?.summary?.split(/[。！\n]/)[0]?.trim() ??
    "华为财经风控 AI 产品负责人，把 Agent 从概念打到上线。";

  const aboutParagraphs =
    site?.about && site.about.filter((p) => p.trim()).length > 0
      ? site.about.map((p) => p.trim()).filter(Boolean)
      : profile?.summary
        ? summaryToAboutLines(profile.summary, 5).map((line) => line.replace(/^>\s*/, ""))
        : null;

  const motionHero = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
      };

  const motionDossier = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, x: 20 },
        animate: { opacity: 1, x: 0 },
        transition: { duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <>
      <div className="landing-field" aria-hidden>
        <div className="landing-field__grid" />
      </div>

      <TransmissionBeam progress={beamProgress} />

      <div className="landing-shell">
        <header className="landing-nav">
          <div className="landing-nav__brand">
            <span className="landing-nav__mark">{displayName}</span>
            <span className="landing-nav__sub">Transmission dossier</span>
          </div>
          <nav className="landing-nav__links" aria-label="Primary">
            <a href="#about" className="landing-nav__link">
              About
            </a>
            <a href="#work" className="landing-nav__link">
              Projects
            </a>
            <a href="/portfolio" className="landing-nav__link landing-nav__link--primary">
              Terminal
            </a>
          </nav>
        </header>

        <section className="landing-hero" aria-labelledby="landing-headline">
          <motion.div {...motionHero}>
            <p className="landing-hero__eyebrow">Signal received · {location}</p>
            <h1 id="landing-headline" className="landing-hero__title">
              把 AI 产品
              <br />
              从<em>概念</em>打到<em>上线</em>
            </h1>
            <p className="landing-hero__lede">{lede}</p>
            <div className="landing-hero__actions">
              <a href="/portfolio" className="landing-btn landing-btn--solid">
                进入完整作品集
                <ArrowUpRight size={16} aria-hidden />
              </a>
              <a href="#about" className="landing-btn landing-btn--ghost">
                关于我
                <ChevronDown size={16} aria-hidden />
              </a>
            </div>
          </motion.div>

          <motion.aside
            className="landing-dossier"
            aria-label="Profile dossier"
            {...motionDossier}
          >
            <div className="landing-dossier__header">
              <span className="landing-dossier__label">Live dossier</span>
              <span className="landing-dossier__status">
                <span className="landing-dossier__status-dot" aria-hidden />
                ONLINE
              </span>
            </div>

            <div className="landing-dossier__profile">
              <div className="landing-dossier__avatar">
                <img src="/avatar.png" alt="" width={72} height={88} />
              </div>
              <div>
                <p className="landing-dossier__name">{fullName}</p>
                <p className="landing-dossier__role">{title}</p>
              </div>
            </div>

            <dl className="landing-dossier__meta">
              <div className="landing-dossier__row">
                <dt>Location</dt>
                <dd>{location}</dd>
              </div>
              {education && (
                <div className="landing-dossier__row">
                  <dt>Education</dt>
                  <dd>{education.split("·")[0]?.trim() ?? education}</dd>
                </div>
              )}
              <div className="landing-dossier__row">
                <dt>Focus</dt>
                <dd>Agent · 0→1 · Vibe Coding</dd>
              </div>
            </dl>

            <div className="landing-dossier__badges">
              {badges.map((b, i) => (
                <span
                  key={b}
                  className={i === badges.length - 1 ? "landing-tag landing-tag--warm" : "landing-tag"}
                >
                  {b}
                </span>
              ))}
            </div>
          </motion.aside>
        </section>

        <div
          ref={heroReveal.ref}
          className={`landing-enter${heroReveal.visible ? " landing-enter--visible" : ""}`}
        >
          <div className="landing-metrics" aria-label="Key metrics">
            {stats.map((stat) => (
              <div key={stat.label} className="landing-metric">
                <div className="landing-metric__value">
                  {loading ? "—" : stat.value}
                </div>
                <div className="landing-metric__label">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <section
          id="about"
          className={`landing-section landing-about landing-enter${aboutReveal.visible ? " landing-enter--visible" : ""}`}
          aria-labelledby="about-title"
          ref={aboutReveal.ref}
        >
          <div className="landing-section__head">
            <h2 id="about-title" className="landing-section__title">
              关于我
            </h2>
            <span className="landing-section__hint">{location}</span>
          </div>

          <div className="landing-about__body">
            {loading && !aboutParagraphs ? (
              <div className="landing-about__prose">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="landing-skeleton"
                    style={{ height: "1rem", width: i === 2 ? "70%" : "100%", marginBottom: "0.75rem" }}
                  />
                ))}
              </div>
            ) : aboutParagraphs ? (
              <div className="landing-about__prose">
                {aboutParagraphs.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            ) : (
              <p className="landing-about__empty">
                {isAdminEnabled ? (
                  <>
                    About 内容未配置 — 在{" "}
                    <a href="/admin" style={{ color: "var(--ld-cyan)" }}>
                      /admin
                    </a>{" "}
                    → Site Content 编辑
                  </>
                ) : (
                  "About 内容暂未配置。"
                )}
              </p>
            )}

            {(education || profile?.location) && (
              <p className="landing-about__meta">
                {[education, profile?.location].filter(Boolean).join(" · ")}
              </p>
            )}

            <div className="landing-about__highlights" aria-label="亮点摘要">
              {ABOUT_HIGHLIGHTS.map((item) => (
                <div key={item.label} className="landing-about__highlight">
                  <span className="landing-about__highlight-icon" aria-hidden>
                    {item.icon}
                  </span>
                  <div className="landing-about__highlight-value">{item.value}</div>
                  <div className="landing-about__highlight-label">{item.label}</div>
                  <div className="landing-about__highlight-sub">{item.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="work" className="landing-section" aria-labelledby="work-title">
          <div className="landing-section__head">
            <h2 id="work-title" className="landing-section__title">
              精选项目
            </h2>
            <span className="landing-section__hint">
              {loading ? "Syncing…" : `${featured.length} selected`}
            </span>
          </div>

          {loading && featured.length === 0 ? (
            <div className="landing-work">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="landing-work-card"
                  style={{ minHeight: "12rem" }}
                >
                  <div className="landing-skeleton" style={{ height: "1rem", width: "40%", marginBottom: "1rem" }} />
                  <div className="landing-skeleton" style={{ height: "1.25rem", width: "75%", marginBottom: "0.75rem" }} />
                  <div className="landing-skeleton" style={{ height: "3rem", width: "100%" }} />
                </div>
              ))}
            </div>
          ) : featured.length === 0 ? (
            <p style={{ color: "var(--ld-text-muted)", fontSize: "0.875rem" }}>
              {isAdminEnabled ? (
                <>
                  暂无可见项目 — 在{" "}
                  <a href="/admin" style={{ color: "var(--ld-cyan)" }}>
                    /admin
                  </a>{" "}
                  调整展示
                </>
              ) : (
                "暂无可见项目。"
              )}
            </p>
          ) : (
            <div className="landing-work">
              {featured.map((project, i) => (
                <WorkCard key={project.id ?? project.name} project={project} index={i} />
              ))}
            </div>
          )}
        </section>

        <section className="landing-section" aria-labelledby="skills-title">
          <div className="landing-section__head">
            <h2 id="skills-title" className="landing-section__title">
              能力谱系
            </h2>
            <span className="landing-section__hint">Product × Engineering</span>
          </div>
          <div className="landing-capabilities">
            {skills.slice(0, 12).map((skill) => (
              <span key={skill} className="landing-cap">
                {skill}
              </span>
            ))}
          </div>
        </section>

        <section className="landing-cta" aria-labelledby="cta-title">
          <div>
            <h2 id="cta-title" className="landing-cta__title">
              想聊聊合作或岗位？
            </h2>
            <p className="landing-cta__text">
              Terminal 版含 Journey 时间线、完整项目列表，以及右下角 AI 分身对话与 JD 匹配。
            </p>
          </div>
          <div className="landing-cta__links">
            <a href="/portfolio" className="landing-btn landing-btn--solid">
              打开 Terminal 版
            </a>
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="landing-btn landing-btn--ghost"
                target={link.href.startsWith("http") ? "_blank" : undefined}
                rel={link.href.startsWith("http") ? "noreferrer" : undefined}
              >
                {link.label}
              </a>
            ))}
          </div>
        </section>

        <footer className="landing-footer">
          <p className="landing-footer__copy">
            © {new Date().getFullYear()} {displayName} · AI Product & Builder
          </p>
          {updated && (
            <p className="landing-footer__sync">Data sync {updated}</p>
          )}
        </footer>
      </div>
    </>
  );
}
