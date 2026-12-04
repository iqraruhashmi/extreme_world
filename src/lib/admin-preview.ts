/**
 * Admin Dashboard UI preview (mock data, browser-only state).
 * Always available unless explicitly disabled via ADMIN_PREVIEW_MODE="false".
 * The preview never reads or writes the database and grants no access to /api/admin endpoints.
 */
export function isAdminPreviewEnabled() {
  return process.env.ADMIN_PREVIEW_MODE !== "false";
}
