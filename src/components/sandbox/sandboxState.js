export const SCENARIOS = ["reembolso", "politica", "aprobacion", "estado"];

const emptyTurn = {
  status: "idle",
  trigger: null,
  traceId: null,
  scenario: null,
  skill: null,
  triggered: [],
  steps: [],
  ragHits: null,
  guardrail: null,
  spans: [],
  totals: null,
};

export const initialState = {
  availability: "unknown",
  blocker: null,
  session: null,
  sessionsLeftToday: null,
  messagesPerSession: 10,
  approvalThreshold: 100000,
  previewStore: null,
  store: null,
  docs: [],
  messages: [],
  turn: emptyTurn,
  pendingApproval: null,
  changedOrderId: null,
  completedScenarios: [],
  busy: false,
  notice: null,
};

let sequence = 0;
const nextId = () => `local-${++sequence}`;

const addUnique = (list, value) => (list.includes(value) ? list : [...list, value]);

const settleStreaming = (messages) =>
  messages.some((message) => message.streaming) ? messages.map((message) => (message.streaming ? { ...message, streaming: false } : message)) : messages;

function appendDelta(messages, messageId, delta) {
  const existing = messages.find((message) => message.id === messageId);
  if (!existing) return [...settleStreaming(messages), { id: messageId, role: "agent", text: delta, citations: [], streaming: true }];
  return messages.map((message) => (message.id === messageId ? { ...message, text: message.text + delta } : message));
}

function finalizeMessage(messages, event) {
  const final = { role: "agent", text: event.text, citations: event.citations, streaming: false };
  if (event.messageId && messages.some((message) => message.id === event.messageId)) {
    return messages.map((message) => (message.id === event.messageId ? { ...message, ...final } : message));
  }
  if (!event.text) return settleStreaming(messages);
  return [...settleStreaming(messages), { id: event.messageId ?? nextId(), ...final }];
}

function updateStep(steps, id, patch) {
  return steps.map((step) => (step.id === id ? { ...step, ...patch } : step));
}

function completedScenariosAfter(state, turn) {
  if (turn.status !== "completed") return state.completedScenarios;
  if (turn.trigger === "approval") return addUnique(state.completedScenarios, "aprobacion");
  if (turn.scenario && turn.scenario !== "aprobacion") return addUnique(state.completedScenarios, turn.scenario);
  return state.completedScenarios;
}

function applyEvent(state, event) {
  const { turn } = state;
  switch (event.type) {
    case "turn_started":
      return {
        ...state,
        turn: event.trigger === "approval"
          ? { ...turn, status: "running", trigger: "approval", traceId: event.traceId, spans: [], totals: null }
          : { ...turn, status: "running", trigger: "message", traceId: event.traceId },
      };
    case "skill_loaded":
      return { ...state, turn: { ...turn, skill: { name: event.skill, title: event.title, steps: event.steps } } };
    case "tool_call":
      return {
        ...state,
        messages: settleStreaming(state.messages),
        turn: { ...turn, steps: [...turn.steps, { id: event.callId, toolName: event.name, input: event.input, status: "running" }] },
      };
    case "message_delta":
      return { ...state, messages: appendDelta(state.messages, event.messageId, event.delta) };
    case "tool_result":
      return {
        ...state,
        turn: {
          ...turn,
          triggered: event.isError ? turn.triggered : addUnique(turn.triggered, event.name),
          steps: updateStep(turn.steps, event.callId, {
            status: "done",
            summary: event.summary,
            output: event.output,
            isError: event.isError,
            durationMs: event.durationMs,
          }),
        },
      };
    case "rag_hits": {
      const ragStep = [...turn.steps].reverse().find((step) => step.toolName === "buscar_en_politicas");
      return {
        ...state,
        turn: {
          ...turn,
          ragHits: { query: event.query, hits: event.hits },
          steps: ragStep ? updateStep(turn.steps, ragStep.id, { hits: event.hits }) : turn.steps,
        },
      };
    }
    case "approval_required":
      return {
        ...state,
        pendingApproval: event,
        turn: { ...turn, triggered: addUnique(turn.triggered, "aprobacion") },
      };
    case "approval_resolved":
      return {
        ...state,
        pendingApproval: null,
        turn: {
          ...turn,
          steps: [...turn.steps, { id: nextId(), toolName: "aprobacion_supervisor", status: "done", approved: event.approved, refundId: event.refundId }],
        },
      };
    case "guardrail":
      return { ...state, turn: { ...turn, guardrail: event.reason } };
    case "store_updated":
      return { ...state, store: event.store, changedOrderId: event.changedOrderId };
    case "trace_span":
      return { ...state, turn: { ...turn, spans: [...turn.spans, event.span] } };
    case "message":
      return {
        ...state,
        messages: finalizeMessage(state.messages, event),
        turn: { ...turn, triggered: addUnique(turn.triggered, "respuesta") },
      };
    case "error":
      return {
        ...state,
        messages: [...settleStreaming(state.messages), { id: nextId(), role: "agent", text: event.message, isError: true }],
        turn: { ...turn, status: "failed" },
      };
    case "turn_completed": {
      const status = turn.status === "failed" ? "failed" : state.pendingApproval ? "awaiting_approval" : "completed";
      const finished = {
        ...turn,
        status,
        totals: {
          durationMs: event.durationMs,
          inputTokens: event.inputTokens,
          outputTokens: event.outputTokens,
          costUsd: event.costUsd,
        },
      };
      return {
        ...state,
        messages: settleStreaming(state.messages),
        turn: finished,
        completedScenarios: completedScenariosAfter(state, finished),
        session: state.session ? { ...state.session, messagesLeft: event.messagesLeft } : state.session,
      };
    }
    default:
      return state;
  }
}

export function sandboxReducer(state, action) {
  switch (action.type) {
    case "status_loaded":
      return {
        ...state,
        availability: action.available ? "available" : "unavailable",
        blocker: action.available ? state.blocker : "unavailable",
      };
    case "preview_loaded":
      return {
        ...state,
        previewStore: action.store,
        store: state.store ?? action.store,
        messagesPerSession: action.messagesPerSession,
        approvalThreshold: action.approvalThreshold,
      };
    case "docs_loaded":
      return { ...state, docs: action.documents };
    case "session_created":
      return {
        ...state,
        session: { id: action.sessionId, expiresAt: action.expiresAt, messagesLeft: action.messagesLeft },
        sessionsLeftToday: action.sessionsLeftToday,
        store: action.store,
        blocker: null,
      };
    case "session_cleared":
      return {
        ...state,
        session: null,
        blocker: null,
        notice: null,
        messages: [],
        turn: emptyTurn,
        pendingApproval: null,
        changedOrderId: null,
        store: state.previewStore,
      };
    case "session_reset":
      return {
        ...state,
        store: action.store,
        messages: [],
        turn: emptyTurn,
        pendingApproval: null,
        changedOrderId: null,
        notice: null,
      };
    case "turn_requested":
      return {
        ...state,
        busy: true,
        notice: null,
        messages: [...state.messages, { id: nextId(), role: "user", text: action.text }],
        turn: { ...emptyTurn, status: "running", scenario: action.scenario },
      };
    case "approval_requested":
      return { ...state, busy: true, notice: null };
    case "event":
      return applyEvent(state, action.event);
    case "turn_finished":
      return {
        ...state,
        busy: false,
        messages: settleStreaming(state.messages),
        turn: state.turn.status === "running" ? { ...state.turn, status: state.turn.traceId ? "failed" : "idle" } : state.turn,
      };
    case "messages_exhausted":
      return { ...state, session: state.session ? { ...state.session, messagesLeft: 0 } : state.session };
    case "blocked":
      return { ...state, blocker: action.blocker };
    case "notice":
      return { ...state, notice: action.notice };
    case "clear_highlight":
      return { ...state, changedOrderId: null };
    default:
      return state;
  }
}
