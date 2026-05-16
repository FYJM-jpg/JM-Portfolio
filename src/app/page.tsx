"use client";

import { useState } from "react";
import ChatWidget from "@/components/ChatWidget";

// ─── Data ───────────────────────────────────────────────────────────────────

const profile = {
  name: "JM",
  location: "深圳",
  title: "✦ AI Product Manager · Builder",
  tagline: "I build products that matter.",
  tags: ["Women in Tech", "AI Agent", "Vibe Coding", "Fintech"],
  about: `华为金融风控 BA/PM，白天写 PRD，晚上写代码。

做过最满意的事：把 RoarCycle 从一个 idea 变成了有人真的在用的小程序。

相信 AI 是让普通人也能做产品的杠杆，所以自学了 Next.js、FastAPI 和各种 AI 工具。不再等别人把工具造好，自己动手。`,
  education: [
    {
      school: "待补充",
      degree: "学历",
      period: "—",
      tags: ["产品管理", "数据分析"],
    },
  ],
  experience: [
    {
      company: "华为",
      role: "BA / 产品经理",
      period: "至今",
      desc: "负责金融风控产品线，从需求调研到方案落地全流程参与。擅长把复杂的业务逻辑翻译成用户能懂的产品逻辑。",
    },
  ],
  projects: [
    {
      name: "RoarCycle（循练）",
      role: "独立开发",
      desc: "女性健身周期微信小程序。基于 Stacy Sims《ROAR》理念，根据月经周期智能匹配训练方案。负责产品设计、前端开发和 AI 功能集成。",
      tags: ["微信小程序", "AI", "女性健康"],
    },
    {
      name: "Fairsay",
      role: "独立开发",
      desc: "会议打断行为识别。让每个人的声音都被听见——用 AI 记录谁在打断谁，被打断了多少次。",
      tags: ["AI", "NLP", "职场公平"],
    },
    {
      name: "herInspiration",
      role: "独立开发",
      desc: "小红书内容灵感自动化工具。热点抓取 → 匹配打分 → 周报生成，相似度 >80% 自动过滤。",
      tags: ["Python", "自动化", "内容创作"],
    },
  ],
  skills: [
    {
      category: "产品",
      items: ["需求分析", "业务建模", "PRD", "用户研究", "金融风控"],
    },
    {
      category: "技术",
      items: ["Next.js", "Python", "FastAPI", "Dify", "Prompt Engineering"],
    },
    {
      category: "AI",
      items: ["RAG", "Agent 开发", "Vibe Coding", "Cursor"],
    },
  ],
  contact: {
    email: "jm@email.com",
    github: "github.com/jm",
    wechat: "jm_lucky",
  },
};

// ─── Components ──────────────────────────────────────────────────────────────

type Tab = "about" | "work" | "projects";
const TABS: { id: Tab; label: string }[] = [
  { id: "about", label: "About" },
  { id: "work", label: "Working" },
  { id: "projects", label: "Projects" },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("about");

  return (
    <main className="min-h-screen" style={{ background: "var(--bg)" }}>
      <div className="max-w-2xl mx-auto px-6 py-12">

        {/* ── Hero ── */}
        <header className="mb-14">
          <div className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
            {/* 左：文字 */}
            <div className="flex-1 min-w-0">
              <p className="text-sm mb-2" style={{ color: "var(--text-light)" }}>
                {profile.location}
              </p>
              <h1
                className="text-6xl md:text-7xl font-bold tracking-tight mb-1"
                style={{ color: "var(--text)", lineHeight: 1.05 }}
              >
                {profile.name}
              </h1>
              <p className="text-lg mb-3" style={{ color: "var(--text-muted)" }}>
                {profile.title}
              </p>
              <p
                className="text-base mb-5 cursor"
                style={{ color: "var(--text)" }}
              >
                {profile.tagline}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-6">
                {profile.tags.map((t) => (
                  <span
                    key={t}
                    className="text-xs px-3 py-1 rounded-full"
                    style={{
                      background: "var(--accent-light)",
                      color: "var(--accent)",
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>

              {/* Tab Nav */}
              <nav className="flex gap-6 border-b" style={{ borderColor: "var(--border)" }}>
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="pb-2 text-sm font-medium transition-colors"
                    style={{
                      color: activeTab === tab.id ? "var(--accent)" : "var(--text-muted)",
                      borderBottom: activeTab === tab.id ? "2px solid var(--accent)" : "2px solid transparent",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* 右：占位图 */}
            <div className="shrink-0 w-48 h-48 md:w-64 md:h-64 rounded-2xl overflow-hidden" style={{ background: "var(--bg-alt)", border: "1px solid var(--border)" }}>
              {/* 占位：人像剪影 */}
              <div className="w-full h-full flex items-end justify-center" style={{ background: "linear-gradient(180deg, var(--bg-alt) 0%, var(--accent-light) 100%)" }}>
                {/* 简笔人形 SVG */}
                <svg width="60%" height="80%" viewBox="0 0 120 160" fill="none">
                  <circle cx="60" cy="35" r="22" fill="#c7d2fe" />
                  <path d="M20 160 C20 100, 40 85, 60 80 C80 85, 100 100, 100 160" fill="#c7d2fe" />
                </svg>
              </div>
            </div>
          </div>
        </header>

        {/* ── Tab Content ── */}
        <section className="mb-20">

          {/* About */}
          {activeTab === "about" && (
            <div className="space-y-10">
              <AboutSection title="About">
                <p
                  className="text-sm leading-7 whitespace-pre-line"
                  style={{ color: "var(--text-muted)" }}
                >
                  {profile.about}
                </p>
              </AboutSection>

              <AboutSection title="Skills">
                <div className="grid grid-cols-1 gap-4">
                  {profile.skills.map((s) => (
                    <div
                      key={s.category}
                      className="flex items-start gap-4"
                    >
                      <span
                        className="text-xs font-medium w-16 pt-1 shrink-0"
                        style={{ color: "var(--text-light)" }}
                      >
                        {s.category}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {s.items.map((item) => (
                          <span
                            key={item}
                            className="text-xs px-2.5 py-1 rounded"
                            style={{
                              background: "var(--bg-alt)",
                              color: "var(--text-muted)",
                            }}
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </AboutSection>

              <AboutSection title="Education">
                {profile.education.map((e) => (
                  <TimelineItem
                    key={e.school}
                    title={e.school}
                    subtitle={e.degree}
                    period={e.period}
                    tags={e.tags}
                  />
                ))}
              </AboutSection>

              <AboutSection title="Contact">
                <div className="space-y-2">
                  {[
                    { label: "Email", value: profile.contact.email, href: `mailto:${profile.contact.email}` },
                    { label: "GitHub", value: profile.contact.github, href: `https://${profile.contact.github}` },
                    { label: "Wechat", value: profile.contact.wechat },
                  ].map((c) => (
                    <div key={c.label} className="flex items-center gap-3">
                      <span className="text-xs w-16" style={{ color: "var(--text-light)" }}>{c.label}</span>
                      {c.href ? (
                        <a
                          href={c.href}
                          className="text-sm underline underline-offset-2"
                          style={{ color: "var(--accent)" }}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {c.value}
                        </a>
                      ) : (
                        <span className="text-sm" style={{ color: "var(--text-muted)" }}>{c.value}</span>
                      )}
                    </div>
                  ))}
                </div>
              </AboutSection>
            </div>
          )}

          {/* Work */}
          {activeTab === "work" && (
            <div className="space-y-1">
              {profile.experience.map((e, i) => (
                <div
                  key={e.company}
                  className="relative pl-6 py-5 border-b card-hover"
                  style={{ borderColor: "var(--border)" }}
                >
                  {/* 时间轴线 */}
                  <div
                    className="absolute left-0 top-7 w-2 h-2 rounded-full"
                    style={{ background: i === 0 ? "var(--accent)" : "var(--border)" }}
                  />
                  <div
                    className="absolute left-[3px] top-9 bottom-0 w-px"
                    style={{ background: "var(--border)" }}
                  />
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <h3 className="text-base font-semibold" style={{ color: "var(--text)" }}>
                        {e.company}
                      </h3>
                      <p className="text-sm" style={{ color: "var(--accent)" }}>
                        {e.role}
                      </p>
                    </div>
                    <span className="text-xs shrink-0 mt-1" style={{ color: "var(--text-light)" }}>
                      {e.period}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                    {e.desc}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Projects */}
          {activeTab === "projects" && (
            <div className="space-y-4">
              {profile.projects.map((p) => (
                <div
                  key={p.name}
                  className="p-5 rounded-xl border card-hover"
                  style={{
                    background: "var(--card)",
                    borderColor: "var(--border)",
                    boxShadow: "var(--shadow)",
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="text-base font-semibold" style={{ color: "var(--text)" }}>
                        {p.name}
                      </h3>
                      <p className="text-xs" style={{ color: "var(--text-light)" }}>
                        {p.role}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed mb-3" style={{ color: "var(--text-muted)" }}>
                    {p.desc}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.tags.map((t) => (
                      <span
                        key={t}
                        className="text-xs px-2 py-0.5 rounded"
                        style={{
                          background: "var(--accent-light)",
                          color: "var(--accent)",
                        }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Footer ── */}
        <footer
          className="pt-6 pb-4 border-t text-center"
          style={{ borderColor: "var(--border)" }}
        >
          <p className="text-xs" style={{ color: "var(--text-light)" }}>
            © 2025 {profile.name} · 有问题找右下角 AI 分身
          </p>
        </footer>
      </div>

      <ChatWidget />
    </main>
  );
}

function AboutSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2
        className="text-xs font-semibold uppercase tracking-widest mb-4"
        style={{ color: "var(--text-light)" }}
      >
        {title}
      </h2>
      {children}
    </div>
  );
}

function TimelineItem({
  title,
  subtitle,
  period,
  tags,
}: {
  title: string;
  subtitle: string;
  period: string;
  tags: string[];
}) {
  return (
    <div className="relative pl-6 py-3">
      <div
        className="absolute left-0 top-3.5 w-2 h-2 rounded-full"
        style={{ background: "var(--border)" }}
      />
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-medium" style={{ color: "var(--text)" }}>
            {title}
          </h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-light)" }}>
            {subtitle}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {tags.map((t) => (
              <span
                key={t}
                className="text-xs px-2 py-0.5 rounded"
                style={{ background: "var(--bg-alt)", color: "var(--text-light)" }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <span className="text-xs shrink-0 mt-0.5" style={{ color: "var(--text-light)" }}>
          {period}
        </span>
      </div>
    </div>
  );
}
