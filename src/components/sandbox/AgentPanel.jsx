import { useEffect, useRef, useState } from "react";
import { Box, Button, Flex, Spinner, Text } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LuCheck, LuChevronDown, LuChevronUp, LuClock, LuMinus, LuPause, LuShieldAlert, LuTriangleAlert, LuUserCheck } from "react-icons/lu";
import { Appear, Eyebrow, Panel, PanelHeader, Tag, TypingDots } from "./SandboxPrimitives";
import { track } from "../../utils/analytics";
import { C, EASE, LAYERS, TOOL_LAYER, formatArs, formatNumber, formatSeconds, layerStates, skillStepState } from "./sandboxUi";

const PILL_STYLE = {
  done: { bg: C.accentSoft, color: C.accentDark, icon: LuCheck },
  active: { bg: "#f0f2f7", color: C.navy },
  waiting: { bg: C.amberSoft, color: C.amber, icon: LuClock },
  blocked: { bg: C.amberSoft, color: C.amber, icon: LuShieldAlert },
  pending: { bg: "#f0f2f7", color: C.muted },
  skipped: { bg: "#f0f2f7", color: C.muted, icon: LuMinus },
  idle: { bg: "#f0f2f7", color: C.muted },
};

function StatusTag({ turn }) {
  const { t } = useTranslation();
  if (turn.status === "running") {
    return (
      <Tag bg={C.accentSoft} color={C.accentDark}>
        {t("sandbox.agente.trabajando")} <TypingDots />
      </Tag>
    );
  }
  if (turn.status === "completed" && turn.totals) {
    return (
      <Tag bg={C.greenSoft} color={C.green} icon={LuCheck}>
        {t("sandbox.agente.resuelto", { segundos: formatSeconds(turn.totals.durationMs) })}
      </Tag>
    );
  }
  if (turn.status === "awaiting_approval") return <Tag bg={C.amberSoft} color={C.amber} icon={LuPause}>{t("sandbox.agente.pausado")}</Tag>;
  if (turn.status === "failed") return <Tag bg={C.amberSoft} color={C.amber} icon={LuTriangleAlert}>{t("sandbox.agente.fallo")}</Tag>;
  return <Tag>{t("sandbox.agente.enEspera")}</Tag>;
}

function LayerPills({ states }) {
  const { t } = useTranslation();
  return (
    <Flex gap={2} wrap="wrap" px={5} py={3.5} borderBottom="1px solid" borderColor={C.line}>
      {LAYERS.map(({ key }) => {
        const state = states[key];
        const style = PILL_STYLE[state];
        const Icon = style.icon;
        return (
          <Tag key={key} bg={style.bg} color={style.color} fontSize="13px" py={1.5} px={3} title={t(`sandbox.agente.estadoCapa.${state}`)}>
            <AnimatePresence mode="wait" initial={false}>
              {(Icon || state === "active") && (
                <motion.span
                  key={state}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  style={{ display: "inline-flex" }}
                >
                  {state === "active" ? <Spinner size="xs" thickness="2px" color={C.accent} /> : <Icon size={13} />}
                </motion.span>
              )}
            </AnimatePresence>
            {t(`sandbox.agente.capas.${key}.titulo`)}
          </Tag>
        );
      })}
    </Flex>
  );
}

function LayerGuide() {
  const { t } = useTranslation();
  return (
    <Flex direction="column" gap={2.5}>
      {LAYERS.map(({ key, icon: Icon }, index) => (
        <Appear key={key} delay={0.1 + index * 0.05}>
          <Flex gap={3.5} align="flex-start" p={3.5} border="1px solid" borderColor={C.line} borderRadius="xl">
            <Flex w="36px" h="36px" borderRadius="lg" bg={C.accentSoft} color={C.accentDark} align="center" justify="center" flexShrink={0}>
              <Box as={Icon} boxSize="18px" />
            </Flex>
            <Box flex={1}>
              <Text m={0} fontWeight="700" color={C.navy}>{t(`sandbox.agente.capas.${key}.titulo`)}</Text>
              <Text m={0} fontSize="sm" color={C.muted}>{t(`sandbox.agente.capas.${key}.texto`)}</Text>
            </Box>
          </Flex>
        </Appear>
      ))}
    </Flex>
  );
}

function StepShell({ number, tone = "default", children }) {
  const amber = tone === "amber";
  return (
    <Flex gap={3}>
      <Flex w="26px" h="26px" mt="2px" borderRadius="full" bg={amber ? "#b45309" : C.navy} color="white" fontSize="xs" fontWeight="700" align="center" justify="center" flexShrink={0}>
        {number}
      </Flex>
      <Box flex={1} minW={0} border="1px solid" borderColor={amber ? C.amberLine : C.line} bg={amber ? "#fffaf2" : "white"} borderRadius="xl" px={3.5} py={3}>
        {children}
      </Box>
    </Flex>
  );
}

function StepTitle({ title, layer, running, isError }) {
  const { t } = useTranslation();
  return (
    <Flex justify="space-between" align="flex-start" gap={2.5}>
      <Flex align="center" gap={2} minW={0}>
        {running && <Spinner size="xs" color={C.accent} thickness="2px" flexShrink={0} />}
        <Text m={0} fontWeight="700" color={isError ? C.amber : C.navy}>{title}</Text>
      </Flex>
      {layer && <Tag flexShrink={0}>{t(`sandbox.agente.etiquetas.${layer}`)}</Tag>}
    </Flex>
  );
}

function TechnicalDetail({ step }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const toggle = () => {
    if (!open) track("tech_detail_opened", { tool: step.toolName });
    setOpen(!open);
  };
  return (
    <Box>
      <Button
        onClick={toggle}
        variant="link"
        size="sm"
        color={C.accentDark}
        rightIcon={open ? <LuChevronUp /> : <LuChevronDown />}
        aria-expanded={open}
        minH="32px"
        fontWeight="600"
      >
        {open ? t("sandbox.agente.ocultarDetalle") : t("sandbox.agente.verDetalle")}
      </Button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} style={{ overflow: "hidden" }}>
            <Box as="pre" mt={2} mb={0} bg="#0f1b2d" color="#dbe4f3" borderRadius="lg" px={3.5} py={3} fontSize="12px" lineHeight="1.6" overflowX="auto" fontFamily="mono" whiteSpace="pre">
              {`${step.toolName}(${JSON.stringify(step.input, null, 2)})\n→ ${JSON.stringify(step.output, null, 2)}${step.durationMs !== undefined ? `\n${step.durationMs} ms` : ""}`}
            </Box>
          </motion.div>
        )}
      </AnimatePresence>
    </Box>
  );
}

function RagHits({ hits }) {
  const { t } = useTranslation();
  let citation = 0;
  return (
    <Box mt={2}>
      <Text m={0} mb={2.5} fontSize="sm" color={C.muted}>{t("sandbox.agente.similitud")}</Text>
      <Flex direction="column" gap={2}>
        {hits.map((hit, index) => {
          if (hit.used) citation += 1;
          return (
            <Box key={hit.id} display="grid" gridTemplateColumns="minmax(0,1fr) 110px 44px" gap={2.5} alignItems="center" fontSize="sm" color={hit.used ? C.navy : C.muted}>
              <Flex align="center" gap={2} minW={0}>
                <Flex minW="18px" h="18px" borderRadius="5px" bg={hit.used ? C.highlight : "transparent"} color="#5c4400" fontSize="11px" fontWeight="700" align="center" justify="center">
                  {hit.used ? citation : ""}
                </Flex>
                <Text as="span" m={0} noOfLines={1}>{hit.documentTitle} · {hit.sectionTitle}</Text>
              </Flex>
              <Box h="8px" borderRadius="full" bg="#e5e9f2" overflow="hidden">
                <motion.div
                  style={{ height: 8, borderRadius: 999, background: hit.used ? C.accent : "#9aa8c2" }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(0, Math.min(1, hit.score)) * 100}%` }}
                  transition={{ duration: 0.6, ease: EASE, delay: index * 0.08 }}
                />
              </Box>
              <Text as="span" m={0} fontFamily="mono" fontSize="13px" textAlign="right">
                {formatNumber(hit.score, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </Box>
          );
        })}
      </Flex>
    </Box>
  );
}

function SkillCard({ number, turn }) {
  const { t } = useTranslation();
  return (
    <StepShell number={number}>
      <StepTitle title={`${t("sandbox.agente.etiquetas.skill")} «${turn.skill.title}»`} layer="skill" />
      <Text m={0} mt={0.5} mb={2.5} fontSize="sm" color={C.muted}>{t("sandbox.agente.skillTexto")}</Text>
      <Flex direction="column" gap={1.5} fontSize="sm">
        {turn.skill.steps.map((skillStep) => {
          const state = skillStepState(skillStep, turn);
          return (
            <Flex key={skillStep.texto} align="center" gap={2} color={state === "done" ? C.navy : C.muted}>
              <motion.span
                initial={false}
                animate={{ scale: state === "done" ? [0.6, 1.15, 1] : 1 }}
                transition={{ duration: 0.35, ease: EASE }}
                style={{ display: "inline-flex", color: state === "done" ? C.green : C.muted }}
              >
                {state === "done" ? <LuCheck /> : <LuMinus />}
              </motion.span>
              {skillStep.texto}
              {state === "skipped" && ` (${t("sandbox.agente.noAplica")})`}
            </Flex>
          );
        })}
      </Flex>
    </StepShell>
  );
}

function ApprovalCard({ approval, onDecide, busy, number }) {
  const { t } = useTranslation();
  const rows = [
    ["accion", t("sandbox.aprobacion.accionValor")],
    ["pedido", `${approval.orderId} · ${approval.customer} · ${approval.product}`],
    ["monto", formatArs(approval.amount)],
    ["motivo", approval.reason],
    ["regla", t("sandbox.aprobacion.reglaValor", { monto: formatArs(approval.threshold) })],
  ];
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35, ease: EASE }}>
      <Flex gap={3}>
        <Flex w="26px" h="26px" mt="2px" borderRadius="full" bg="#b45309" color="white" fontSize="xs" fontWeight="700" align="center" justify="center" flexShrink={0}>
          {number}
        </Flex>
        <Box flex={1} minW={0} border="2px solid" borderColor={C.amberLine} bg="#fffaf2" borderRadius="xl" px={4} py={4}>
          <Flex align="center" gap={2.5} mb={3}>
            <Flex w="36px" h="36px" borderRadius="lg" bg={C.amberSoft} color={C.amber} align="center" justify="center" flexShrink={0}>
              <LuUserCheck />
            </Flex>
            <Box>
              <Text m={0} fontWeight="700" fontSize="md" color={C.navy}>{t("sandbox.aprobacion.titulo")}</Text>
              <Text m={0} fontSize="sm" color={C.muted}>{t("sandbox.aprobacion.rol")}</Text>
            </Box>
          </Flex>
          <Box as="dl" display="grid" gridTemplateColumns="auto minmax(0,1fr)" columnGap={3.5} rowGap={1.5} fontSize="sm" m={0}>
            {rows.map(([key, value]) => (
              <Box key={key} display="contents">
                <Box as="dt" color={C.muted}>{t(`sandbox.aprobacion.${key}`)}</Box>
                <Box as="dd" m={0} fontWeight="600" color={C.navy}>{value}</Box>
              </Box>
            ))}
          </Box>
          <Flex gap={2.5} mt={4} wrap="wrap">
            <Button onClick={() => onDecide("approve")} isDisabled={busy} leftIcon={<LuCheck />} bg={C.navy} color="white" _hover={{ bg: "#13283f" }} h="44px">
              {t("sandbox.aprobacion.aprobar")}
            </Button>
            <Button onClick={() => onDecide("reject")} isDisabled={busy} variant="outline" borderColor="#cfd6e4" color={C.navy} h="44px">
              {t("sandbox.aprobacion.rechazar")}
            </Button>
          </Flex>
          <Text m={0} mt={3} fontSize="13px" color="#5c4400">{t("sandbox.aprobacion.nota")}</Text>
        </Box>
      </Flex>
    </motion.div>
  );
}

function StepList({ turn, pendingApproval, onDecide, busy }) {
  const { t } = useTranslation();
  const items = [];
  turn.steps.forEach((step) => {
    if (step.toolName === "cargar_skill" && turn.skill && !step.isError) {
      items.push({ key: step.id, render: (number) => <SkillCard number={number} turn={turn} /> });
      return;
    }
    if (step.toolName === "aprobacion_supervisor") {
      items.push({
        key: step.id,
        render: (number) => (
          <StepShell number={number}>
            <StepTitle title={t(step.approved ? "sandbox.agente.aprobado" : "sandbox.agente.rechazado", { id: step.refundId })} layer="aprobacion" />
          </StepShell>
        ),
      });
      return;
    }
    const layer = TOOL_LAYER[step.toolName];
    const running = step.status === "running";
    items.push({
      key: step.id,
      render: (number) => (
        <StepShell number={number} tone={step.toolName === "marcar_fuera_de_alcance" ? "amber" : "default"}>
          <StepTitle
            title={running ? t(`sandbox.agente.herramientas.${step.toolName}`, { defaultValue: step.toolName }) : step.summary}
            layer={layer === "skill" ? null : layer}
            running={running}
            isError={step.isError}
          />
          {step.hits && <RagHits hits={step.hits} />}
          {!running && step.toolName !== "buscar_en_politicas" && <TechnicalDetail step={step} />}
        </StepShell>
      ),
    });
  });
  if (turn.triggered.includes("respuesta")) {
    items.push({
      key: "respuesta",
      render: (number) => (
        <StepShell number={number}>
          <StepTitle title={t("sandbox.agente.respondio")} layer={null} />
        </StepShell>
      ),
    });
  }

  return (
    <Flex direction="column" gap={3.5}>
      <Eyebrow>{t("sandbox.agente.pasoAPaso")}</Eyebrow>
      <AnimatePresence initial={false}>
        {items.map((item, index) => (
          <Appear key={item.key}>{item.render(index + 1)}</Appear>
        ))}
      </AnimatePresence>
      {pendingApproval && <ApprovalCard approval={pendingApproval} onDecide={onDecide} busy={busy} number={items.length + 1} />}
    </Flex>
  );
}

export default function AgentPanel({ state, onDecide, ...panelProps }) {
  const { t } = useTranslation();
  const { turn, pendingApproval, busy } = state;
  const states = layerStates(turn, pendingApproval);
  const scrollRef = useRef(null);
  const visibleSteps = turn.steps.length + turn.triggered.length;

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: visibleSteps === 0 ? 0 : node.scrollHeight, behavior: "smooth" });
  }, [visibleSteps, pendingApproval]);

  return (
    <Panel label={t("sandbox.agente.titulo")} {...panelProps}>
      <PanelHeader title={t("sandbox.agente.titulo")}>
        <StatusTag turn={turn} />
      </PanelHeader>
      {turn.status !== "idle" && <LayerPills states={states} />}
      <Box ref={scrollRef} flex={1} overflowY="auto" p={5}>
        {turn.status === "idle" ? (
          <LayerGuide />
        ) : (
          <StepList turn={turn} pendingApproval={pendingApproval} onDecide={onDecide} busy={busy} />
        )}
      </Box>
    </Panel>
  );
}
