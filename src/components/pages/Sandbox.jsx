import { useEffect, useState } from "react";
import { Box, Button, Flex, useBreakpointValue } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Turnstile } from "@marsidev/react-turnstile";
import { LuActivity, LuUserCheck } from "react-icons/lu";
import SEO from "../../utils/SEO";
import SandboxHeader from "../sandbox/SandboxHeader";
import SandboxIntro from "../sandbox/SandboxIntro";
import ChatPanel from "../sandbox/ChatPanel";
import AgentPanel from "../sandbox/AgentPanel";
import SystemPanel from "../sandbox/SystemPanel";
import SandboxCta from "../sandbox/SandboxCta";
import { useSandbox } from "../sandbox/useSandbox";
import { C, EASE, TURNSTILE_SITE_KEY } from "../sandbox/sandboxUi";

const PANEL_HEIGHT = "720px";
const MOBILE_TABS = ["chat", "agente", "tienda"];

function PanelSlot({ flex, index, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE, delay: 0.15 + index * 0.08 }}
      style={{ flex, minWidth: 0, display: "flex" }}
    >
      {children}
    </motion.div>
  );
}

function MobileTabs({ tab, onChange, badges }) {
  const { t } = useTranslation();
  return (
    <Flex as="nav" aria-label={t("sandbox.mobile.vistas")} bg="white" border="1px solid" borderColor={C.border} borderRadius="xl" p={1} gap={1} mb={3}>
      {MOBILE_TABS.map((key) => {
        const active = key === tab;
        return (
          <Box
            as="button"
            type="button"
            key={key}
            aria-pressed={active}
            onClick={() => onChange(key)}
            position="relative"
            flex={1}
            minH="44px"
            borderRadius="lg"
            fontSize="sm"
            fontWeight={active ? "700" : "500"}
            color={active ? "white" : C.text}
            bg="transparent"
            border="none"
            cursor="pointer"
          >
            {active && (
              <motion.span
                layoutId="sandbox-mobile-tab"
                style={{ position: "absolute", inset: 0, borderRadius: 10, background: C.navy }}
                transition={{ duration: 0.3, ease: EASE }}
              />
            )}
            <Flex as="span" position="relative" align="center" justify="center" gap={1.5}>
              {t(`sandbox.mobile.${key}`)}
              {!active && badges[key] > 0 && (
                <Flex as="span" minW="18px" h="18px" px={1} borderRadius="full" bg={C.accent} color="white" fontSize="11px" fontWeight="700" align="center" justify="center">
                  {badges[key]}
                </Flex>
              )}
            </Flex>
          </Box>
        );
      })}
    </Flex>
  );
}

export default function Sandbox() {
  const { t } = useTranslation();
  const { state, turnstile, sendMessage, decideApproval, reset, startNewSession } = useSandbox();
  const [restarting, setRestarting] = useState(false);
  const [mobileTab, setMobileTab] = useState("chat");
  const isMobile = useBreakpointValue({ base: true, lg: false }, { ssr: false });
  const { turn, pendingApproval, changedOrderId } = state;

  useEffect(() => {
    if (isMobile && pendingApproval) setMobileTab("agente");
  }, [isMobile, pendingApproval]);

  const restart = async () => {
    setRestarting(true);
    await startNewSession();
    setRestarting(false);
  };

  const chat = (props) => (
    <ChatPanel state={state} onSend={sendMessage} onRestart={restart} restarting={restarting} {...props} />
  );
  const agent = (props) => <AgentPanel state={state} onDecide={decideApproval} {...props} />;
  const system = (props) => <SystemPanel state={state} {...props} />;

  return (
    <>
      <SEO />
      <Box bg={C.ground} minH="100vh" color={C.navy}>
        <SandboxHeader />
        <SandboxIntro
          messagesLeft={state.session?.messagesLeft}
          total={state.messagesPerSession}
          onReset={reset}
          resetDisabled={state.busy || state.messages.length === 0}
        />

        <Box maxW="1376px" mx="auto" px={{ base: 4, md: 8 }}>
          <Box>
            <Turnstile
              ref={turnstile.widgetRef}
              siteKey={TURNSTILE_SITE_KEY}
              onSuccess={turnstile.onSuccess}
              onExpire={turnstile.onExpire}
              onError={turnstile.onError}
              options={{ theme: "light", appearance: "interaction-only", size: "flexible", language: "es" }}
            />
          </Box>

          {isMobile ? (
            <Box>
              <MobileTabs
                tab={mobileTab}
                onChange={setMobileTab}
                badges={{ agente: turn.steps.length, tienda: changedOrderId ? 1 : 0, chat: 0 }}
              />
              {mobileTab === "chat" && turn.status !== "idle" && (
                <Button
                  onClick={() => setMobileTab("agente")}
                  leftIcon={pendingApproval ? <LuUserCheck /> : <LuActivity />}
                  w="100%"
                  h="auto"
                  minH="44px"
                  mb={3}
                  py={2.5}
                  whiteSpace="normal"
                  justifyContent="flex-start"
                  fontSize="sm"
                  fontWeight="600"
                  bg={pendingApproval ? C.amberSoft : C.accentSoft}
                  color={pendingApproval ? C.amber : C.accentDark}
                  border="1px solid"
                  borderColor={pendingApproval ? C.amberLine : C.accentLine}
                >
                  {pendingApproval ? t("sandbox.mobile.aprobar") : t("sandbox.mobile.verAgente", { count: turn.steps.length })}
                </Button>
              )}
              {mobileTab === "chat" && chat({ h: "min(640px, calc(100vh - 140px))", minH: "520px" })}
              {mobileTab === "agente" && agent({ h: "min(640px, calc(100vh - 140px))", minH: "520px" })}
              {mobileTab === "tienda" && system({ h: "min(640px, calc(100vh - 140px))", minH: "520px", compact: true })}
            </Box>
          ) : (
            <Flex gap={5} align="stretch" wrap="wrap">
              <PanelSlot flex="1 1 340px" index={0}>{chat({ h: PANEL_HEIGHT, w: "100%" })}</PanelSlot>
              <PanelSlot flex="1.35 1 420px" index={1}>{agent({ h: PANEL_HEIGHT, w: "100%" })}</PanelSlot>
              <PanelSlot flex="1.2 1 400px" index={2}>{system({ h: PANEL_HEIGHT, w: "100%" })}</PanelSlot>
            </Flex>
          )}
        </Box>

        <SandboxCta />
      </Box>
    </>
  );
}
