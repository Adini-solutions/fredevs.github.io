import { Box, Button, Flex, Spinner, Text } from "@chakra-ui/react";
import { motion, useReducedMotion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router-dom";
import { LuArrowRight, LuCheck } from "react-icons/lu";

const NAVY = "#091c30";
const PANEL = "#10263f";
const ACCENT = "#2563eb";
const SOFT_BLUE = "#9ec0ff";
const MUTED = "#8ea3bf";
const LIVE = "#34d399";
const FIRST_STEP_DELAY = 0.5;
const STEP_INTERVAL = 0.6;

function LiveDot() {
  const reduceMotion = useReducedMotion();
  return (
    <motion.span
      style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: LIVE }}
      animate={reduceMotion ? undefined : { boxShadow: ["0 0 0 0 rgba(52, 211, 153, 0.55)", "0 0 0 6px rgba(52, 211, 153, 0)"] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
    />
  );
}

function StepBadge({ active }) {
  return (
    <Flex w="22px" h="22px" flexShrink={0} borderRadius="full" bg={active ? "transparent" : "rgba(52, 211, 153, 0.15)"} align="center" justify="center">
      {active ? <Spinner size="xs" thickness="2px" color={SOFT_BLUE} /> : <LuCheck size={13} color={LIVE} strokeWidth={3} />}
    </Flex>
  );
}

function AgentPreview({ inView }) {
  const { t } = useTranslation();
  const steps = t("sandbox.banner.pasos", { returnObjects: true });
  const lastIndex = steps.length - 1;

  return (
    <Flex
      aria-hidden="true"
      direction="column"
      gap={4}
      w={{ base: "100%", lg: "440px" }}
      flexShrink={0}
      p={5}
      bg={PANEL}
      border="1px solid"
      borderColor="rgba(158, 192, 255, 0.14)"
      borderRadius="18px"
    >
      <Flex align="center" justify="space-between" gap={3}>
        <Flex align="center" gap={2.5}>
          <Flex w="28px" h="28px" borderRadius="full" bg="#1d3a5c" color={SOFT_BLUE} fontSize="11px" fontWeight="800" align="center" justify="center">
            IA
          </Flex>
          <Text m={0} fontSize="sm" fontWeight="600" color="#e6edf7">
            {t("sandbox.tienda")}
          </Text>
        </Flex>
        <Text m={0} fontSize="xs" color={MUTED}>
          {t("sandbox.banner.chat")}
        </Text>
      </Flex>

      <Box alignSelf="flex-end" maxW="300px" px={3.5} py={2.5} borderRadius="14px 14px 4px 14px" bg={ACCENT} fontSize="sm" lineHeight="1.5">
        {t("sandbox.banner.mensaje")}
      </Box>

      <Text m={0} fontSize="11px" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={MUTED}>
        {t("sandbox.agente.titulo")}
      </Text>

      <Flex direction="column" gap={2} mt={-1.5}>
        {steps.map((step, index) => {
          const active = index === lastIndex;
          return (
            <motion.div
              key={step.texto}
              initial={{ opacity: 0, y: 6 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, ease: "easeOut", delay: FIRST_STEP_DELAY + index * STEP_INTERVAL }}
            >
              <Flex
                align="center"
                gap={2.5}
                px={3}
                py="9px"
                borderRadius="10px"
                bg={active ? "rgba(37, 99, 235, 0.16)" : "whiteAlpha.50"}
                border="1px solid"
                borderColor={active ? "rgba(158, 192, 255, 0.22)" : "transparent"}
              >
                <StepBadge active={active} />
                <Text m={0} flex={1} minW={0} fontSize="sm" fontWeight={active ? "600" : "400"} color={active ? "white" : "#e6edf7"}>
                  {step.texto}
                </Text>
                <Box display={{ base: "none", sm: "block" }} flexShrink={0} px={2} py="2px" fontSize="11px" color={SOFT_BLUE} border="1px solid" borderColor="rgba(158, 192, 255, 0.3)" borderRadius="full">
                  {step.etiqueta}
                </Box>
              </Flex>
            </motion.div>
          );
        })}
      </Flex>
    </Flex>
  );
}

export default function SandboxBanner() {
  const { t } = useTranslation();
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.2 });

  return (
    <Box ref={ref} maxW="1200px" mx="auto" px={{ base: 5, md: 12, xl: 20 }} mt={{ base: 14, md: 20 }}>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, ease: "easeOut" }}>
        <Flex
          direction={{ base: "column", lg: "row" }}
          align={{ base: "stretch", lg: "center" }}
          gap={{ base: 8, lg: 12 }}
          p={{ base: 6, md: 10, lg: 12 }}
          bg={NAVY}
          color="white"
          borderRadius="3xl"
          boxShadow="0 12px 32px rgba(9, 28, 48, 0.18)"
        >
          <Flex direction="column" gap={3.5} flex={1} minW={0}>
            <Flex align="center" gap={2.5} color={SOFT_BLUE} fontSize="xs" fontWeight="700" letterSpacing="wider" textTransform="uppercase">
              <LiveDot />
              {t("sandbox.banner.etiqueta")}
            </Flex>
            <Text m={0} fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" lineHeight="1.2">
              {t("sandbox.banner.titulo")}
            </Text>
            <Text m={0} fontSize={{ base: "md", md: "lg" }} color="#c9d3e3" lineHeight="1.6">
              {t("sandbox.banner.texto")}
            </Text>
            <Button
              as={RouterLink}
              to="/sandbox"
              mt={3.5}
              alignSelf="flex-start"
              h="3.25rem"
              px={6}
              borderRadius="full"
              bg={ACCENT}
              color="white"
              fontWeight="700"
              rightIcon={<LuArrowRight />}
              _hover={{ bg: "#1d4ed8" }}
            >
              {t("sandbox.banner.boton")}
            </Button>
          </Flex>

          <AgentPreview inView={inView} />
        </Flex>
      </motion.div>
    </Box>
  );
}
