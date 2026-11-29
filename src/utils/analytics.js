import posthog from "posthog-js";

const POSTHOG_KEY = process.env.REACT_APP_POSTHOG_KEY;
const POSTHOG_HOST = process.env.REACT_APP_POSTHOG_HOST || "https://us.i.posthog.com";

let started = false;

export function startProductAnalytics() {
  if (started || !POSTHOG_KEY || typeof window === "undefined" || navigator.webdriver) return;
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    person_profiles: "identified_only",
    autocapture: false,
    capture_pageview: true,
    session_recording: { maskAllInputs: true },
  });
  started = true;
}

export function analyticsIds() {
  if (!started) return {};
  return { distinctId: posthog.get_distinct_id(), posthogSessionId: posthog.get_session_id() };
}

export function track(event, properties = {}, { ga = false } = {}) {
  if (started) posthog.capture(event, properties);
  if (ga) window.gtag?.("event", event, properties);
}

export function trackSandboxLead(channel, trigger) {
  track("cta_clicked", { channel, trigger }, { ga: true });
  window.gtag?.("event", "generate_lead", { method: "sandbox", channel });
}
