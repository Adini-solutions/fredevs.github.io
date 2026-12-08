import { Fragment, useEffect, useRef, useState } from "react";
import { Box, Button, Flex, IconButton, Input, Text, VisuallyHidden } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LuArrowRight, LuClock, LuLock, LuSend } from "react-icons/lu";
import ClosingState from "./ClosingState";
import { Appear, Eyebrow, Panel, PanelHeader, Tag, TypingDots } from "./SandboxPrimitives";
import { SCENARIOS } from "./sandboxState";
import { C, EASE, SCENARIO_ICONS } from "./sandboxUi";

const MAX_LENGTH = 300;

function AgentAvatar() {
  return (
    <Flex w="32px" h="32px" borderRadius="full" bg={C.navy} color="white" align="center" justify="center" fontSize="xs" fontWeight="700" flexShrink={0}>
      IA
    </Flex>
  );
}

function CitedText({ text, citations }) {
  const byIndex = new Map(citations.map((citation) => [citation.index, citation]));
  return text.split(/(\[\d+\])/g).map((part, position) => {
    const match = part.match(/^\[(\d+)\]$/);
    const citation = match && byIndex.get(Number(match[1]));
    if (!citation) return <Fragment key={position}>{part}</Fragment>;
    return (
      <Box
        as="span"
        key={position}
        title={`${citation.documentTitle} · ${citation.sectionTitle}`}
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        minW="18px"
        h="18px"
        px={1}
        mx="1px"
        borderRadius="5px"
        bg={C.highlight}
        color="#5c4400"
        fontSize="11px"
        fontWeight="700"
        verticalAlign="1px"
      >
        {citation.index}
      </Box>
    );
  });
}

function Message({ message }) {
  const { t } = useTranslation();
  if (message.role === "user") {
    return (
      <Flex justify="flex-end">
        <Box bg={C.accent} color="white" borderRadius="14px 4px 14px 14px" px={3.5} py={3} maxW="85%">
          {message.text}
        </Box>
      </Flex>
    );
  }
  const citations = message.citations ?? [];
  return (
    <Flex gap={2.5} align="flex-start">
      <AgentAvatar />
      <Flex direction="column" gap={1.5} maxW="85%">
        <Box
          bg={message.isError ? C.amberSoft : "#f3f5fa"}
          color={message.isError ? C.amber : C.navy}
          borderRadius="4px 14px 14px 14px"
          px={3.5}
          py={3}
          whiteSpace="pre-line"
        >
          <CitedText text={message.text} citations={citations} />
          {message.streaming && (
            <motion.span
              aria-hidden
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.9, repeat: Infinity }}
              style={{ display: "inline-block", width: 2, height: "1em", marginLeft: 2, verticalAlign: "-2px", background: C.accent }}
            />
          )}
        </Box>
        {citations.length > 0 && (
          <Text m={0} fontSize="xs" color={C.muted}>
            {t("sandbox.chat.fuentes")}: {citations.map((citation) => `[${citation.index}] ${citation.documentTitle} · ${citation.sectionTitle}`).join("  ")}
          </Text>
        )}
      </Flex>
    </Flex>
  );
}

function ScenarioCards({ onPick, disabled }) {
  const { t } = useTranslation();
  return (
    <Flex direction="column" gap={2.5} mt={1}>
      <Eyebrow color={C.accentDark}>{t("sandbox.chat.probaEscenario")}</Eyebrow>
      {SCENARIOS.map((scenario, index) => {
        const Icon = SCENARIO_ICONS[scenario];
        return (
          <Appear key={scenario} delay={0.15 + index * 0.06}>
            <Button
              onClick={() => onPick(scenario)}
              isDisabled={disabled}
              variant="unstyled"
              display="flex"
              alignItems="center"
              justifyContent="flex-start"
              gap={3}
              w="100%"
              h="auto"
              minH="64px"
              px={3.5}
              py={3}
              textAlign="left"
              whiteSpace="normal"
              bg="white"
              border="1px solid"
              borderColor={C.accentLine}
              borderRadius="xl"
              transition="border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease"
              _hover={{ borderColor: C.accent, bg: "#f5f8ff", boxShadow: "0 8px 18px rgba(37, 99, 235, 0.14)", transform: "translateY(-2px)" }}
            >
              <Flex w="32px" h="32px" borderRadius="lg" bg={C.accentSoft} color={C.accentDark} align="center" justify="center" flexShrink={0}>
                <Box as={Icon} boxSize="17px" />
              </Flex>
              <Flex direction="column" flex={1} minW={0}>
                <Text as="span" fontWeight="700" color={C.navy}>{t(`sandbox.escenarios.${scenario}.titulo`)}</Text>
                <Text as="span" fontSize="sm" fontWeight="400" color={C.muted}>{t(`sandbox.escenarios.${scenario}.detalle`)}</Text>
              </Flex>
              <Box as={LuArrowRight} boxSize="18px" color={C.accent} flexShrink={0} aria-hidden />
            </Button>
          </Appear>
        );
      })}
    </Flex>
  );
}

export default function ChatPanel({ state, onSend, onRestart, restarting, ...panelProps }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef(null);
  const { messages, busy, pendingApproval, session, blocker, completedScenarios, notice, messagesPerSession, sessionsLeftToday } = state;

  const streaming = messages.some((message) => message.streaming);
  const lastText = messages[messages.length - 1]?.text.length ?? 0;
  const exhausted = session?.messagesLeft === 0 && !pendingApproval;
  const closing = blocker ?? (exhausted ? "exhausted" : null);
  const hasConversation = messages.length > 0;
  const allCompleted = completedScenarios.length === SCENARIOS.length;
  const remainingScenarios = SCENARIOS.filter((scenario) => !completedScenarios.includes(scenario));
  const inputDisabled = busy || Boolean(pendingApproval) || Boolean(closing);

  useEffect(() => {
    const node = scrollRef.current;
    if (node && (hasConversation || closing)) node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [hasConversation, messages.length, lastText, busy, pendingApproval, closing, allCompleted]);

  const pick = (scenario) => onSend(t(`sandbox.escenarios.${scenario}.mensaje`), scenario);
  const submit = (event) => {
    event.preventDefault();
    if (!draft.trim() || inputDisabled) return;
    onSend(draft);
    setDraft("");
  };

  return (
    <Panel label={t("sandbox.chat.titulo")} {...panelProps}>
      <PanelHeader title={t("sandbox.chat.titulo")}>
        <Tag>{t("sandbox.chat.rol")}</Tag>
      </PanelHeader>

      <Flex ref={scrollRef} direction="column" gap={4} flex={1} overflowY="auto" p={5}>
        <Flex gap={2.5} align="flex-start">
          <AgentAvatar />
          <Box bg="#f3f5fa" borderRadius="4px 14px 14px 14px" px={3.5} py={3} maxW="85%" color={C.navy}>
            {t("sandbox.chat.bienvenida")}
          </Box>
        </Flex>

        {!hasConversation && !closing && <ScenarioCards onPick={pick} disabled={busy} />}

        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <Appear key={message.id}>
              <Message message={message} />
            </Appear>
          ))}
        </AnimatePresence>

        <AnimatePresence>
          {busy && !streaming && (
            <Appear key="typing">
              <Flex gap={2.5} align="center" color={C.muted} fontSize="sm">
                <AgentAvatar />
                <Flex align="center" bg="#f3f5fa" borderRadius="full" px={3.5} py={2}>
                  <VisuallyHidden>{t("sandbox.chat.trabajando")}</VisuallyHidden>
                  <TypingDots />
                </Flex>
              </Flex>
            </Appear>
          )}
          {pendingApproval && !busy && (
            <Appear key="waiting">
              <Flex justify="center">
                <Tag bg={C.amberSoft} color={C.amber} icon={LuClock} py={1.5} px={3}>
                  {t("sandbox.chat.esperandoAprobacion")}
                </Tag>
              </Flex>
            </Appear>
          )}
          {allCompleted && !busy && (
            <Appear key="completed">
              <ClosingState kind="completed" />
            </Appear>
          )}
        </AnimatePresence>

        {closing && (
          <ClosingState
            kind={closing}
            total={messagesPerSession}
            sessionsLeftToday={sessionsLeftToday}
            onRestart={onRestart}
            restarting={restarting}
          />
        )}
      </Flex>

      {hasConversation && !closing && remainingScenarios.length > 0 && (
        <Flex px={5} pb={3} gap={2} overflowX="auto" flexShrink={0}>
          {remainingScenarios.map((scenario) => (
            <Button
              key={scenario}
              onClick={() => pick(scenario)}
              isDisabled={inputDisabled}
              size="sm"
              h="36px"
              flexShrink={0}
              variant="outline"
              borderRadius="full"
              borderColor={C.border}
              color={C.navy}
              fontWeight="500"
              _hover={{ borderColor: C.accent, bg: "#f5f8ff" }}
            >
              {t(`sandbox.escenarios.${scenario}.titulo`)}
            </Button>
          ))}
        </Flex>
      )}

      {!closing && (
        <Box as="form" onSubmit={submit} borderTop="1px solid" borderColor={C.line} px={5} py={3.5} flexShrink={0}>
          <AnimatePresence>
            {notice && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease: EASE }}>
                <Text role="alert" m={0} mb={2.5} fontSize="sm" color={C.amber} bg={C.amberSoft} borderRadius="md" px={3} py={2}>
                  {t(`sandbox.chat.avisos.${notice}`, { defaultValue: t("sandbox.chat.avisos.network") })}
                </Text>
              </motion.div>
            )}
          </AnimatePresence>
          <VisuallyHidden as="label" htmlFor="sandbox-message">
            {t("sandbox.chat.tuMensaje")}
          </VisuallyHidden>
          <Flex gap={2}>
            <Input
              id="sandbox-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value.slice(0, MAX_LENGTH))}
              placeholder={pendingApproval ? t("sandbox.chat.placeholderEsperando") : t("sandbox.chat.placeholder")}
              isDisabled={inputDisabled}
              maxLength={MAX_LENGTH}
              autoComplete="off"
              h="44px"
              fontSize="md"
              borderColor={hasConversation ? "#cfd6e4" : "#93b4f5"}
              focusBorderColor={C.accent}
            />
            <IconButton
              type="submit"
              aria-label={t("sandbox.chat.enviar")}
              icon={<LuSend />}
              isDisabled={inputDisabled || !draft.trim()}
              bg={C.accent}
              color="white"
              _hover={{ bg: C.accentDark }}
              h="44px"
              minW="44px"
            />
          </Flex>
          <Flex justify="space-between" gap={3} mt={2} fontSize="xs" color={C.muted}>
            <Flex as="span" align="center" gap={1.5}>
              <LuLock />
              {t("sandbox.chat.privacidad")}
            </Flex>
            <Text as="span" m={0}>
              {draft.length}/{MAX_LENGTH}
            </Text>
          </Flex>
        </Box>
      )}
    </Panel>
  );
}
