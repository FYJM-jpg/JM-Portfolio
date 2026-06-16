import { NextResponse } from "next/server";
import { readFile, writeFile } from "fs/promises";
import path from "path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ── Admin gate: disabled by default in production ── */
const ADMIN_ENABLED = process.env.ADMIN_ENABLED === "true";

function adminDisabledResponse() {
  return NextResponse.json(
    { ok: false, error: "Admin API is disabled in this environment" },
    { status: 403 }
  );
}

const DATA_PATH = path.join(process.cwd(), "data", "projects.json");
const AGENT_URL = process.env.AGENT_SERVICE_URL || "http://127.0.0.1:8000";

async function reloadAgentCache() {
  try {
    await fetch(`${AGENT_URL}/admin/reload`, { method: "POST" });
  } catch {
    // Agent service optional in dev
  }
}

/* Fields managed only in JSON / resume tools — preserve on admin edits */
const PRESERVED_FIELDS = [
  "star",
  "achievements",
  "skills_demonstrated",
  "jd_tags",
  "portfolio_url",
] as const;

/* ── Helper: read JSON ──────────────────────── */
async function readData() {
  const raw = await readFile(DATA_PATH, "utf-8");
  return JSON.parse(raw);
}

/* ── Helper: write JSON ─────────────────────── */
async function writeData(data: unknown) {
  await writeFile(DATA_PATH, JSON.stringify(data, null, 2), "utf-8");
}

/* ── GET: fetch all projects + profile ─────── */
export async function GET() {
  if (!ADMIN_ENABLED) return adminDisabledResponse();
  try {
    const data = await readData();
    return NextResponse.json({ ok: true, data });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to read data" }, { status: 500 });
  }
}

/* ── POST: upsert a project OR update profile/site ── */
export async function POST(req: Request) {
  if (!ADMIN_ENABLED) return adminDisabledResponse();
  try {
    const body = await req.json();
    const { project, profile, site, journey } = body;

    const data = await readData();
    data.updated = new Date().toISOString().split("T")[0];

    if (journey !== undefined) {
      if (!Array.isArray(journey)) {
        return NextResponse.json({ ok: false, error: "journey must be an array" }, { status: 400 });
      }
      const cleaned = journey.map((item: Record<string, unknown>) => ({
        id: String(item.id ?? "").trim(),
        title: String(item.title ?? "").trim(),
        subtitle: String(item.subtitle ?? "").trim(),
        period: String(item.period ?? "").trim(),
        tags: Array.isArray(item.tags)
          ? (item.tags as string[]).map((t) => t.trim()).filter(Boolean)
          : undefined,
        ...(item.isCurrent ? { isCurrent: true } : {}),
        ...(item.visible === false ? { visible: false } : {}),
      }));
      if (cleaned.some((item) => !item.id || !item.title)) {
        return NextResponse.json(
          { ok: false, error: "Each journey item needs id and title" },
          { status: 400 }
        );
      }
      data.journey = cleaned;
      await writeData(data);
      await reloadAgentCache();
      return NextResponse.json({ ok: true, action: "journey-updated", journey: data.journey });
    }

    if (site) {
      data.site = { ...data.site, ...site };
      await writeData(data);
      await reloadAgentCache();
      return NextResponse.json({ ok: true, action: "site-updated" });
    }

    if (profile) {
      // Update profile
      data.profile = { ...data.profile, ...profile };
      await writeData(data);
      await reloadAgentCache();
      return NextResponse.json({ ok: true, action: "profile-updated", profile: data.profile });
    }

    if (!project?.id?.trim()) {
      return NextResponse.json({ ok: false, error: "Missing project id" }, { status: 400 });
    }
    if (!project?.name?.trim()) {
      return NextResponse.json({ ok: false, error: "Missing project name" }, { status: 400 });
    }

    // Upsert project — merge editable fields, keep resume metadata unless explicitly sent
    const idx = data.projects.findIndex((p: { id: string }) => p.id === project.id);
    const existing = idx >= 0 ? data.projects[idx] : {};

    const merged = { ...existing, ...project, id: project.id.trim(), name: project.name.trim() };
    for (const key of PRESERVED_FIELDS) {
      if (project[key] === undefined && existing[key] !== undefined) {
        merged[key] = existing[key];
      }
    }
    if (Object.prototype.hasOwnProperty.call(project, "visible")) {
      if (project.visible === false) {
        merged.visible = false;
      } else {
        delete merged.visible;
      }
    }

    if (idx >= 0) {
      data.projects[idx] = merged;
    } else {
      data.projects.push(merged);
    }

    await writeData(data);
    await reloadAgentCache();
    return NextResponse.json({ ok: true, action: idx >= 0 ? "updated" : "created", project: merged });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

/* ── DELETE: remove a project ────────────────── */
export async function DELETE(req: Request) {
  if (!ADMIN_ENABLED) return adminDisabledResponse();
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 });
    }

    const data = await readData();
    data.projects = data.projects.filter((p: { id: string }) => p.id !== id);
    data.updated = new Date().toISOString().split("T")[0];

    await writeData(data);
    await reloadAgentCache();
    return NextResponse.json({ ok: true, action: "deleted", id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
