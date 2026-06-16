"use client";

export interface JdProjectMatch {
  rank: string;
  name: string;
  score: number;
  tags: string[];
  highlights: string[];
}

export interface JdReportData {
  overallScore: number;
  level: string;
  bestScore: number;
  projects: JdProjectMatch[];
  analysis: string;
}

// ── Parser ──────────────────────────────────────
// Matches new format: "🥇 | Project Name | 88.5/100"
// Also falls back to legacy: "🥇 Project Name — 88.5/100"
const PROJECT_LINE_NEW = /^(🥇|🥈|🥉|4️⃣|5️⃣|#\d+)\s*\|\s*(.+?)\s*\|\s*([\d.]+)\/100\s*$/;
const PROJECT_LINE_LEGACY =
  /^(🥇|🥈|🥉|4️⃣|5️⃣|#\d+)\s+(.+?)\s+[—–-]\s*([\d.]+)\/100\s*$/;

export function parseJdReport(content: string): JdReportData | null {
  if (!content.includes("📋 JD 匹配报告")) return null;

  // Overall score: "综合匹配度: 81.9/100 | 强匹配" or "综合匹配度: 81.9/100 · 强匹配"
  const overall = content.match(
    /综合匹配度:\s*([\d.]+)\/100\s*[|·•]\s*(.+)/
  );
  const best = content.match(/最佳单项:\s*([\d.]+)\/100/);
  if (!overall) return null;

  // Split body (projects) vs analysis
  const analysisIdx = content.indexOf("💡 简要分析:");
  const body = analysisIdx >= 0 ? content.slice(0, analysisIdx) : content;
  const analysis =
    analysisIdx >= 0
      ? content.slice(analysisIdx + "💡 简要分析:".length).trim()
      : "";

  const projects: JdProjectMatch[] = [];
  const lines = body.split("\n");
  let current: JdProjectMatch | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    // Try new format first, then legacy
    const proj = line.match(PROJECT_LINE_NEW) || line.match(PROJECT_LINE_LEGACY);
    if (proj) {
      if (current) projects.push(current);
      current = {
        rank: proj[1],
        name: proj[2].trim(),
        score: parseFloat(proj[3]),
        tags: [],
        highlights: [],
      };
      continue;
    }
    if (!current) continue;

    if (line.startsWith("标签:")) {
      current.tags = line
        .replace(/^标签:\s*/, "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    } else if (line.startsWith("highlight:") || line.startsWith("•")) {
      const text = line.replace(/^(highlight:|•)\s*/, "").trim();
      if (text) current.highlights.push(text);
    }
  }
  if (current) projects.push(current);

  // Extract level from overall match group 2 (may contain trailing text)
  let level = overall[2].trim();
  // Clean up level if it accidentally captured extra text
  const levelMatch = level.match(/^(强匹配|较好匹配|一般匹配|弱匹配)/);
  if (levelMatch) level = levelMatch[1];

  return {
    overallScore: parseFloat(overall[1]),
    level,
    bestScore: best ? parseFloat(best[1]) : parseFloat(overall[1]),
    projects,
    analysis,
  };
}

// ── Score tone helpers ───────────────────────────
export function scoreTone(score: number): {
  color: string;
  bar: string;
  glow: string;
  bg: string;
} {
  if (score >= 78) {
    return {
      color: "#00d4aa",
      bar: "linear-gradient(90deg, #00d4aa, #00f0ff)",
      glow: "rgba(0,212,170,0.25)",
      bg: "rgba(0,212,170,0.06)",
    };
  }
  if (score >= 62) {
    return {
      color: "#00f0ff",
      bar: "linear-gradient(90deg, #00f0ff, #7dd3fc)",
      glow: "rgba(0,240,255,0.2)",
      bg: "rgba(0,240,255,0.06)",
    };
  }
  if (score >= 45) {
    return {
      color: "#fbbf24",
      bar: "linear-gradient(90deg, #fbbf24, #f59e0b)",
      glow: "rgba(251,191,36,0.2)",
      bg: "rgba(251,191,36,0.06)",
    };
  }
  return {
    color: "#a1a1aa",
    bar: "linear-gradient(90deg, #71717a, #52525b)",
    glow: "rgba(161,161,170,0.12)",
    bg: "rgba(113,113,122,0.06)",
  };
}

// ── Component ────────────────────────────────────
export default function JdMatchReport({ data }: { data: JdReportData }) {
  const tone = scoreTone(data.overallScore);

  return (
    <div className="jd-report">
      {/* Header */}
      <div className="jd-report__header">
        <span className="jd-report__icon" aria-hidden>
          📋
        </span>
        <div className="jd-report__title-wrap">
          <h3 className="jd-report__title">JD 匹配报告</h3>
          <p className="jd-report__subtitle">基于项目库自动计算</p>
        </div>
      </div>

      {/* Score card */}
      <div
        className="jd-report__score-card"
        style={{ boxShadow: `0 0 28px ${tone.glow}` }}
      >
        <div className="jd-report__score-row">
          <div className="jd-report__score-main">
            <span
              className="jd-report__score-value"
              style={{ color: tone.color }}
            >
              {data.overallScore}
            </span>
            <span className="jd-report__score-unit">/100</span>
          </div>
          <div className="jd-report__score-meta">
            <span
              className="jd-report__level"
              style={{
                color: tone.color,
                borderColor: `${tone.color}40`,
                background: `${tone.bg}`,
              }}
            >
              {data.level}
            </span>
            <span className="jd-report__best">
              最佳 {data.bestScore}/100
            </span>
          </div>
        </div>
        <div className="jd-report__bar-track" aria-hidden>
          <div
            className="jd-report__bar-fill"
            style={{
              width: `${Math.min(data.overallScore, 100)}%`,
              background: tone.bar,
            }}
          />
        </div>
      </div>

      {/* Projects */}
      <p className="jd-report__section-label">
        Top {data.projects.length} 匹配项目
      </p>

      <div className="jd-report__projects">
        {data.projects.map((p) => {
          const pt = scoreTone(p.score);
          return (
            <article
              key={`${p.rank}-${p.name}`}
              className="jd-report__project"
            >
              <div className="jd-report__project-head">
                <span className="jd-report__rank" aria-hidden>
                  {p.rank}
                </span>
                <div className="jd-report__project-info">
                  <h4 className="jd-report__project-name">{p.name}</h4>
                  <span
                    className="jd-report__project-score"
                    style={{ color: pt.color }}
                  >
                    {p.score}
                    <span className="jd-report__project-score-unit">/100</span>
                  </span>
                </div>
              </div>

              {p.tags.length > 0 && (
                <div className="jd-report__tags">
                  {p.tags.map((tag) => (
                    <span key={tag} className="jd-report__tag">
                      {tag.replace(/\*\*/g, "")}
                    </span>
                  ))}
                </div>
              )}

              {p.highlights.length > 0 && (
                <ul className="jd-report__highlights">
                  {p.highlights.map((h) => (
                    <li key={h}>{h.replace(/\*\*/g, "")}</li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </div>

      {/* Analysis */}
      {data.analysis && (
        <div className="jd-report__analysis">
          <div className="jd-report__analysis-header">
            <span className="jd-report__analysis-icon" aria-hidden>
              💡
            </span>
            <p className="jd-report__section-label" style={{ marginBottom: 0 }}>
              AI 分析
            </p>
          </div>
          <p className="jd-report__analysis-text">{data.analysis}</p>
        </div>
      )}
    </div>
  );
}
