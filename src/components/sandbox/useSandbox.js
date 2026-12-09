import { useCallback, useEffect, useReducer, useRef } from "react";
import {
  SandboxApiError,
  createSession,
  getDocs,
  getPreview,
  getStatus,
  resetSession,
  streamTurn,
} from "../../utils/sandboxApi.js";
import { analyticsIds, startProductAnalytics, track } from "../../utils/analytics.js";
import { initialState, sandboxReducer } from "./sandboxState.js";

const TURNSTILE_TIMEOUT_MS = 15_000;
const HIGHLIGHT_MS = 6_000;
const CLOSING_EVENTS = {
  daily_limit: ["limit_reached", { type: "diario" }],
  exhausted: ["limit_reached", { type: "mensajes" }],
  expired: ["limit_reached", { type: "sesion_vencida" }],
  unavailable: ["sandbox_unavailable", {}],
};

function useTurnstileToken() {
  const widgetRef = useRef(null);
  const tokenRef = useRef(null);
  const waitersRef = useRef([]);
  const failedRef = useRef(false);

  const renewSoon = () => setTimeout(() => widgetRef.current?.reset(), 0);

  const onSuccess = useCallback((token) => {
    failedRef.current = false;
    const waiter = waitersRef.current.shift();
    if (waiter) {
      waiter.resolve(token);
      renewSoon();
      return;
    }
    tokenRef.current = token;
  }, []);

  const onExpire = useCallback(() => {
    tokenRef.current = null;
    widgetRef.current?.reset();
  }, []);

  const onError = useCallback(() => {
    tokenRef.current = null;
    failedRef.current = true;
    waitersRef.current.splice(0).forEach((waiter) => waiter.reject(new SandboxApiError("turnstile_failed", 0)));
  }, []);

  const nextToken = useCallback(() => {
    if (tokenRef.current) {
      const token = tokenRef.current;
      tokenRef.current = null;
      renewSoon();
      return Promise.resolve(token);
    }
    if (failedRef.current) {
      failedRef.current = false;
      widgetRef.current?.reset();
    }
    return new Promise((resolve, reject) => {
      const waiter = {
        resolve: (token) => {
          clearTimeout(timer);
          resolve(token);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      };
      const timer = setTimeout(() => {
        waitersRef.current = waitersRef.current.filter((candidate) => candidate !== waiter);
        reject(new SandboxApiError("turnstile_timeout", 0));
      }, TURNSTILE_TIMEOUT_MS);
      waitersRef.current.push(waiter);
    });
  }, []);

  return { widgetRef, onSuccess, onExpire, onError, nextToken };
}

export function useSandbox() {
  const [state, dispatch] = useReducer(sandboxReducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const abortRef = useRef(null);
  const trackedScenariosRef = useRef([]);
  const trackedClosingRef = useRef(null);
  const turnstile = useTurnstileToken();
  const closing = state.blocker ?? (state.session?.messagesLeft === 0 ? "exhausted" : null);

  useEffect(() => {
    startProductAnalytics();
    track("sandbox_opened");
    getStatus()
      .then(({ available }) => dispatch({ type: "status_loaded", available }))
      .catch(() => {});
    getPreview().then((data) => dispatch({ type: "preview_loaded", ...data })).catch(() => {});
    getDocs().then(({ documents }) => dispatch({ type: "docs_loaded", documents })).catch(() => {});
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    const newlyCompleted = state.completedScenarios.filter((scenario) => !trackedScenariosRef.current.includes(scenario));
    newlyCompleted.forEach((scenario) => {
      trackedScenariosRef.current = [...trackedScenariosRef.current, scenario];
      track("scenario_completed", { scenario, completed_count: trackedScenariosRef.current.length });
    });
  }, [state.completedScenarios]);

  useEffect(() => {
    if (closing === trackedClosingRef.current) return;
    trackedClosingRef.current = closing;
    if (closing && CLOSING_EVENTS[closing]) track(...CLOSING_EVENTS[closing]);
  }, [closing]);

  useEffect(() => {
    if (!state.changedOrderId) return undefined;
    const timer = setTimeout(() => dispatch({ type: "clear_highlight" }), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [state.changedOrderId, state.store]);

  useEffect(() => {
    if (!state.session) return undefined;
    const remaining = state.session.expiresAt - Date.now();
    const timer = setTimeout(() => dispatch({ type: "blocked", blocker: "expired" }), Math.max(0, remaining));
    return () => clearTimeout(timer);
  }, [state.session]);

  const handleError = useCallback((error) => {
    const code = error?.code ?? "network";
    if (code === "daily_limit") {
      dispatch({ type: "blocked", blocker: "daily_limit" });
    } else if (code === "unavailable") {
      dispatch({ type: "blocked", blocker: "unavailable" });
    } else if (code === "session_expired") {
      dispatch({ type: "blocked", blocker: "expired" });
    } else if (code === "messages_exhausted") {
      dispatch({ type: "messages_exhausted" });
    } else {
      dispatch({ type: "notice", notice: code });
    }
  }, []);

  const ensureSession = useCallback(
    async ({ force = false } = {}) => {
      const current = stateRef.current.session;
      if (!force && current && current.expiresAt > Date.now()) return current;
      const token = await turnstile.nextToken();
      const created = await createSession({ turnstileToken: token, ...analyticsIds() });
      dispatch({ type: "session_created", ...created });
      track("session_started", { sessions_left_today: created.sessionsLeftToday });
      return { id: created.sessionId, expiresAt: created.expiresAt, messagesLeft: created.messagesLeft };
    },
    [turnstile],
  );

  const runStream = useCallback(async (path, sessionId, body) => {
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await streamTurn(path, {
        sessionId,
        body,
        signal: controller.signal,
        onEvent: (event) => dispatch({ type: "event", event }),
      });
    } finally {
      dispatch({ type: "turn_finished" });
    }
  }, []);

  const sendMessage = useCallback(
    async (rawText, scenario = null) => {
      const text = rawText.trim();
      const current = stateRef.current;
      if (!text || current.busy || current.blocker) return;
      dispatch({ type: "turn_requested", text, scenario });
      track("message_sent", { source: scenario ? "escenario" : "libre", scenario: scenario ?? "libre", length: text.length });
      try {
        const session = await ensureSession();
        await runStream("/chat", session.id, { message: text, ...(scenario ? { scenario } : {}) });
      } catch (error) {
        dispatch({ type: "turn_finished" });
        handleError(error);
      }
    },
    [ensureSession, runStream, handleError],
  );

  const decideApproval = useCallback(
    async (decision) => {
      const { session, pendingApproval, busy } = stateRef.current;
      if (!session || !pendingApproval || busy) return;
      dispatch({ type: "approval_requested" });
      track("approval_given", { decision });
      try {
        await runStream("/approve", session.id, { refundId: pendingApproval.refundId, decision });
      } catch (error) {
        handleError(error);
      }
    },
    [runStream, handleError],
  );

  const reset = useCallback(async () => {
    const { session, busy } = stateRef.current;
    if (busy) return;
    if (!session) {
      dispatch({ type: "session_cleared" });
      return;
    }
    try {
      const data = await resetSession(session.id);
      dispatch({ type: "session_reset", store: data.store });
      track("sandbox_reset");
    } catch (error) {
      handleError(error);
    }
  }, [handleError]);

  const startNewSession = useCallback(async () => {
    dispatch({ type: "session_cleared" });
    try {
      await ensureSession({ force: true });
    } catch (error) {
      handleError(error);
    }
  }, [ensureSession, handleError]);

  return { state, turnstile, sendMessage, decideApproval, reset, startNewSession };
}
