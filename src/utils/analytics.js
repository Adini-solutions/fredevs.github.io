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
    capture_pageview: "history_change",
    session_recording: { maskAllInputs: true },
  });
  posthog.register({ environment: process.env.NODE_ENV });
  started = true;
}

export function analyticsIds() {
  if (!started) return {};
  return { distinctId: posthog.get_distinct_id(), posthogSessionId: posthog.get_session_id() };
}

export function track(event, properties = {}) {
  if (started) posthog.capture(event, properties);
}

export function trackSandboxLead(channel, trigger) {
  track("cta_clicked", { channel, trigger });
  window.gtag?.("event", "generate_lead", { method: "sandbox", channel });
}
