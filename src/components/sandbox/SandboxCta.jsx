import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaWhatsapp } from "react-icons/fa";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useWhatsAppUrl } from "../../utils/whatsapp";
import { trackSandboxLead } from "../../utils/analytics";
import { C, EASE } from "./sandboxUi";

export function CtaButtons({ trigger, tone = "light", size = "md" }) {
  const { t } = useTranslation();
  const whatsAppUrl = useWhatsAppUrl();
  const onDark = tone === "dark";
  return (
    <Flex gap={3} wrap="wrap">
      <Button
        as="a"
        href={whatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackSandboxLead("whatsapp", trigger)}
        leftIcon={<FaWhatsapp />}
        bg={C.accent}
        color="white"
        _hover={{ bg: C.accentDark }}
        size={size}
        h="44px"
      >
        {t("sandbox.cta.whatsapp")}
      </Button>
      <Button
        as={RouterLink}
        to="/#contacto"
        onClick={() => trackSandboxLead("formulario", trigger)}
        variant="outline"
        color={onDark ? "white" : C.navy}
        borderColor={onDark ? "#5b6b82" : C.border}
        _hover={{ bg: onDark ? "whiteAlpha.100" : C.ground }}
        size={size}
        h="44px"
      >
        {t("sandbox.cta.datos")}
      </Button>
    </Flex>
  );
}

export default function SandboxCta() {
  const { t } = useTranslation();
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.3 });
  return (
    <Box ref={ref} maxW="1376px" mx="auto" px={{ base: 4, md: 8 }} pt={6} pb={12}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, ease: EASE }}>
        <Flex bg={C.navy} color="white" borderRadius="2xl" px={{ base: 6, md: 8 }} py={7} gap={5} wrap="wrap" align="center" justify="space-between">
          <Box>
            <Text m={0} fontSize={{ base: "xl", md: "2xl" }} fontWeight="700">
              {t("sandbox.cta.titulo")}
            </Text>
            <Text m={0} mt={1} color="#c9d3e3">
              {t("sandbox.cta.texto")}
            </Text>
          </Box>
          <CtaButtons trigger="banda" tone="dark" />
        </Flex>
      </motion.div>
    </Box>
  );
}
