import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuCheck, LuClock, LuMessageSquare, LuPause, LuRotateCcw } from "react-icons/lu";
import { CtaButtons } from "./SandboxCta";
import { Appear } from "./SandboxPrimitives";
import { C } from "./sandboxUi";

const VARIANTS = {
  daily_limit: { icon: LuClock, tint: C.accentSoft, color: C.accentDark },
  unavailable: { icon: LuPause, tint: "#f0f2f7", color: C.text },
  expired: { icon: LuRotateCcw, tint: C.accentSoft, color: C.accentDark, canRestart: true },
  exhausted: { icon: LuMessageSquare, tint: C.accentSoft, color: C.accentDark, canRestart: true },
  completed: { icon: LuCheck, tint: "#1b3350", color: "white", dark: true },
};

export default function ClosingState({ kind, total, sessionsLeftToday, onRestart, restarting }) {
  const { t } = useTranslation();
  const variant = VARIANTS[kind];
  const canRestart = variant.canRestart && sessionsLeftToday !== 0;

  return (
    <Appear>
      <Box
        role="status"
        bg={variant.dark ? C.navy : "white"}
        color={variant.dark ? "white" : C.navy}
        border="1px solid"
        borderColor={variant.dark ? C.navy : C.border}
        borderRadius="xl"
        p={5}
      >
        <Flex w="44px" h="44px" borderRadius="lg" bg={variant.tint} color={variant.color} align="center" justify="center" mb={3}>
          <Box as={variant.icon} boxSize="20px" />
        </Flex>
        <Text m={0} fontSize="lg" fontWeight="700">
          {t(`sandbox.cierre.${kind}.titulo`, { total })}
        </Text>
        <Text m={0} mt={1.5} fontSize="sm" color={variant.dark ? "#c9d3e3" : C.text}>
          {t(`sandbox.cierre.${kind}.texto`)}
          {canRestart && typeof sessionsLeftToday === "number" ? ` ${t("sandbox.cierre.quedanHoy", { count: sessionsLeftToday })}` : ""}
        </Text>
        <Flex mt={4} gap={3} wrap="wrap">
          {canRestart && (
            <Button onClick={onRestart} isLoading={restarting} bg={C.navy} color="white" _hover={{ bg: "#13283f" }} h="44px">
              {t("sandbox.cierre.nuevaSesion")}
            </Button>
          )}
          <CtaButtons trigger={kind} tone={variant.dark ? "dark" : "light"} />
        </Flex>
      </Box>
    </Appear>
  );
}
