/** Base URL of the existing career-roadmap site, or "" when not configured. */
export const ROADMAP_URL: string = (import.meta.env.VITE_ROADMAP_URL ?? "").trim();

/** Links into the existing roadmap site's hash routes. */
export const roadmapLink = (hash: string) => (ROADMAP_URL ? `${ROADMAP_URL}#${hash}` : "");

/** Google Apps Script web-app URL (ends in /exec). When set, Google Sheets is the shared database. */
export const SHEETS_API_URL: string = (import.meta.env.VITE_SHEETS_API_URL ?? "").trim();
