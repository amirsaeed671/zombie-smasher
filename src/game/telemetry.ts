/* Anonymous error reporting. Does nothing until VITE_SENTRY_DSN is set.
   Reports carry no user id, room code or breadcrumbs. */
import * as Sentry from "@sentry/browser";

const ROOM_ID = /zmbsmash-room-[a-z0-9]+/gi;
const scrub = (text?: string) => text?.replace(ROOM_ID, "[room]");
const stripQuery = (url?: string) => url?.split("?")[0];

export function initTelemetry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    dataCollection: { userInfo: false, cookies: false, httpHeaders: { allow: ["User-Agent"] }, httpBodies: [], urlQueryParams: false },
    integrations: (defaults) => defaults.filter((i) => i.name !== "BrowserSession"),
    maxBreadcrumbs: 0,
    beforeSend(event) {
      delete event.user;
      delete event.server_name;
      event.message = scrub(event.message);
      event.exception?.values?.forEach((e) => {
        e.value = scrub(e.value);
        e.stacktrace?.frames?.forEach((f) => {
          f.filename = stripQuery(f.filename);
        });
      });
      return event;
    },
  });
}

export type NetIssue = "peer-error" | "connection-error" | "connect-timeout" | "match-dropped";

/** Record a multiplayer failure. `detail` holds non-identifying values only. */
export function reportNetIssue(issue: NetIssue, detail: { role: "host" | "guest"; type?: string; ice?: string }) {
  Sentry.captureMessage(`net: ${issue}`, {
    level: "warning",
    tags: { issue, role: detail.role, type: detail.type ?? "none", ice: detail.ice ?? "none", online: String(navigator.onLine) },
    fingerprint: ["net", issue, detail.type ?? "none"],
  });
}
