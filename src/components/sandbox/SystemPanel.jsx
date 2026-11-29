import { useEffect, useMemo, useState } from "react";
import { Box, Button, Flex, Table, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LuActivity, LuClock, LuLock } from "react-icons/lu";
import { Appear, Panel, Tag } from "./SandboxPrimitives";
import { track } from "../../utils/analytics";
import { C, EASE, ORDER_STATUS, REFUND_STATUS, formatArs, formatUsd } from "./sandboxUi";

const TABS = ["tienda", "documentos", "observabilidad"];
const SPAN_COLORS = { llm: C.accent, tool: C.navy, rag: "#c2610c" };

function OrderStatus({ status }) {
  const { t } = useTranslation();
  const style = ORDER_STATUS[status] ?? ORDER_STATUS.entregado;
  return <Tag bg={style.bg} color={style.color}>{t(`sandbox.sistema.estados.${status}`)}</Tag>;
}

function OrdersTable({ orders, changedOrderId }) {
  const { t } = useTranslation();
  const columns = ["id", "pedido", "monto", "estado"];
  return (
    <Box overflowX="auto" border="1px solid" borderColor={C.line} borderRadius="xl">
      <Table size="sm" variant="unstyled">
        <Thead>
          <Tr borderBottom="1px solid" borderColor="#e5e9f2">
            {columns.map((column) => (
              <Th key={column} textTransform="none" letterSpacing="normal" fontSize="xs" color={C.muted} py={2.5} textAlign={column === "monto" ? "right" : "left"}>
                {t(`sandbox.sistema.columnas.${column}`)}
              </Th>
            ))}
          </Tr>
        </Thead>
        <Tbody>
          {orders.map((order) => {
            const changed = order.id === changedOrderId;
            return (
              <motion.tr
                key={order.id}
                initial={false}
                animate={{ backgroundColor: changed ? "#eaf1ff" : "rgba(255,255,255,0)", boxShadow: changed ? `inset 0 0 0 2px ${C.accent}` : "inset 0 0 0 0px rgba(0,0,0,0)" }}
                transition={{ duration: 0.5, ease: EASE }}
                style={{ borderBottom: `1px solid #f0f2f7` }}
              >
                <Td py={2.5} pr={2} fontFamily="mono" fontWeight={changed ? "700" : "400"}>{order.id}</Td>
                <Td py={2.5} px={2}>
                  <Text m={0} fontWeight="600" lineHeight="1.3">{order.producto}</Text>
                  <Text m={0} fontSize="xs" color={C.muted}>{order.cliente}</Text>
                </Td>
                <Td py={2.5} px={2} textAlign="right" whiteSpace="nowrap">{formatArs(order.monto)}</Td>
                <Td py={2.5} pl={2}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={order.estado} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }} style={{ display: "inline-flex" }}>
                      <OrderStatus status={order.estado} />
                    </motion.span>
                  </AnimatePresence>
                </Td>
              </motion.tr>
            );
          })}
        </Tbody>
      </Table>
    </Box>
  );
}

function OrdersCards({ orders, changedOrderId }) {
  return (
    <Flex direction="column" gap={2}>
      {orders.map((order) => {
        const changed = order.id === changedOrderId;
        return (
          <motion.div key={order.id} initial={false} animate={{ backgroundColor: changed ? "#eaf1ff" : "#ffffff" }} transition={{ duration: 0.5 }} style={{ borderRadius: 12 }}>
            <Flex justify="space-between" align="center" gap={2.5} border={changed ? "2px solid" : "1px solid"} borderColor={changed ? C.accent : C.line} borderRadius="xl" px={3} py={2.5}>
              <Box minW={0}>
                <Text m={0} fontWeight="700" noOfLines={1}><Box as="span" fontFamily="mono">{order.id}</Box> · {order.producto}</Text>
                <Text m={0} fontSize="sm" color={C.muted}>{order.cliente} · {formatArs(order.monto)}</Text>
              </Box>
              <OrderStatus status={order.estado} />
            </Flex>
          </motion.div>
        );
      })}
    </Flex>
  );
}

function StoreView({ store, changedOrderId, compact }) {
  const { t } = useTranslation();
  if (!store) return <Text color={C.muted}>{t("sandbox.sistema.cargando")}</Text>;
  return (
    <Flex direction="column" gap={5}>
      <Box>
        <Flex justify="space-between" align="baseline" mb={2}>
          <Text as="h3" m={0} fontSize="md" fontWeight="700">{t("sandbox.sistema.pedidos")}</Text>
          <Text m={0} fontSize="xs" color={C.muted}>{t("sandbox.sistema.nPedidos", { count: store.pedidos.length })}</Text>
        </Flex>
        {compact ? <OrdersCards orders={store.pedidos} changedOrderId={changedOrderId} /> : <OrdersTable orders={store.pedidos} changedOrderId={changedOrderId} />}
        <AnimatePresence>
          {changedOrderId && (
            <Appear key={changedOrderId}>
              <Flex mt={2} align="center" gap={1.5} fontSize="xs" fontWeight="700" color={C.accentDark}>
                <LuClock />
                {t("sandbox.sistema.cambio", { id: changedOrderId })}
              </Flex>
            </Appear>
          )}
        </AnimatePresence>
      </Box>
      <Box>
        <Text as="h3" m={0} mb={2} fontSize="md" fontWeight="700">{t("sandbox.sistema.reembolsos")}</Text>
        {store.reembolsos.length === 0 ? (
          <Box border="1px dashed" borderColor="#cfd6e4" borderRadius="xl" p={4} textAlign="center" fontSize="sm" color={C.muted}>
            {t("sandbox.sistema.sinReembolsos")}
          </Box>
        ) : (
          <Flex direction="column" gap={2}>
            <AnimatePresence initial={false}>
              {store.reembolsos.map((refund) => {
                const style = REFUND_STATUS[refund.estado];
                return (
                  <Appear key={refund.id}>
                    <Flex justify="space-between" align="center" gap={3} border="1px solid" borderColor={refund.estado === "pendiente_aprobacion" ? C.amberLine : C.line} bg={refund.estado === "pendiente_aprobacion" ? "#fffaf2" : "white"} borderRadius="xl" px={3.5} py={3}>
                      <Box flex={1} minW={0}>
                        <Text m={0} fontWeight="700"><Box as="span" fontFamily="mono">{refund.id}</Box> · {t("sandbox.sistema.reembolsoDe", { id: refund.pedidoId })}</Text>
                        <Text m={0} fontSize="sm" color={C.muted}>{t("sandbox.sistema.creadoPorAgente", { motivo: refund.motivo })}</Text>
                      </Box>
                      <Flex direction="column" align="flex-end" gap={1} flexShrink={0}>
                        <Text m={0} fontWeight="700" whiteSpace="nowrap">{formatArs(refund.monto)}</Text>
                        <Tag bg={style.bg} color={style.color}>{t(`sandbox.sistema.estadosReembolso.${refund.estado}`)}</Tag>
                      </Flex>
                    </Flex>
                  </Appear>
                );
              })}
            </AnimatePresence>
          </Flex>
        )}
      </Box>
      <Text m={0} fontSize="xs" color={C.muted}>{t("sandbox.sistema.ficticios")}</Text>
    </Flex>
  );
}

function DocsView({ docs, ragHits }) {
  const { t } = useTranslation();
  const usedSections = useMemo(() => {
    const map = new Map();
    (ragHits?.hits ?? []).filter((hit) => hit.used).forEach((hit, index) => map.set(hit.id, index + 1));
    return map;
  }, [ragHits]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const firstUsed = ragHits?.hits.find((hit) => hit.used);
    if (firstUsed) setSelected(firstUsed.documentId);
  }, [ragHits]);

  if (!docs.length) return <Text color={C.muted}>{t("sandbox.documentos.cargando")}</Text>;
  const current = docs.find((doc) => doc.id === selected) ?? docs[0];
  const citedIn = (doc) => doc.secciones.map((section) => usedSections.get(section.id)).filter(Boolean);

  return (
    <Flex wrap="wrap" gap={4} align="flex-start">
      <Flex as="nav" aria-label={t("sandbox.documentos.politicas")} direction="column" gap={1} flex="1 1 160px" maxW={{ base: "100%", md: "190px" }}>
        {docs.map((doc) => {
          const active = doc.id === current.id;
          const cited = citedIn(doc);
          return (
            <Button
              key={doc.id}
              onClick={() => {
                setSelected(doc.id);
                track("doc_opened", { doc: doc.id });
              }}
              variant="unstyled"
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              gap={2}
              h="auto"
              minH="44px"
              px={3}
              textAlign="left"
              whiteSpace="normal"
              fontWeight={active ? "700" : "500"}
              bg={active ? "#f1f5ff" : "transparent"}
              border="1px solid"
              borderColor={active ? C.accentLine : "transparent"}
              borderRadius="lg"
              color={C.navy}
              aria-pressed={active}
            >
              {doc.titulo}
              {cited.length > 0 && (
                <Flex gap={1}>
                  {cited.map((index) => (
                    <Flex key={index} minW="18px" h="18px" borderRadius="5px" bg={C.highlight} color="#5c4400" fontSize="11px" fontWeight="700" align="center" justify="center">{index}</Flex>
                  ))}
                </Flex>
              )}
            </Button>
          );
        })}
      </Flex>
      <Box as="article" flex="999 1 260px" minW={0}>
        <AnimatePresence mode="wait">
          <motion.div key={current.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.25, ease: EASE }}>
            <Flex justify="space-between" align="center" gap={2.5} mb={3} wrap="wrap">
              <Text as="h3" m={0} fontSize="lg" fontWeight="700">{current.titulo}</Text>
              <Tag icon={LuLock}>{t("sandbox.documentos.soloLectura")}</Tag>
            </Flex>
            {current.secciones.map((section) => {
              const cite = usedSections.get(section.id);
              return (
                <Box key={section.id} mb={3.5}>
                  <Text as="h4" m={0} mb={1} fontSize="sm" fontWeight="700">§{section.numero} {section.titulo}</Text>
                  <Text m={0} fontSize="sm" color={C.text}>
                    {cite ? (
                      <Box as="mark" bg={C.highlight} color={C.navy} px="2px" borderRadius="3px">
                        {section.texto}
                      </Box>
                    ) : (
                      section.texto
                    )}
                  </Text>
                </Box>
              );
            })}
            <Text m={0} fontSize="xs" color={C.muted}>{t("sandbox.documentos.nota")}</Text>
          </motion.div>
        </AnimatePresence>
      </Box>
    </Flex>
  );
}

function TraceView({ turn }) {
  const { t } = useTranslation();
  const spans = turn.spans;
  const [selectedId, setSelectedId] = useState(null);
  if (!spans.length) {
    return (
      <Flex direction="column" align="center" textAlign="center" gap={3} py={10} color={C.muted}>
        <Box as={LuActivity} boxSize="28px" color={C.accent} />
        <Text m={0} maxW="320px">{t("sandbox.traza.vacia")}</Text>
      </Flex>
    );
  }
  const end = Math.max(...spans.map((span) => span.startMs + span.durationMs), 1);
  const tokens = spans.reduce((sum, span) => sum + (span.inputTokens ?? 0) + (span.outputTokens ?? 0), 0);
  const cost = spans.reduce((sum, span) => sum + (span.costUsd ?? 0), 0);
  const duration = turn.totals?.durationMs ?? end;
  const selected = spans.find((span) => span.id === selectedId) ?? [...spans].reverse().find((span) => span.kind === "llm") ?? spans[0];
  const kpis = [
    ["duracion", `${(duration / 1000).toFixed(1).replace(".", ",")} s`],
    ["pasos", spans.length],
    ["tokens", tokens.toLocaleString("es-AR")],
    ["costo", formatUsd(cost)],
  ];

  return (
    <Flex direction="column" gap={4}>
      <Text as="h3" m={0} fontSize="md" fontWeight="700">{t("sandbox.traza.titulo")}</Text>
      <Flex gap={2.5} wrap="wrap">
        {kpis.map(([key, value]) => (
          <Box key={key} flex="1 1 90px" border="1px solid" borderColor={C.line} borderRadius="xl" px={3} py={2.5}>
            <Text m={0} fontSize="xs" color={C.muted}>{t(`sandbox.traza.${key}`)}</Text>
            <Text m={0} fontSize="md" fontWeight="700" whiteSpace="nowrap">{value}</Text>
          </Box>
        ))}
      </Flex>
      <Flex gap={3.5} wrap="wrap">
        {Object.entries(SPAN_COLORS).map(([kind, color]) => (
          <Flex key={kind} align="center" gap={1.5} fontSize="xs" color={C.text}>
            <Box w="10px" h="10px" borderRadius="3px" bg={color} />
            {t(`sandbox.traza.leyenda.${kind}`)}
          </Flex>
        ))}
      </Flex>
      <Flex direction="column" gap={0.5}>
        {spans.map((span, index) => {
          const active = span.id === selected.id;
          return (
            <Button
              key={span.id}
              onClick={() => setSelectedId(span.id)}
              variant="unstyled"
              display="grid"
              gridTemplateColumns={{ base: "110px minmax(0,1fr) 56px", md: "150px minmax(0,1fr) 62px" }}
              gap={2.5}
              alignItems="center"
              h="auto"
              minH="36px"
              px={1.5}
              fontSize="13px"
              fontWeight={active ? "700" : "400"}
              textAlign="left"
              bg={active ? "#f1f5ff" : "transparent"}
              border="1px solid"
              borderColor={active ? C.accentLine : "transparent"}
              borderRadius="md"
              aria-pressed={active}
            >
              <Text as="span" m={0} noOfLines={1} fontFamily={span.kind === "llm" ? "inherit" : "mono"}>{span.name}</Text>
              <Box position="relative" h="12px" bg="#f0f2f7" borderRadius="4px">
                <motion.div
                  style={{ position: "absolute", top: 0, height: 12, borderRadius: 4, left: `${(span.startMs / end) * 100}%`, background: SPAN_COLORS[span.kind] }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(1, (span.durationMs / end) * 100)}%` }}
                  transition={{ duration: 0.5, ease: EASE, delay: index * 0.05 }}
                />
              </Box>
              <Text as="span" m={0} fontFamily="mono" textAlign="right">{span.durationMs.toLocaleString("es-AR")} ms</Text>
            </Button>
          );
        })}
      </Flex>
      <Box border="1px solid" borderColor={C.accentLine} bg="#f7f9ff" borderRadius="xl" p={3.5} fontSize="sm">
        <Text m={0} mb={2} fontWeight="700">{selected.name}</Text>
        <Box display="grid" gridTemplateColumns="auto minmax(0,1fr)" columnGap={3.5} rowGap={1}>
          <Text m={0} color={C.muted}>{t("sandbox.traza.latencia")}</Text>
          <Text m={0}>{selected.durationMs.toLocaleString("es-AR")} ms</Text>
          {selected.kind === "llm" && (
            <>
              <Text m={0} color={C.muted}>{t("sandbox.traza.tokens")}</Text>
              <Text m={0}>{t("sandbox.traza.tokensDetalle", { entrada: (selected.inputTokens ?? 0).toLocaleString("es-AR"), salida: (selected.outputTokens ?? 0).toLocaleString("es-AR") })}</Text>
              <Text m={0} color={C.muted}>{t("sandbox.traza.costo")}</Text>
              <Text m={0}>{formatUsd(selected.costUsd ?? 0)}</Text>
            </>
          )}
        </Box>
      </Box>
      <Text m={0} fontSize="xs" color={C.muted}>{t("sandbox.traza.nota")}</Text>
    </Flex>
  );
}

export default function SystemPanel({ state, compact = false, ...panelProps }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState("tienda");
  const { store, docs, turn, changedOrderId } = state;

  useEffect(() => {
    if (turn.ragHits) setTab("documentos");
  }, [turn.ragHits]);

  useEffect(() => {
    if (changedOrderId) setTab("tienda");
  }, [changedOrderId]);

  const select = (next) => {
    setTab(next);
    track("tab_changed", { tab: next });
  };

  return (
    <Panel label={t(`sandbox.sistema.tabs.${tab}`)} {...panelProps}>
      <Flex as="nav" role="tablist" gap={{ base: 3, md: 5 }} px={5} borderBottom="1px solid" borderColor={C.line} overflowX="auto" flexShrink={0}>
        {TABS.map((key) => {
          const active = key === tab;
          return (
            <Box
              as="button"
              type="button"
              role="tab"
              key={key}
              aria-selected={active}
              onClick={() => select(key)}
              position="relative"
              py={4}
              fontSize="sm"
              fontWeight={active ? "700" : "500"}
              color={active ? C.navy : C.muted}
              whiteSpace="nowrap"
              bg="transparent"
              border="none"
              cursor="pointer"
            >
              {t(`sandbox.sistema.tabs.${key}`)}
              {active && <motion.span layoutId={`system-tab-${compact ? "m" : "d"}`} style={{ position: "absolute", left: 0, right: 0, bottom: -1, height: 2, background: C.accent }} />}
            </Box>
          );
        })}
      </Flex>
      <Box flex={1} overflowY="auto" p={5} role="tabpanel">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2, ease: EASE }}>
            {tab === "tienda" && <StoreView store={store} changedOrderId={changedOrderId} compact={compact} />}
            {tab === "documentos" && <DocsView docs={docs} ragHits={turn.ragHits} />}
            {tab === "observabilidad" && <TraceView turn={turn} />}
          </motion.div>
        </AnimatePresence>
      </Box>
    </Panel>
  );
}
