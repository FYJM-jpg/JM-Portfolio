"use client";

import { useState, useEffect, useCallback, useRef } from "react";

/* ═══ Types ══════════════════════════════════ */
interface Project {
  id: string;
  name: string;
  role?: string;
  org?: string;
  period?: string;
  type: string;
  domain?: string[];
  tech_stack?: string[];
  desc?: string;
  highlights?: string[];
  status?: "Live" | "WIP" | "Beta" | "Done";
  scope?: "work" | "personal";
  star?: Record<string, unknown>;
  achievements?: string[];
  skills_demonstrated?: string[];
  jd_tags?: string[];
  portfolio_url?: string;
  visible?: boolean;
}

interface Profile {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  education: string;
  summary: string;
}

interface JourneyItem {
  id: string;
  title: string;
  subtitle: string;
  period: string;
  tags?: string[];
  isCurrent?: boolean;
  visible?: boolean;
}

interface DataStore {
  version: string;
  owner: string;
  updated: string;
  profile: Profile;
  projects: Project[];
  journey?: JourneyItem[];
  site?: Record<string, unknown>;
}

/* ═══ Type badge colors ═══════════════════════ */
const TYPE_STYLES: Record<string, { bg: string; color: string }> = {
  work:        { bg: "rgba(0,240,255,0.08)", color: "#00f0ff" },
  "work-internal": { bg: "rgba(191,0,255,0.08)", color: "#bf00ff" },
  personal:    { bg: "rgba(0,255,65,0.08)",  color: "#00ff41" },
  internship:  { bg: "rgba(255,189,46,0.08)", color: "#ffbd2e" },
  "open-source": { bg: "rgba(255,100,100,0.08)", color: "#ff6464" },
  community:   { bg: "rgba(255,150,255,0.08)", color: "#ff96ff" },
};

/* ═══ Status colors ═══════════════════════════ */
const STATUS_DOT: Record<string, string> = {
  Live: "#27c93f",
  WIP: "#ffbd2e",
  Beta: "#00f0ff",
  Done: "#94a3b8",
};

/* ═══ Empty project template ══════════════════ */
const EMPTY_PROJECT: Project = {
  id: "",
  name: "",
  role: "",
  org: "",
  period: "",
  type: "personal",
  domain: [],
  tech_stack: [],
  desc: "",
  highlights: [],
};

const EMPTY_JOURNEY: JourneyItem = {
  id: "",
  title: "",
  subtitle: "",
  period: "",
  tags: [],
  isCurrent: false,
  visible: true,
};

/* ═══ Component ═══════════════════════════════ */
export default function AdminPage() {
  /* ── State ─────────────────────────────── */
  const [data, setData] = useState<DataStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [adminDisabled, setAdminDisabled] = useState(false);
  const [activeTab, setActiveTab] = useState<"projects" | "journey" | "profile" | "site">("projects");
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isNewProject, setIsNewProject] = useState(false);
  const [editingJourney, setEditingJourney] = useState<JourneyItem | null>(null);
  const [isNewJourney, setIsNewJourney] = useState(false);
  const [journeyDraft, setJourneyDraft] = useState<JourneyItem>({ ...EMPTY_JOURNEY });
  const [journeyTagInput, setJourneyTagInput] = useState("");
  const [deleteJourneyConfirmId, setDeleteJourneyConfirmId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  /* ── Form draft state (for edit modal) ──── */
  const [draft, setDraft] = useState<Project>({ ...EMPTY_PROJECT });
  const [tagInput, setTagInput] = useState("");

  /* ── Fetch data ─────────────────────────── */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin");
      if (res.status === 403) {
        setAdminDisabled(true);
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
    } catch {
      showToast("加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ── Toast helper ───────────────────────── */
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  };

  const dismissToast = () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
  };

  /* ── Save project ───────────────────────── */
  const postProject = async (
    project: Omit<Project, "visible"> & { visible?: boolean | null },
    opts?: { successMsg?: string; closeModal?: boolean }
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        showToast(opts?.successMsg ?? `✅ 已更新「${project.name}」`);
        if (opts?.closeModal !== false) {
          setEditingProject(null);
          setIsNewProject(false);
        }
        await fetchData();
        return true;
      }
      showToast(`❌ 保存失败: ${json.error || `HTTP ${res.status}`}`);
      return false;
    } catch {
      showToast("❌ 网络错误 — 请确认 dev server 已启动 (npm run dev)");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveProject = async () => {
    if (!draft.name.trim() || !draft.id.trim()) {
      showToast("⚠️ 名称和 ID 不能为空"); return;
    }

    const trimOrUndef = (v?: string) => {
      const t = v?.trim();
      return t || undefined;
    };
    const listOrUndef = (v?: string[]) => {
      const filtered = v?.map((s) => s.trim()).filter(Boolean);
      return filtered && filtered.length > 0 ? filtered : undefined;
    };

    const cleanProject: Omit<Project, "visible"> & { visible?: boolean | null } = {
      ...draft,
      id: draft.id.trim(),
      name: draft.name.trim(),
      role: trimOrUndef(draft.role),
      org: trimOrUndef(draft.org),
      period: trimOrUndef(draft.period),
      desc: trimOrUndef(draft.desc),
      domain: listOrUndef(draft.domain),
      tech_stack: listOrUndef(draft.tech_stack),
      highlights: listOrUndef(draft.highlights),
      scope: draft.scope || undefined,
      status: draft.status || undefined,
      visible: draft.visible === false ? false : null,
    };

    await postProject(cleanProject, {
      successMsg: `✅ ${isNewProject ? "已添加" : "已更新"}「${cleanProject.name}」`,
    });
  };

  const toggleProjectVisible = async (p: Project) => {
    await postProject(
      { ...p, visible: p.visible === false ? null : false },
      {
        successMsg: p.visible === false ? `👁 已展示「${p.name}」` : `🚫 已隐藏「${p.name}」`,
        closeModal: false,
      }
    );
  };

  /* ── Delete project ──────────────────────── */
  const deleteProject = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        showToast("🗑️ 已删除");
        setDeleteConfirmId(null);
        await fetchData();
      } else {
        showToast("❌ 删除失败");
      }
    } catch {
      showToast("❌ 网络错误");
    } finally {
      setSaving(false);
    }
  };

  /* ── Save profile ────────────────────────── */
  const saveProfile = async (profile: Profile) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      if (res.ok) { showToast("✅ Profile 已更新"); await fetchData(); }
      else { showToast("❌ 保存失败"); }
    } catch { showToast("❌ 网络错误"); }
    finally { setSaving(false); }
  };

  /* ── Save site content ────────────────────── */
  const saveSite = async (siteData: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site: siteData }),
      });
      if (res.ok) { showToast("✅ Site Content 已更新"); await fetchData(); }
      else { showToast("❌ 保存失败"); }
    } catch { showToast("❌ 网络错误"); }
    finally { setSaving(false); }
  };

  /* ── Save journey list ───────────────────── */
  const saveJourney = async (items: JourneyItem[]) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journey: items }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        showToast("✅ Journey 已更新");
        setEditingJourney(null);
        setIsNewJourney(false);
        await fetchData();
        return true;
      }
      showToast(`❌ 保存失败: ${json.error || `HTTP ${res.status}`}`);
      return false;
    } catch {
      showToast("❌ 网络错误");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveJourneyItem = async () => {
    if (!journeyDraft.id.trim() || !journeyDraft.title.trim()) {
      showToast("⚠️ ID 和标题不能为空");
      return;
    }

    const clean: JourneyItem = {
      id: journeyDraft.id.trim(),
      title: journeyDraft.title.trim(),
      subtitle: journeyDraft.subtitle.trim(),
      period: journeyDraft.period.trim(),
      tags: journeyDraft.tags?.map((t) => t.trim()).filter(Boolean),
      ...(journeyDraft.isCurrent ? { isCurrent: true } : {}),
      ...(journeyDraft.visible === false ? { visible: false } : {}),
    };

    const current = data?.journey ?? [];
    const idx = current.findIndex((j) => j.id === clean.id);
    let next = idx >= 0
      ? current.map((j, i) => (i === idx ? clean : j))
      : [...current, clean];

    if (clean.isCurrent) {
      next = next.map((j) => {
        if (j.id === clean.id) return { ...j, isCurrent: true };
        const { isCurrent: _, ...rest } = j;
        return rest;
      });
    } else {
      next = next.map((j) => {
        if (j.id !== clean.id) return j;
        const { isCurrent: _, ...rest } = clean;
        return rest;
      });
    }

    await saveJourney(next);
  };

  const deleteJourneyItem = async (id: string) => {
    const next = (data?.journey ?? []).filter((j) => j.id !== id);
    const ok = await saveJourney(next);
    if (ok) setDeleteJourneyConfirmId(null);
  };

  const moveJourneyItem = async (id: string, direction: "up" | "down") => {
    const items = [...(data?.journey ?? [])];
    const idx = items.findIndex((j) => j.id === id);
    if (idx < 0) return;
    const swap = direction === "up" ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= items.length) return;
    [items[idx], items[swap]] = [items[swap], items[idx]];
    await saveJourney(items);
  };

  const toggleJourneyVisible = async (id: string) => {
    const next = (data?.journey ?? []).map((j) =>
      j.id === id ? { ...j, visible: j.visible === false ? undefined : false } : j
    );
    await saveJourney(next);
  };

  const openNewJourney = () => {
    const newId = `j${String((data?.journey?.length ?? 0) + 1).padStart(3, "0")}`;
    const draft = { ...EMPTY_JOURNEY, id: newId };
    setJourneyDraft(draft);
    setEditingJourney(draft);
    setIsNewJourney(true);
  };

  const openEditJourney = (item: JourneyItem) => {
    setJourneyDraft({ ...item, tags: item.tags ? [...item.tags] : [] });
    setEditingJourney(item);
    setIsNewJourney(false);
  };

  const addJourneyTag = () => {
    if (!journeyTagInput.trim()) return;
    setJourneyDraft({
      ...journeyDraft,
      tags: [...(journeyDraft.tags ?? []), journeyTagInput.trim()],
    });
    setJourneyTagInput("");
  };

  const removeJourneyTag = (idx: number) => {
    const tags = [...(journeyDraft.tags ?? [])];
    tags.splice(idx, 1);
    setJourneyDraft({ ...journeyDraft, tags });
  };

  /* ── Open edit modal ─────────────────────── */
  const openEdit = (project: Project) => {
    setDraft({ ...project });
    setEditingProject(project);
    setIsNewProject(false);
  };

  /* ── Open new project modal ──────────────── */
  const openNew = () => {
    const newId = `p${String(data!.projects.length + 1).padStart(3, "0")}`;
    setDraft({ ...EMPTY_PROJECT, id: newId, type: "personal", status: "WIP" });
    setEditingProject({ ...EMPTY_PROJECT, id: newId, type: "personal", status: "WIP" });
    setIsNewProject(true);
  };

  /* ── Add tag to draft ────────────────────── */
  const addTag = (field: "domain" | "tech_stack" | "highlights") => {
    if (!tagInput.trim()) return;
    const tags = [...(draft[field] || []), tagInput.trim()];
    setDraft({ ...draft, [field]: tags });
    setTagInput("");
  };

  /* ── Remove tag from draft ────────────────── */
  const removeTag = (field: "domain" | "tech_stack" | "highlights", idx: number) => {
    const tags = [...(draft[field] || [])];
    tags.splice(idx, 1);
    setDraft({ ...draft, [field]: tags.length > 0 ? tags : [] });
  };

  /* ── Filtered projects ───────────────────── */
  const filteredProjects = data?.projects.filter((p) =>
    !searchQuery ||
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.org?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.role?.toLowerCase().includes(searchQuery.toLowerCase())
  ) ?? [];

  /* ── Loading state / Admin disabled ──────── */
  if (loading && !data) {
    return (
      <div className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto" style={{ background: "var(--bg-primary)" }}>
        <div className="mb-8">
          <div className="h-6 w-48 rounded admin-skeleton-row" style={{ height: "1.5rem" }} />
          <div className="h-4 w-72 rounded mt-2 admin-skeleton-row" style={{ height: "0.875rem", marginTop: "0.5rem" }} />
        </div>
        <div className="admin-skeleton-list" aria-busy="true" aria-label="加载管理数据">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="admin-skeleton-row" />
          ))}
        </div>
      </div>
    );
  }

  /* ── Admin disabled in production ───────── */
  if (adminDisabled) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg-primary)" }}>
        <div className="text-center space-y-4 p-8 rounded-xl max-w-md" style={{
          background: "rgba(17,17,25,0.9)",
          border: "1px solid #1e1e2a",
        }}>
          <div className="text-4xl">🔒</div>
          <h1 className="text-lg font-bold font-mono" style={{ color: "#e4e4e7" }}>Admin Panel Disabled</h1>
          <p className="text-sm text-[#52525b] font-mono leading-relaxed">
            管理后台仅限本地开发环境使用。<br />
            生产环境已关闭此功能。
          </p>
          <a
            href="/"
            className="inline-block px-5 py-2.5 rounded-lg text-sm font-mono transition-colors"
            style={{ color: "var(--neon-cyan)", border: "1px solid rgba(0,240,255,0.2)" }}
          >
            ← 返回首页
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto" style={{ background: "var(--bg-primary)" }}>

      {/* ══ Header ═════════════════════════════ */}
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl font-bold font-mono flex items-center gap-2" style={{ color: "#e4e4e7" }}>
            <span style={{ color: "var(--neon-cyan)" }}>$_</span> admin_panel
          </h1>
          <p className="text-xs text-[#52525b] mt-1 font-mono">
            data/projects.json · v{data?.version} · 最后更新: {data?.updated}
            <span className="text-[#333344]"> · 保存后首页自动同步（切回标签页即刷新）</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-lg text-xs font-mono transition-colors hover:bg-[rgba(0,255,65,0.06)]"
            style={{ color: "var(--neon-green)", border: "1px solid rgba(0,255,65,0.15)" }}
          >
            ↗ 预览网站
          </a>
          {/* Search */}
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 搜索项目..."
            className="text-xs px-3 py-2 rounded-lg outline-none w-44 font-mono"
            style={{
              background: "rgba(17,17,25,0.9)",
              color: "#e4e4e7",
              border: "1px solid #1e1e2a",
              caretColor: "var(--neon-cyan)",
            }}
          />

          {/* Refresh button */}
          <button onClick={fetchData}
            className="px-3 py-2 rounded-lg text-xs font-mono transition-colors hover:bg-[rgba(0,240,255,0.06)]"
            style={{ color: "#52525b", border: "1px solid #1e1e2a" }}
          >
            🔄 刷新
          </button>
        </div>
      </header>

      {/* ══ Tabs ═══════════════════════════════ */}
      <div className="admin-tabs" role="tablist" aria-label="管理面板分区">
        {([
          {
            id: "projects" as const,
            label: "Projects",
            count: `${(data?.projects ?? []).filter((p) => p.visible !== false).length}/${data?.projects.length ?? 0}`,
          },
          {
            id: "journey" as const,
            label: "Journey",
            count: `${(data?.journey ?? []).filter((j) => j.visible !== false).length}/${data?.journey?.length ?? 0}`,
          },
          { id: "profile" as const, label: "Profile" },
          { id: "site" as const, label: "Site" },
        ]).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`admin-tab ${activeTab === tab.id ? "admin-tab--active" : ""}`}
          >
            {tab.label}
            {"count" in tab && tab.count && (
              <span className="admin-tab__count">{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ═══════ Projects Tab ═══════════════════ */}
      {activeTab === "projects" && (
        <>
          {/* Toolbar */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs text-[#333344] font-mono">
              搜索匹配 {filteredProjects.length} / {data?.projects.length} 个 · 关闭展示开关后首页不显示
            </p>
            <button
              onClick={openNew}
              className="cyber-btn !py-2 !px-4 !text-xs"
            >
              + 新增项目
            </button>
          </div>

          {/* Project cards list */}
          <div className="space-y-3">
            {filteredProjects.map((p) => {
              const ts = TYPE_STYLES[p.type] || TYPE_STYLES["personal"];
              const shown = p.visible !== false;
              return (
                <div
                  key={p.id}
                  className="group flex items-start gap-4 p-4 rounded-lg transition-all duration-200"
                  style={{
                    background: "rgba(17,17,25,0.85)",
                    border: `1px solid ${shown ? "#1e1e2a" : "rgba(255,68,68,0.15)"}`,
                    opacity: shown ? 1 : 0.55,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = shown ? "rgba(0,240,255,0.12)" : "rgba(255,68,68,0.2)";
                    e.currentTarget.style.background = "rgba(20,20,30,0.95)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = shown ? "#1e1e2a" : "rgba(255,68,68,0.15)";
                    e.currentTarget.style.background = "rgba(17,17,25,0.85)";
                  }}
                >
                  {/* Left: type badge + info */}
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openEdit(p)}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs font-mono font-bold" style={{ color: ts.color }}>{`[${p.id}]`}</span>
                      <h3 className="font-bold text-sm truncate" style={{ color: shown ? "#e4e4e7" : "#52525b" }}>{p.name}</h3>
                      {!shown && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded font-mono uppercase tracking-wider"
                          style={{ color: "#ff6464", background: "rgba(255,100,100,0.1)", border: "1px solid rgba(255,100,100,0.2)" }}>
                          hidden
                        </span>
                      )}
                      {p.status && (
                        <span className="flex items-center gap-1 text-[10px]" style={{ color: STATUS_DOT[p.status] }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_DOT[p.status] }} />
                          {p.status}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#52525b] truncate">{p.role}{p.org ? ` · ${p.org}` : ""}</p>
                    <p className="text-[10px] text-[#333344] mt-0.5">{p.period}</p>
                    {/* Domain tags preview */}
                    {p.domain && p.domain.length > 0 && (
                      <div className="flex gap-1.5 mt-2 flex-wrap">
                        {p.domain.slice(0, 5).map((d, i) => (
                          <span key={i} className="text-[9px] px-1.5 py-0.5 rounded font-mono"
                            style={{ background: `${ts.bg}`, color: ts.color, opacity: 0.7 }}>{d}</span>
                        ))}
                        {p.domain.length > 5 && <span className="text-[9px] text-[#333344]">+{p.domain.length - 5}</span>}
                      </div>
                    )}
                  </div>

                  {/* Right: actions */}
                  <div className="flex flex-col gap-1.5 shrink-0 pt-1 items-end">
                    <VisibilityToggle
                      shown={shown}
                      disabled={saving}
                      onToggle={() => toggleProjectVisible(p)}
                    />
                    <button
                      onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                      className="px-2.5 py-1 rounded text-[10px] font-mono transition-colors"
                      style={{ color: "#52525b", background: "rgba(0,240,255,0.04)", border: "1px solid rgba(0,240,255,0.1)" }}
                    >
                      ✏️ 编辑
                    </button>
                    {deleteConfirmId === p.id ? (
                      <div className="flex gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteProject(p.id); }}
                          className="px-2 py-1 rounded text-[10px] font-mono"
                          style={{ color: "#ff4444", background: "rgba(255,68,68,0.1)", border: "1px solid rgba(255,68,68,0.2)" }}
                        >
                          确认删除?
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(null); }}
                          className="px-2 py-1 rounded text-[10px]"
                          style={{ color: "#52525b" }}
                        >
                          取消
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(p.id); }}
                        className="px-2.5 py-1 rounded text-[10px] font-mono transition-colors"
                        style={{ color: "#52525b", background: "rgba(255,68,68,0.04)", border: "1px solid rgba(255,68,68,0.1)" }}
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredProjects.length === 0 && (
              <div className="text-center py-16 text-sm text-[#333344] font-mono">
                没有找到项目
              </div>
            )}
          </div>
        </>
      )}

      {/* ═══════ Journey Tab ════════════════════ */}
      {activeTab === "journey" && (
        <div role="tabpanel" id="panel-journey" aria-labelledby="tab-journey">
          <div className="admin-toolbar">
            <p className="admin-toolbar__hint">
              自上而下为首页展示顺序 · 关闭展示开关后条目保留但不显示
            </p>
            <button type="button" onClick={openNewJourney} className="cyber-btn !py-2 !px-4 !text-xs">
              新增条目
            </button>
          </div>

          <div className="admin-list">
            {(data?.journey ?? []).map((item, i, arr) => {
              const shown = item.visible !== false;
              return (
                <div
                  key={item.id}
                  className={`admin-list-row ${shown ? "" : "admin-list-row--hidden"}`}
                >
                  <div
                    className="admin-list-row__main"
                    onClick={() => openEditJourney(item)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openEditJourney(item);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`编辑 ${item.title}`}
                  >
                    <div className="admin-list-row__head">
                      <span className="admin-list-row__id">[{item.id}]</span>
                      <h3 className="admin-list-row__title">{item.title}</h3>
                      {!shown && <span className="admin-badge admin-badge--hidden">hidden</span>}
                      {item.isCurrent && <span className="admin-badge admin-badge--current">current</span>}
                    </div>
                    <p className="admin-list-row__meta">{item.subtitle}</p>
                    <p className="admin-list-row__period">{item.period}</p>
                    {item.tags && item.tags.length > 0 && (
                      <div className="admin-list-row__tags">
                        {item.tags.slice(0, 5).map((t) => (
                          <span key={t} className="cyber-tag">{t}</span>
                        ))}
                        {item.tags.length > 5 && (
                          <span className="text-xs text-[var(--text-subtle)]">+{item.tags.length - 5}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="admin-list-row__actions">
                    <VisibilityToggle
                      shown={shown}
                      disabled={saving}
                      onToggle={() => toggleJourneyVisible(item.id)}
                    />
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => moveJourneyItem(item.id, "up")}
                        disabled={i === 0 || saving}
                        className="admin-btn-icon"
                        aria-label="上移"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveJourneyItem(item.id, "down")}
                        disabled={i === arr.length - 1 || saving}
                        className="admin-btn-icon"
                        aria-label="下移"
                      >
                        ↓
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditJourney(item)}
                      className="admin-btn-ghost"
                    >
                      编辑
                    </button>
                    {deleteJourneyConfirmId === item.id ? (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => deleteJourneyItem(item.id)}
                          className="admin-btn-danger"
                        >
                          确认删除
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteJourneyConfirmId(null)}
                          className="admin-btn-ghost"
                        >
                          取消
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteJourneyConfirmId(item.id)}
                        className="admin-btn-danger"
                        aria-label={`删除 ${item.title}`}
                      >
                        删除
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {(data?.journey?.length ?? 0) === 0 && (
              <div className="admin-empty" role="status">
                <div className="admin-empty__icon" aria-hidden>🛤</div>
                <p className="admin-empty__title">还没有 Journey 条目</p>
                <p className="admin-empty__desc">
                  添加你的职业经历，它们会按顺序显示在首页时间线上。
                </p>
                <button type="button" onClick={openNewJourney} className="cyber-btn !py-2 !px-5 !text-xs">
                  新增第一条
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════ Profile Tab ════════════════════ */}
      {activeTab === "profile" && data && (
        <ProfileEditor
          profile={data.profile}
          onSave={saveProfile}
          saving={saving}
        />
      )}

      {/* ═══════ Site Content Tab ═══════════════ */}
      {activeTab === "site" && data && (
        <SiteContentEditor
          siteData={data.site}
          onSave={saveSite}
          saving={saving}
        />
      )}

      {/* ═════ Edit Modal ═══════════════════════ */}
      {editingProject && (
        <EditModal
          project={draft}
          isNew={isNewProject}
          saving={saving}
          onChange={setDraft}
          tagInput={tagInput}
          onTagInputChange={setTagInput}
          onAddTag={addTag}
          onRemoveTag={removeTag}
          onSave={saveProject}
          onClose={() => { setEditingProject(null); setIsNewProject(false); }}
        />
      )}

      {editingJourney && (
        <JourneyEditModal
          item={journeyDraft}
          isNew={isNewJourney}
          saving={saving}
          tagInput={journeyTagInput}
          onChange={setJourneyDraft}
          onTagInputChange={setJourneyTagInput}
          onAddTag={addJourneyTag}
          onRemoveTag={removeJourneyTag}
          onSave={saveJourneyItem}
          onClose={() => { setEditingJourney(null); setIsNewJourney(false); }}
        />
      )}

      {/* ═══ Toast ══════════════════════════════ */}
      {toast && (
        <div className="admin-toast" role="status" aria-live="polite">
          <span>{toast}</span>
          <button
            type="button"
            className="admin-toast__dismiss"
            onClick={dismissToast}
            aria-label="关闭通知"
          >
            ×
          </button>
        </div>
      )}

    </div>
  );
}

/* ════════════════════════════════════════════════
 *  Profile Editor (sub-component)
 * ════════════════════════════════════════════════ */
function ProfileEditor({
  profile,
  onSave,
  saving,
}: {
  profile: Profile;
  onSave: (p: Profile) => void;
  saving: boolean;
}) {
  const [edit, setEdit] = useState<Profile>({ ...profile });

  const fieldClass = "w-full text-sm px-3 py-2 rounded-lg outline-none font-mono transition-all";
  const inputStyle = {
    background: "rgba(17,17,25,0.9)",
    color: "#e4e4e7",
    border: "1px solid #1e1e2a",
    caretColor: "var(--neon-cyan)",
  };
  const focusStyle = {
    borderColor: "rgba(0,240,255,0.3)",
    boxShadow: "0 0 12px rgba(0,240,255,0.04)",
  };

  return (
    <div className="rounded-lg p-6 space-y-5" style={{
      background: "rgba(17,17,25,0.85)",
      border: "1px solid #1e1e2a",
    }}>
      <h2 className="text-sm font-bold font-mono mb-4" style={{ color: "var(--neon-cyan)" }}>{"// 编辑个人档案"}</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Name" value={edit.name}
          onChange={(v) => setEdit({ ...edit, name: v })} />
        <Field label="Title" value={edit.title}
          onChange={(v) => setEdit({ ...edit, title: v })} />
        <Field label="Email" value={edit.email}
          onChange={(v) => setEdit({ ...edit, email: v })} />
        <Field label="Phone" value={edit.phone}
          onChange={(v) => setEdit({ ...edit, phone: v })} />
        <Field label="Location" value={edit.location}
          onChange={(v) => setEdit({ ...edit, location: v })} />
        <Field label="Education" value={edit.education}
          onChange={(v) => setEdit({ ...edit, education: v })} />
      </div>

      <div>
        <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-2">Summary</label>
        <textarea
          value={edit.summary}
          onChange={(e) => setEdit({ ...edit, summary: e.target.value })}
          rows={4}
          className={`${fieldClass} resize-none`}
          onFocus={(e) => Object.assign(e.target.style, focusStyle)}
          onBlur={(e) => { e.target.style.border = "1px solid #1e1e2a"; e.target.style.boxShadow = ""; }}
          style={inputStyle}
        />
      </div>

      <div className="pt-3 flex justify-end">
        <button
          onClick={() => onSave(edit)}
          disabled={saving}
          className="cyber-btn !py-2.5 !px-6 disabled:opacity-40"
        >
          {saving ? "保存中..." : "💾 保存 Profile"}
        </button>
      </div>
    </div>
  );
}

/* ═══ Simple form field ═══════════════════════ */
function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const inputStyle = {
    background: "rgba(17,17,25,0.9)",
    color: "#e4e4e7",
    border: "1px solid #1e1e2a",
    caretColor: "var(--neon-cyan)",
  };
  return (
    <div>
      <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1.5">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono transition-all"
        onFocus={(e) => { e.target.style.borderColor = "rgba(0,240,255,0.3)"; e.target.style.boxShadow = "0 0 12px rgba(0,240,255,0.04)"; }}
        onBlur={(e) => { e.target.style.border = "1px solid #1e1e2a"; e.target.style.boxShadow = ""; }}
        style={inputStyle}
      />
    </div>
  );
}

/* ════════════════════════════════════════════════
 *  Site Content Editor (sub-component)
 * ════════════════════════════════════════════════ */
function SiteContentEditor({
  siteData,
  onSave,
  saving,
}: {
  siteData?: Record<string, unknown>;
  onSave: (site: Record<string, unknown>) => void;
  saving: boolean;
}) {
  const [edit, setEdit] = useState<Record<string, unknown>>(
    siteData ? JSON.parse(JSON.stringify(siteData)) : {}
  );
  const [tagInput, setTagInput] = useState("");

  const baseStyle = {
    background: "rgba(17,17,25,0.98)",
    color: "#e4e4e7",
    border: "1px solid #1e1e2a",
    caretColor: "var(--neon-cyan)",
  };

  const focusStyle = {
    borderColor: "rgba(0,240,255,0.3)",
    boxShadow: "0 0 12px rgba(0,240,255,0.04)",
  };

  const getNested = (path: string, dv: unknown = "") => {
    const parts = path.split(".");
    let v: unknown = edit;
    for (const p of parts) {
      if (v && typeof v === "object") v = (v as Record<string, unknown>)[p];
      else return dv;
    }
    return v ?? dv;
  };

  const setNested = (path: string, value: unknown) => {
    const parts = path.split(".");
    const newEdit = JSON.parse(JSON.stringify(edit));
    let obj = newEdit;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!obj[parts[i]] || typeof obj[parts[i]] !== "object") {
        obj[parts[i]] = {};
      }
      obj = obj[parts[i]] as Record<string, unknown>;
    }
    obj[parts[parts.length - 1]] = value;
    setEdit(newEdit);
  };

  const getArray = (path: string): string[] => {
    const v = getNested(path, []);
    return Array.isArray(v) ? v : [];
  };

  const setArray = (path: string, values: string[]) => {
    setNested(path, values);
  };

  const sanitizeForSave = (site: Record<string, unknown>): Record<string, unknown> => {
    const s = JSON.parse(JSON.stringify(site)) as Record<string, unknown>;
    const cleanStrings = (arr: unknown) =>
      Array.isArray(arr)
        ? (arr as string[]).map((x) => x.trim()).filter(Boolean)
        : arr;

    const hero = s.hero as Record<string, unknown> | undefined;
    if (hero) {
      hero.taglines = cleanStrings(hero.taglines);
      hero.about = cleanStrings(hero.about);
      hero.badges = cleanStrings(hero.badges);
      if (Array.isArray(hero.stats)) {
        hero.stats = (hero.stats as Array<{ label: string; value: string }>)
          .map((st) => ({ label: st.label.trim(), value: st.value.trim() }))
          .filter((st) => st.label || st.value);
      }
    }
    s.about = cleanStrings(s.about);
    s.skills = cleanStrings(s.skills);
    if (Array.isArray(s.links)) {
      s.links = (s.links as Array<{ label: string; href: string; icon: string }>).filter(
        (l) => l.label.trim()
      );
    }
    return s;
  };

  /* Helper: list field with add/remove */
  const tagListField = (
    label: string,
    path: string,
    items: string[],
    multiLine?: boolean,
  ) => (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-[10px] font-mono uppercase tracking-widest text-[#52525b]">{label}</label>
        <span className="text-[9px] text-[#333344]">{items.length} items</span>
      </div>
      {multiLine ? (
        <div className="space-y-1.5">
          {items.map((item, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={item}
                onChange={(e) => {
                  const next = [...items];
                  next[i] = e.target.value;
                  setArray(path, next);
                }}
                className="flex-1 text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
                style={baseStyle}
              />
              <button
                onClick={() => {
                  const next = [...items];
                  next.splice(i, 1);
                  setArray(path, next);
                }}
                className="px-2 py-1 rounded text-[10px] text-[#52525b] hover:text-red-400"
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setArray(path, [...items, ""])}
            className="text-[10px] px-3 py-1 rounded font-mono"
            style={{ color: "var(--neon-cyan)", background: "rgba(0,240,255,0.06)", border: "1px solid rgba(0,240,255,0.15)" }}
          >
            + 添加一行
          </button>
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px] p-2 rounded-lg" style={{ background: "rgba(0,0,0,0.2)" }}>
            {items.map((item, i) => (
              <span key={i} className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded font-mono"
                style={{ background: "rgba(0,240,255,0.08)", color: "#a1a1aa" }}>
                {item}
                <button onClick={() => {
                  const next = [...items];
                  next.splice(i, 1);
                  setArray(path, next);
                }} className="text-[#52525b] hover:text-red-400 text-[10px]">×</button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (tagInput.trim()) {
                    setArray(path, [...items, tagInput.trim()]);
                    setTagInput("");
                  }
                }
              }}
              className="flex-1 text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
              style={baseStyle}
              placeholder={`输入标签，回车添加`}
            />
            <button
              onClick={() => {
                if (tagInput.trim()) {
                  setArray(path, [...items, tagInput.trim()]);
                  setTagInput("");
                }
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-mono"
              style={{ color: "var(--neon-cyan)", background: "rgba(0,240,255,0.06)", border: "1px solid rgba(0,240,255,0.15)" }}
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );

  /* Stats editor */
  const statsEditor = () => {
    const hero = (edit.hero as Record<string, unknown>) || {};
    const stats = (hero.stats as Array<{ label: string; value: string }>) || [];
    return (
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-[10px] font-mono uppercase tracking-widest text-[#52525b]">Stats</label>
          <span className="text-[9px] text-[#333344]">{stats.length} items</span>
        </div>
        <div className="space-y-2">
          {stats.map((stat, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={stat.label}
                onChange={(e) => {
                  const next = [...stats];
                  next[i] = { ...next[i], label: e.target.value };
                  setNested("hero.stats", next);
                }}
                className="flex-1 text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
                style={baseStyle}
                placeholder="Label"
              />
              <input
                value={stat.value}
                onChange={(e) => {
                  const next = [...stats];
                  next[i] = { ...next[i], value: e.target.value };
                  setNested("hero.stats", next);
                }}
                className="w-24 text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
                style={baseStyle}
                placeholder="Value"
              />
              <button
                onClick={() => {
                  const next = [...stats];
                  next.splice(i, 1);
                  setNested("hero.stats", next);
                }}
                className="px-2 py-1 rounded text-[10px] text-[#52525b] hover:text-red-400"
              >
                ×
              </button>
            </div>
          ))}
          <button
            onClick={() => setNested("hero.stats", [...stats, { label: "", value: "" }])}
            className="text-[10px] px-3 py-1 rounded font-mono"
            style={{ color: "var(--neon-cyan)", background: "rgba(0,240,255,0.06)", border: "1px solid rgba(0,240,255,0.15)" }}
          >
            + 添加 Stat
          </button>
        </div>
      </div>
    );
  };

  /* Links editor */
  const linksEditor = () => {
    const links = (edit.links as Array<{ label: string; href: string; icon: string }>) || [];
    return (
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-[10px] font-mono uppercase tracking-widest text-[#52525b]">Links</label>
          <span className="text-[9px] text-[#333344]">{links.length} links</span>
        </div>
        <div className="space-y-2">
          {links.map((link, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={link.label}
                onChange={(e) => {
                  const next = [...links];
                  next[i] = { ...next[i], label: e.target.value };
                  setNested("links", next);
                }}
                className="w-20 text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
                style={baseStyle}
                placeholder="Label"
              />
              <input
                value={link.href}
                onChange={(e) => {
                  const next = [...links];
                  next[i] = { ...next[i], href: e.target.value };
                  setNested("links", next);
                }}
                className="flex-1 text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
                style={baseStyle}
                placeholder="URL"
              />
              <select
                value={link.icon}
                onChange={(e) => {
                  const next = [...links];
                  next[i] = { ...next[i], icon: e.target.value };
                  setNested("links", next);
                }}
                className="w-16 text-xs px-2 py-1.5 rounded-lg outline-none font-mono"
                style={baseStyle}
              >
                <option value="gh">gh</option>
                <option value="mail">mail</option>
                <option value="xhs">xhs</option>
                <option value="wx">wx</option>
              </select>
              <button
                onClick={() => {
                  const next = [...links];
                  next.splice(i, 1);
                  setNested("links", next);
                }}
                className="px-2 py-1 rounded text-[10px] text-[#52525b] hover:text-red-400"
              >
                ×
              </button>
            </div>
          ))}
          <button
            onClick={() => setNested("links", [...links, { label: "", href: "#", icon: "gh" }])}
            className="text-[10px] px-3 py-1 rounded font-mono"
            style={{ color: "var(--neon-cyan)", background: "rgba(0,240,255,0.06)", border: "1px solid rgba(0,240,255,0.15)" }}
          >
            + 添加 Link
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-lg p-6 space-y-6" style={{
      background: "rgba(17,17,25,0.85)",
      border: "1px solid #1e1e2a",
    }}>
      <h2 className="text-sm font-bold font-mono" style={{ color: "var(--neon-cyan)" }}>{"// 编辑网站内容"}</h2>

      {/* ═══ Hero Section ─────────────────── */}
      <div className="p-4 rounded-lg" style={{ background: "rgba(0,0,0,0.15)", border: "1px solid #1e1e2a" }}>
        <h3 className="text-xs font-bold font-mono mb-4" style={{ color: "#a1a1aa" }}>🎯 Hero 区域</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="block text-[9px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Name</label>
            <input
              value={String(getNested("hero.name", "Jamie"))}
              onChange={(e) => setNested("hero.name", e.target.value)}
              className="w-full text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
              style={baseStyle}
            />
          </div>
          <div>
            <label className="block text-[9px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Title</label>
            <input
              value={String(getNested("hero.fullTitle", ""))}
              onChange={(e) => setNested("hero.fullTitle", e.target.value)}
              className="w-full text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
              style={baseStyle}
            />
          </div>
          <div>
            <label className="block text-[9px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Location</label>
            <input
              value={String(getNested("hero.location", ""))}
              onChange={(e) => setNested("hero.location", e.target.value)}
              className="w-full text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
              style={baseStyle}
            />
          </div>
        </div>

        {/* Taglines */}
        {tagListField("Taglines（打字机效果）", "hero.taglines", getArray("hero.taglines"), true)}

        {/* About (terminal) */}
        <div className="mt-3">
          {tagListField("About（终端窗口文案）", "hero.about", getArray("hero.about"), true)}
        </div>

        {/* Badges */}
        <div className="mt-3">
          {tagListField("Badges", "hero.badges", getArray("hero.badges"))}
        </div>

        {/* Stats */}
        <div className="mt-3">
          {statsEditor()}
        </div>
      </div>

      {/* ═══ Links ────────────────────────── */}
      <div className="p-4 rounded-lg" style={{ background: "rgba(0,0,0,0.15)", border: "1px solid #1e1e2a" }}>
        <h3 className="text-xs font-bold font-mono mb-2" style={{ color: "#a1a1aa" }}>🔗 社交链接</h3>
        {linksEditor()}
      </div>

      {/* ═══ About Section ────────────────── */}
      <div className="p-4 rounded-lg" style={{ background: "rgba(0,0,0,0.15)", border: "1px solid #1e1e2a" }}>
        <h3 className="text-xs font-bold font-mono mb-2" style={{ color: "#a1a1aa" }}>📝 About 段落</h3>
        {tagListField("About（3 段文案）", "about", getArray("about"), true)}
      </div>

      {/* ═══ Skills ───────────────────────── */}
      <div className="p-4 rounded-lg" style={{ background: "rgba(0,0,0,0.15)", border: "1px solid #1e1e2a" }}>
        <h3 className="text-xs font-bold font-mono mb-2" style={{ color: "#a1a1aa" }}>🛠 Skills 标签</h3>
        {tagListField("Skills", "skills", getArray("skills"))}
      </div>

      {/* ═══ Footer ───────────────────────── */}
      <div className="p-4 rounded-lg" style={{ background: "rgba(0,0,0,0.15)", border: "1px solid #1e1e2a" }}>
        <h3 className="text-xs font-bold font-mono mb-2" style={{ color: "#a1a1aa" }}>📌 Footer</h3>
        <textarea
          value={String(getNested("footer", ""))}
          onChange={(e) => setNested("footer", e.target.value)}
          rows={2}
          className="w-full text-xs px-3 py-2 rounded-lg outline-none font-mono resize-none"
          style={baseStyle}
          placeholder="// 深圳南山 · ..."
        />
      </div>

      {/* ═══ Save ─────────────────────────── */}
      <div className="pt-3 flex justify-end">
        <button
          onClick={() => onSave(sanitizeForSave(edit))}
          disabled={saving}
          className="cyber-btn !py-2.5 !px-6 disabled:opacity-40"
        >
          {saving ? "保存中..." : "💾 保存 Site Content"}
        </button>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════
 *  Edit Modal (sub-component)
 * ════════════════════════════════════════════════ */
function EditModal({
  project, isNew, saving, onChange,
  tagInput, onTagInputChange, onAddTag, onRemoveTag,
  onSave, onClose,
}: {
  project: Project;
  isNew: boolean;
  saving: boolean;
  onChange: (p: Project) => void;
  tagInput: string;
  onTagInputChange: (v: string) => void;
  onAddTag: (field: "domain" | "tech_stack" | "highlights") => void;
  onRemoveTag: (field: "domain" | "tech_stack" | "highlights", idx: number) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const [activeField, setActiveField] = useState<"domain" | "tech_stack" | "highlights">("domain");

  const baseStyle = {
    background: "rgba(17,17,25,0.98)",
    color: "#e4e4e7",
    border: "1px solid #1e1e2a",
    caretColor: "var(--neon-cyan)",
  };

  const update = (key: keyof Project, val: string) => {
    onChange({ ...project, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}>
      <div
        className="w-full max-w-lg rounded-xl overflow-hidden max-h-[90vh] flex flex-col"
        style={{
          background: "#0d0d14",
          border: "1px solid #1e1e2a",
          boxShadow: "0 24px 80px rgba(0,0,0,0.5), 0 0 60px rgba(0,240,255,0.03)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid #1e1e2a" }}>
          <h2 className="text-sm font-bold font-mono" style={{ color: "var(--neon-cyan)" }}>
            {isNew ? "+ 新增项目" : `✏️ 编辑 [${project.id}]`}
          </h2>
          <button onClick={onClose} className="text-[#52525b] hover:text-white transition-colors text-lg leading-none">✕</button>
        </div>

        {/* Body — scrollable */}
        <div className="overflow-y-auto p-5 space-y-4 flex-1">

          {/* Basic fields row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">ID *</label>
              <input value={project.id} onChange={(e) => update("id", e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono" style={baseStyle} disabled={!isNew} />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">名称 *</label>
              <input value={project.name} onChange={(e) => update("name", e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono" style={baseStyle} placeholder="项目名称" />
            </div>
          </div>

          {/* Role & Org */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Role</label>
              <input value={project.role || ""} onChange={(e) => update("role", e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono" style={baseStyle} placeholder="你的角色" />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Org / 组织</label>
              <input value={project.org || ""} onChange={(e) => update("org", e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono" style={baseStyle} placeholder="公司 / 团队" />
            </div>
          </div>

          {/* Period & Type */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Period</label>
              <input value={project.period || ""} onChange={(e) => update("period", e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono" style={baseStyle} placeholder="2025.H2 - 至今" />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Type</label>
              <select value={project.type} onChange={(e) => update("type", e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono" style={baseStyle}>
                {Object.keys(TYPE_STYLES).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Scope & Status (for website display) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">网站分区 (scope)</label>
              <select value={project.scope || "personal"}
                onChange={(e) => onChange({ ...project, scope: (e.target.value as "work" | "personal") })}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono" style={baseStyle}>
                <option value="work">work（公司项目）</option>
                <option value="personal">personal（个人项目）</option>
              </select>
              <p className="text-[9px] text-[#333344] mt-1">决定在网站哪个区域展示</p>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Status</label>
              <select value={project.status || "WIP"}
                onChange={(e) => onChange({ ...project, status: e.target.value as Project["status"] })}
                className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono" style={baseStyle}>
                <option value="Live">Live ✅</option>
                <option value="WIP">WIP 🔨</option>
                <option value="Beta">Beta 🧪</option>
                <option value="Done">Done ✓</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: "rgba(0,0,0,0.2)", border: "1px solid #1e1e2a" }}>
            <div>
              <p className="text-xs font-mono text-[#e4e4e7]">首页展示</p>
              <p className="text-[10px] font-mono text-[#52525b] mt-0.5">关闭后保留数据，但不在 Projects 区域显示</p>
            </div>
            <VisibilityToggle
              shown={project.visible !== false}
              onToggle={() =>
                onChange({
                  ...project,
                  visible: project.visible === false ? undefined : false,
                })
              }
            />
          </div>

          {/* Description textarea */}
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b] mb-1">Description（简短描述，用于网站卡片）</label>
            <textarea value={project.desc || ""} onChange={(e) => update("desc", e.target.value)} rows={3}
              className="w-full text-sm px-3 py-2 rounded-lg outline-none font-mono resize-none" style={baseStyle}
              placeholder="一句话描述这个项目..." />
          </div>

          {/* Tags editor (tabbed: domain / tech_stack / highlights) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#52525b]">Tags</label>
              <div className="flex gap-1">
                {(["domain", "tech_stack", "highlights"] as const).map((f) => (
                  <button key={f}
                    onClick={() => setActiveField(f)}
                    className="px-2 py-0.5 rounded text-[9px] font-mono transition-all"
                    style={{
                      background: activeField === f ? "rgba(0,240,255,0.1)" : "transparent",
                      color: activeField === f ? "var(--neon-cyan)" : "#52525b",
                      border: `1px solid ${activeField === f ? "rgba(0,240,255,0.2)" : "transparent"}`,
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Current tags for selected field */}
            <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px] p-2 rounded-lg" style={{ background: "rgba(0,0,0,0.2)" }}>
              {(project[activeField] as string[] || []).map((t, i) => (
                <span key={i}
                  className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded font-mono"
                  style={{ background: "rgba(0,240,255,0.08)", color: "#a1a1aa" }}
                >
                  {t}
                  <button onClick={() => onRemoveTag(activeField, i)}
                    className="ml-0.5 text-[#52525b] hover:text-red-400 transition-colors text-[10px] leading-none">×</button>
                </span>
              ))}
            </div>

            {/* Add tag input */}
            <div className="flex gap-2">
              <input
                value={tagInput}
                onChange={(e) => onTagInputChange(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAddTag(activeField); } }}
                className="flex-1 text-xs px-3 py-1.5 rounded-lg outline-none font-mono"
                style={baseStyle}
                placeholder={`输入 ${activeField} 标签，回车添加`}
              />
              <button
                onClick={() => onAddTag(activeField)}
                className="px-3 py-1.5 rounded-lg text-xs font-mono transition-colors"
                style={{ color: "var(--neon-cyan)", background: "rgba(0,240,255,0.06)", border: "1px solid rgba(0,240,255,0.15)" }}
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 py-4" style={{ borderTop: "1px solid #1e1e2a" }}>
          <button onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-mono transition-colors"
            style={{ color: "#52525b" }}
          >
            取消
          </button>
          <button type="button" onClick={onSave} disabled={saving}
            className="cyber-btn !py-2 !px-5 !text-xs disabled:opacity-40"
          >
            {saving ? "保存中..." : "💾 保存"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══ Visibility toggle ═════════════════════ */
function VisibilityToggle({
  shown,
  disabled,
  onToggle,
}: {
  shown: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className="flex items-center gap-2 disabled:opacity-40"
      title={shown ? "点击隐藏" : "点击展示"}
    >
      <span
        className="relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-200"
        style={{
          background: shown ? "rgba(0,255,65,0.35)" : "rgba(82,82,91,0.5)",
          boxShadow: shown ? "0 0 10px rgba(0,255,65,0.2)" : "none",
        }}
      >
        <span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform duration-200"
          style={{
            transform: shown ? "translateX(18px)" : "translateX(2px)",
          }}
        />
      </span>
      <span className="text-[10px] font-mono" style={{ color: shown ? "#00ff41" : "#52525b" }}>
        {shown ? "展示" : "隐藏"}
      </span>
    </button>
  );
}

/* ════════════════════════════════════════════════
 *  Journey Edit Modal
 * ════════════════════════════════════════════════ */
function JourneyEditModal({
  item,
  isNew,
  saving,
  tagInput,
  onChange,
  onTagInputChange,
  onAddTag,
  onRemoveTag,
  onSave,
  onClose,
}: {
  item: JourneyItem;
  isNew: boolean;
  saving: boolean;
  tagInput: string;
  onChange: (item: JourneyItem) => void;
  onTagInputChange: (v: string) => void;
  onAddTag: () => void;
  onRemoveTag: (idx: number) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    dialogRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="journey-modal-title"
        tabIndex={-1}
      >
        <div className="admin-modal__header">
          <h2 id="journey-modal-title" className="admin-modal__title">
            {isNew ? "新增 Journey 条目" : `编辑 [${item.id}]`}
          </h2>
          <button type="button" onClick={onClose} className="admin-modal__close" aria-label="关闭">
            ×
          </button>
        </div>

        <div className="admin-modal__body">
          <div className="grid grid-cols-2 gap-3">
            <div className="admin-field">
              <label htmlFor="journey-id">ID *</label>
              <input
                id="journey-id"
                value={item.id}
                onChange={(e) => onChange({ ...item, id: e.target.value })}
                className="admin-input"
                disabled={!isNew}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="journey-period">Period</label>
              <input
                id="journey-period"
                value={item.period}
                onChange={(e) => onChange({ ...item, period: e.target.value })}
                className="admin-input"
                placeholder="2024.03 — Present"
              />
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="journey-title">Title *</label>
            <input
              id="journey-title"
              value={item.title}
              onChange={(e) => onChange({ ...item, title: e.target.value })}
              className="admin-input"
              placeholder="公司 / 学校"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="journey-subtitle">Subtitle</label>
            <input
              id="journey-subtitle"
              value={item.subtitle}
              onChange={(e) => onChange({ ...item, subtitle: e.target.value })}
              className="admin-input"
              placeholder="角色 / 专业描述"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={!!item.isCurrent}
              onChange={(e) => onChange({ ...item, isCurrent: e.target.checked })}
              className="rounded"
            />
            标记为当前阶段（首页显示 current 徽章）
          </label>

          <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: "rgba(0,0,0,0.2)", border: "1px solid var(--border-color)" }}>
            <div>
              <p className="text-sm text-[var(--text-primary)]">首页展示</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">关闭后保留数据，但不在 Journey 时间线显示</p>
            </div>
            <VisibilityToggle
              shown={item.visible !== false}
              onToggle={() =>
                onChange({
                  ...item,
                  visible: item.visible === false ? undefined : false,
                })
              }
            />
          </div>

          <div className="admin-field">
            <label htmlFor="journey-tag-input">Tags</label>
            <div className="flex flex-wrap gap-1.5 mb-2 min-h-[2rem] p-2 rounded-lg" style={{ background: "rgba(0,0,0,0.2)" }}>
              {(item.tags ?? []).map((t, i) => (
                <span key={i} className="inline-flex items-center gap-1 cyber-tag">
                  {t}
                  <button type="button" onClick={() => onRemoveTag(i)} className="text-[var(--text-muted)] hover:text-red-400 text-xs" aria-label={`移除 ${t}`}>
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                id="journey-tag-input"
                value={tagInput}
                onChange={(e) => onTagInputChange(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAddTag(); } }}
                className="admin-input flex-1"
                placeholder="输入标签，回车添加"
              />
              <button
                type="button"
                onClick={onAddTag}
                className="admin-btn-ghost shrink-0"
              >
                添加
              </button>
            </div>
          </div>
        </div>

        <div className="admin-modal__footer">
          <button type="button" onClick={onClose} className="admin-btn-ghost">
            取消
          </button>
          <button type="button" onClick={onSave} disabled={saving} className="cyber-btn !py-2 !px-5 !text-xs disabled:opacity-40">
            {saving ? "保存中…" : "保存更改"}
          </button>
        </div>
      </div>
    </div>
  );
}
