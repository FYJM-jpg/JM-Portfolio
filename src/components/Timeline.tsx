"use client";

import { motion } from "framer-motion";

import type { JourneyItem } from "@/lib/projects";

export type TimelineItem = Omit<JourneyItem, "id"> & { id?: string };

function parseYear(period: string): string {
  const m = period.match(/^(\d{4})/);
  return m ? m[1] : "—";
}

function groupByYear(items: TimelineItem[]): { year: string; items: TimelineItem[] }[] {
  const groups: { year: string; items: TimelineItem[] }[] = [];
  let lastYear = "";
  for (const item of items) {
    const year = parseYear(item.period);
    if (year !== lastYear) {
      groups.push({ year, items: [] });
      lastYear = year;
    }
    groups[groups.length - 1].items.push(item);
  }
  return groups;
}

/** Skeleton matching timeline card layout (ui-design-brain: Skeleton) */
export function TimelineSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="timeline-skeleton" aria-busy="true" aria-label="加载时间线">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="timeline-skeleton__row">
          <div className="timeline-skeleton__dot" style={{ background: "var(--border-glow)" }} />
          <div className="timeline-skeleton__card">
            <div className="timeline-skeleton__line timeline-skeleton__line--short" />
            <div className="timeline-skeleton__line timeline-skeleton__line--medium" />
            <div className="timeline-skeleton__line timeline-skeleton__line--long" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Timeline({ items }: { items: TimelineItem[] }) {
  const yearGroups = groupByYear(items);

  return (
    <div className="timeline" role="list" aria-label="职业经历时间线">
      <div className="timeline__rail" aria-hidden />

      {yearGroups.map((group) => (
        <section key={group.year} className="timeline__year-group" aria-labelledby={`year-${group.year}`}>
          <div className="timeline__year-label" id={`year-${group.year}`}>
            <span className="timeline__year-dot" aria-hidden />
            <span className="timeline__year-text neon-text">{group.year}</span>
            <span className="timeline__year-line" aria-hidden />
          </div>

          <ol className="timeline__items">
            {group.items.map((item, i) => (
              <motion.li
                key={item.id ?? i}
                role="listitem"
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="timeline__item group"
              >
                <span
                  className={`timeline__dot ${item.isCurrent ? "timeline__dot--current" : ""}`}
                  aria-hidden
                />

                <article className="timeline__card">
                  <div className="timeline__card-inner">
                    <div className="timeline__body">
                      <div className="timeline__title-row">
                        <h3 className="timeline__title">{item.title}</h3>
                        {item.isCurrent && (
                          <span className="cyber-tag-success">current</span>
                        )}
                      </div>

                      <p className="timeline__subtitle">{item.subtitle}</p>

                      {item.tags && item.tags.length > 0 && (
                        <div className="timeline__tags">
                          {item.tags.map((t) => (
                            <span key={t} className="cyber-tag">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <time className="timeline__period" dateTime={item.period}>
                      {item.period}
                    </time>
                  </div>
                </article>
              </motion.li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
