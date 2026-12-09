import { fetchEventSource } from "@microsoft/fetch-event-source";

export const SANDBOX_API_URL = process.env.REACT_APP_SANDBOX_API_URL || "/api/sandbox";

export class SandboxApiError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

async function request(path, { method = "GET", sessionId, body } = {}) {
  let response;
  try {
    response = await fetch(`${SANDBOX_API_URL}${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(sessionId ? { Authorization: `Bearer ${sessionId}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new SandboxApiError("network", 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new SandboxApiError(data?.error ?? "network", response.status);
  return data;
}

export const getStatus = () => request("/status");
export const getDocs = () => request("/docs");
export const getPreview = () => request("/preview");
export const createSession = (payload) => request("/session", { method: "POST", body: payload });
export const resetSession = (sessionId) => request("/reset", { method: "POST", sessionId });

export function streamTurn(path, { sessionId, body, onEvent, signal }) {
  return fetchEventSource(`${SANDBOX_API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionId}` },
    body: JSON.stringify(body),
    signal,
    openWhenHidden: true,
    async onopen(response) {
      if (response.ok && response.headers.get("content-type")?.includes("text/event-stream")) return;
      const data = await response.json().catch(() => null);
      throw new SandboxApiError(data?.error ?? "network", response.status);
    },
    onmessage(message) {
      if (message.data) onEvent(JSON.parse(message.data));
    },
    onclose() {},
    onerror(error) {
      throw error instanceof SandboxApiError ? error : new SandboxApiError("network", 0);
    },
  });
}
