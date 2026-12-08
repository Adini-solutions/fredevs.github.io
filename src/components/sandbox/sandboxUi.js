import {
  LuShieldCheck,
  LuBookOpen,
  LuFileText,
  LuWrench,
  LuUserCheck,
  LuMessageSquare,
  LuRotateCcw,
  LuPackage,
} from "react-icons/lu";
import i18n from "../../i18n.js";

export const TURNSTILE_SITE_KEY = process.env.REACT_APP_TURNSTILE_SITE_KEY || "0x4AAAAAACH7eEMqIQ4uu34n";

export const C = {
  navy: "#091c30",
  ground: "#f7f8ff",
  accent: "#2563eb",
  accentDark: "#1d4ed8",
  accentSoft: "#eef3ff",
  accentLine: "#c7d6fb",
  border: "#dfe4f0",
  line: "#eceff6",
  text: "#3d4759",
  muted: "#4b5568",
  amber: "#92400e",
  amberSoft: "#fdf1e3",
  amberLine: "#e9b872",
  green: "#166534",
  greenSoft: "#e6f4ea",
  violet: "#5b21b6",
  violetSoft: "#efe9ff",
  highlight: "#fde68a",
};

export const EASE = [0.22, 1, 0.36, 1];

export const SCENARIO_ICONS = {
  reembolso: LuRotateCcw,
  politica: LuFileText,
  aprobacion: LuUserCheck,
  estado: LuPackage,
};

export const LAYERS = [
  { key: "instrucciones", icon: LuShieldCheck },
  { key: "skill", icon: LuBookOpen },
  { key: "documentos", icon: LuFileText },
  { key: "herramientas", icon: LuWrench },
  { key: "aprobacion", icon: LuUserCheck },
  { key: "respuesta", icon: LuMessageSquare },
];

export const TOOL_LAYER = {
  cargar_skill: "skill",
  buscar_en_politicas: "documentos",
  buscar_pedido: "herramientas",
  crear_reembolso: "herramientas",
  derivar_a_humano: "herramientas",
  marcar_fuera_de_alcance: "instrucciones",
  aprobacion_supervisor: "aprobacion",
};

export const ORDER_STATUS = {
  preparando: { bg: C.amberSoft, color: C.amber },
  en_camino: { bg: C.accentSoft, color: C.accentDark },
  entregado: { bg: C.greenSoft, color: C.green },
  reembolso_pendiente: { bg: C.amberSoft, color: C.amber },
  reembolsado: { bg: C.violetSoft, color: C.violet },
};

export const REFUND_STATUS = {
  aprobado: { bg: C.greenSoft, color: C.green },
  pendiente_aprobacion: { bg: C.amberSoft, color: C.amber },
  rechazado: { bg: "#f0f2f7", color: C.muted },
};

function displayLocale() {
  return i18n.language === "en" ? "en-US" : "es-AR";
}

export function formatArs(amount) {
  return new Intl.NumberFormat(displayLocale(), { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(amount);
}

export function formatNumber(value, options) {
  return value.toLocaleString(displayLocale(), options);
}

export function formatSeconds(milliseconds) {
  return formatNumber(milliseconds / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatShortDate(isoDate) {
  if (!isoDate) return "";
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString(displayLocale(), { day: "numeric", month: "short" });
}

export function formatUsd(amount) {
  const decimals = amount < 0.01 ? 4 : 3;
  return `US$ ${amount.toLocaleString(displayLocale(), { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export function layerStates(turn, pendingApproval) {
  const idle = turn.status === "idle";
  const running = turn.status === "running";
  const used = new Set(turn.steps.filter((step) => !step.isError).map((step) => TOOL_LAYER[step.toolName]));
  const activeStep = [...turn.steps].reverse().find((step) => step.status === "running");
  const activeLayer = activeStep ? TOOL_LAYER[activeStep.toolName] : null;
  const pendingLabel = running ? "pending" : "skipped";

  const stateOf = (layer, isUsed) => {
    if (idle) return "idle";
    if (layer === activeLayer) return "active";
    return isUsed ? "done" : pendingLabel;
  };

  return {
    instrucciones: idle ? "idle" : turn.guardrail ? "blocked" : "done",
    skill: stateOf("skill", Boolean(turn.skill)),
    documentos: stateOf("documentos", used.has("documentos")),
    herramientas: stateOf("herramientas", used.has("herramientas")),
    aprobacion: pendingApproval ? "waiting" : stateOf("aprobacion", used.has("aprobacion")),
    respuesta: idle ? "idle" : turn.triggered.includes("respuesta") ? "done" : running && !activeLayer ? "active" : pendingLabel,
  };
}

export function skillStepState(step, turn) {
  if (turn.triggered.includes(step.seCumpleCon)) return "done";
  if (turn.status === "running" || turn.status === "awaiting_approval") return "pending";
  return step.condicional ? "skipped" : "pending";
}
