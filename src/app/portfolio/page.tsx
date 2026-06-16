"use client";

import { useRef, useState } from "react";
import Hero from "@/components/Hero";
import Projects from "@/components/ProjectCard";
import Timeline, { TimelineSkeleton } from "@/components/Timeline";
import ChatWidget from "@/components/ChatWidget";
import SiteNav, { type NavId } from "@/components/SiteNav";
import SectionHeading from "@/components/SectionHeading";
import { useSiteData } from "@/hooks/useSiteData";
import { isAdminEnabled } from "@/lib/admin";

export default function Home() {
  const [activeNav, setActiveNav] = useState<NavId>("journey");
  const journeyRef = useRef<HTMLElement>(null);
  const { profile, site, journey, projects, loading, updated, error, refetch } = useSiteData();

  const scrollTo = (id: NavId) => {
    setActiveNav(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="site-main relative min-h-screen" style={{ background: "var(--bg-primary)" }}>
      <SiteNav activeNav={activeNav} onNavigate={scrollTo} />

      <Hero
        onScrollToJourney={() => scrollTo("journey")}
        profile={profile}
        siteData={site}
      />

      <section
        id="journey"
        ref={journeyRef}
        className="site-section site-section--journey relative z-10"
        onFocus={() => setActiveNav("journey")}
      >
        <div className="site-section__panel">
          <SectionHeading>// Journey</SectionHeading>
          <div className="site-panel-body">
        {loading && journey.length === 0 ? (
          <TimelineSkeleton rows={4} />
        ) : journey.length === 0 ? (
          <div className="admin-empty" role="status">
            <div className="admin-empty__icon" aria-hidden>🛤</div>
            <p className="admin-empty__title">暂无可见的 Journey 条目</p>
            <p className="admin-empty__desc">
              条目可能已全部隐藏{isAdminEnabled ? "。在管理后台打开展示开关，或新增一条经历。" : "。"}
            </p>
            {isAdminEnabled && (
              <a href="/admin" className="cyber-btn !py-2 !px-5 !text-xs">
                前往 Journey 管理
              </a>
            )}
          </div>
        ) : (
          <Timeline items={journey} />
        )}
          </div>
        </div>
      </section>

      <section
        id="projects"
        className="site-section site-section--projects site-section--last relative z-10"
        onFocus={() => setActiveNav("projects")}
      >
        <div className="site-section__panel">
          <SectionHeading>// Projects</SectionHeading>
          <div className="site-panel-body">
            <div className="project-stats-bar" aria-label="项目数据概览">
              {(site?.hero.stats && site.hero.stats.length > 0
                ? site.hero.stats.map((stat) =>
                    stat.label.toLowerCase().includes("project")
                      ? {
                          label: stat.label,
                          value: projects.length > 0 ? String(projects.length) : stat.value,
                        }
                      : stat
                  )
                : [
                    {
                      label: "Projects",
                      value: projects.length > 0 ? String(projects.length) : "8+",
                    },
                    { label: "AI Agents", value: "3" },
                    { label: "Live Since", value: "2025" },
                  ]
              ).map((stat) => (
                <div key={stat.label} className="project-stats-bar__item">
                  <div className="project-stats-bar__value neon-text">{stat.value}</div>
                  <div className="project-stats-bar__label">{stat.label}</div>
                </div>
              ))}
            </div>
            <Projects
              projects={projects}
              loading={loading}
              updated={updated}
              error={error}
              onRetry={refetch}
            />
          </div>
        </div>
      </section>

      <footer
        className="site-footer border-t relative z-10"
        style={{ borderColor: "var(--border-color)" }}
      >
        <p className="site-footer__line">
          <span className="site-footer__prompt">$</span>
          {site?.footer?.trim()
            ? site.footer.trim()
            : 'echo "© 2025 JM · built with AI & ☕" | tee /dev/stdout'}
        </p>
        <p className="site-footer__meta">
          <span className="site-footer__status">
            <span className="site-footer__status-dot" aria-hidden="true" />
            右下角 AI 分身随时在线
          </span>
          {isAdminEnabled && (
            <>
              <span className="site-footer__sep" aria-hidden="true">·</span>
              <a href="/admin" className="site-footer__admin-link">admin</a>
            </>
          )}
        </p>
      </footer>

      <ChatWidget />
    </main>
  );
}
