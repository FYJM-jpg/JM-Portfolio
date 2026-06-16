"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useSiteData } from "@/hooks/useSiteData";
import { isAdminEnabled } from "@/lib/admin";
import type { Project } from "@/lib/projects";

export type { Project };

const statusStyles: Record<
  string,
  { bg: string; color: string; border: string; dot: string }
> = {
  Live: {
    bg: "rgba(34, 197, 94, 0.1)",
    color: "var(--accent-success)",
    border: "rgba(34, 197, 94, 0.22)",
    dot: "var(--accent-success)",
  },
  WIP: {
    bg: "rgba(245, 158, 11, 0.1)",
    color: "#f59e0b",
    border: "rgba(245, 158, 11, 0.22)",
    dot: "#f59e0b",
  },
  Beta: {
    bg: "rgba(0, 255, 255, 0.08)",
    color: "var(--neon-cyan)",
    border: "rgba(0, 255, 255, 0.2)",
    dot: "var(--neon-cyan)",
  },
  Done: {
    bg: "rgba(148, 163, 184, 0.1)",
    color: "#94a3b8",
    border: "rgba(148, 163, 184, 0.22)",
    dot: "#94a3b8",
  },
};

function StatusBadge({ status }: { status: string }) {
  const style = statusStyles[status];
  if (!style) return null;

  return (
    <span
      className="project-card__badge"
      style={{
        background: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
      }}
    >
      <span
        className={`project-card__badge-dot${status === "Done" ? "" : " animate-pulse"}`}
        style={{ background: style.dot }}
      />
      {status}
    </span>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["0 1", "1.15 1"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.97, 1]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.45, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [10, 0]);

  const featured = project.highlight;
  const hasMeta = featured || project.status;

  return (
    <motion.article
      ref={ref}
      style={{ scale, opacity, y }}
      className={`project-card group h-full ${featured ? "project-card--featured" : ""}`}
    >
      <div className="project-card__accent" aria-hidden="true" />

      {hasMeta && (
        <header
          className="project-card__meta"
          style={{ justifyContent: featured ? "space-between" : "flex-end" }}
        >
          {featured && (
            <span className="project-card__badge project-card__badge--featured">
              Featured
            </span>
          )}
          {project.status ? <StatusBadge status={project.status} /> : null}
        </header>
      )}

      <div className="project-card__body">
        <div className="project-card__main">
          <h3 className="project-card__title">{project.name}</h3>
          <p className="project-card__desc">{project.desc}</p>
        </div>

        {project.tags.length > 0 && (
          <div className="project-card__tags" aria-label="技术标签">
            {project.tags.map((tag) => (
              <span key={tag} className="project-card__tag">{tag}</span>
            ))}
          </div>
        )}
      </div>

      <footer className="project-card__footer">
        {project.link ? (
          <a
            href={project.link}
            target="_blank"
            rel="noreferrer"
            className="project-card__link"
          >
            <span>$</span>
            <span>open project</span>
            <span className="project-card__link-arrow" aria-hidden="true">→</span>
          </a>
        ) : (
          <span className="project-card__private">// private repo</span>
        )}
      </footer>
    </motion.article>
  );
}

const SCOPE_LABELS: Record<string, { label: string; sub: string }> = {
  work: { label: "@ Huawei · 云山数字化部", sub: "公司项目" },
  personal: { label: "@ Personal / Open Source", sub: "个人 & 开源" },
};

function ProjectsScopeHeader({ sub, org }: { sub: string; org: string }) {
  return (
    <div className="projects-scope-header">
      <span className="projects-scope-header__label">{sub}</span>
      <span className="projects-scope-header__line" />
      <span className="projects-scope-header__org">{org}</span>
    </div>
  );
}

export default function Projects({
  projects: externalProjects,
  loading: externalLoading,
  updated: externalUpdated,
  error,
  onRetry,
}: {
  projects?: Project[];
  loading?: boolean;
  updated?: string;
  error?: string | null;
  onRetry?: () => void;
} = {}) {
  const fetched = useSiteData();
  const projects = externalProjects ?? fetched.projects;
  const loading = externalLoading ?? fetched.loading;
  const updated = externalUpdated ?? fetched.updated;
  const loadError = error ?? fetched.error;
  const refetch = onRetry ?? fetched.refetch;
  const workProjects = projects.filter((p) => p.scope === "work");
  const personalProjects = projects.filter((p) => p.scope === "personal");

  if (loading) {
    return (
      <div className="py-12 text-center text-xs font-mono text-[var(--text-muted)]">
        <span className="inline-block w-4 h-4 border border-[var(--border-glow)] border-t-[var(--neon-cyan)] rounded-full animate-spin mr-2 align-middle" />
        加载项目…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="py-12 text-center space-y-3">
        <p className="text-xs font-mono text-[var(--accent-danger)]">加载失败: {loadError}</p>
        <button type="button" onClick={refetch} className="cyber-btn !py-2 !px-4 !text-xs">
          重试
        </button>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="py-12 text-center text-sm font-mono text-[var(--text-muted)] space-y-2">
        <p>暂无展示项目</p>
        {isAdminEnabled && (
          <p className="text-[10px] opacity-70">
            可能已全部隐藏，可在{" "}
            <a href="/admin" className="text-[var(--neon-cyan)] underline">/admin</a> → Projects
            调整展示开关
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="projects-list">
      {updated && (
        <p className="projects-list__updated text-[9px] font-mono text-[var(--text-muted)] opacity-60 text-right">
          data/projects.json · 更新 {updated}
        </p>
      )}

      {workProjects.length > 0 && (
        <section className="projects-scope-block projects-scope-block--work">
          <ProjectsScopeHeader sub={SCOPE_LABELS.work.sub} org={SCOPE_LABELS.work.label} />
          <div className="projects-grid">
            {workProjects.map((p) => (
              <div
                key={p.id ?? p.name}
                className={p.highlight ? "projects-grid__item--featured" : ""}
              >
                <ProjectCard project={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {personalProjects.length > 0 && (
        <section className="projects-scope-block projects-scope-block--personal">
          <ProjectsScopeHeader sub={SCOPE_LABELS.personal.sub} org={SCOPE_LABELS.personal.label} />
          <div className="projects-grid">
            {personalProjects.map((p) => (
              <div
                key={p.id ?? p.name}
                className={p.highlight ? "projects-grid__item--featured" : ""}
              >
                <ProjectCard project={p} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
