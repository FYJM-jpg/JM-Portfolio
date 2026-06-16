/** Client-safe mirror of server ADMIN_ENABLED — set in .env.local only, never in production. */
export const isAdminEnabled = process.env.NEXT_PUBLIC_ADMIN_ENABLED === "true";
