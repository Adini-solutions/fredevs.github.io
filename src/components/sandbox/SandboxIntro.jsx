import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LuRotateCcw } from "react-icons/lu";
import { Eyebrow } from "./SandboxPrimitives";
import { C, EASE } from "./sandboxUi";

export default function SandboxIntro({ messagesLeft, total, onReset, resetDisabled }) {
  const { t } = useTranslation();
  const remaining = messagesLeft ?? total;
  const percent = total ? (remaining / total) * 100 : 100;

  return (
    <Flex
      as={motion.div}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      maxW="1376px"
      mx="auto"
      px={{ base: 4, md: 8 }}
      pt={{ base: 6, md: 8 }}
      pb={{ base: 5, md: 6 }}
      gap={6}
      wrap="wrap"
      align="flex-end"
      justify="space-between"
    >
      <Box maxW="760px">
        <Eyebrow mb={2}>{t("sandbox.intro.eyebrow")}</Eyebrow>
        <Text as="h1" m={0} mb={2} fontSize={{ base: "2xl", md: "4xl" }} fontWeight="800" lineHeight="1.15" color={C.navy}>
          {t("sandbox.intro.titulo")}
        </Text>
        <Text m={0} color={C.text} fontSize={{ base: "md", md: "lg" }}>
          {t("sandbox.intro.texto")}
        </Text>
      </Box>

      <Flex align="center" gap={4} bg="white" border="1px solid" borderColor={C.border} borderRadius="xl" pl={4} pr={2} py={2}>
        <Box minW="170px">
          <Flex justify="space-between" gap={3} fontSize="sm" mb={1.5}>
            <Text m={0} color={C.muted}>{t("sandbox.intro.mensajes")}</Text>
            <Text m={0} fontWeight="700" color={C.navy}>{t("sandbox.intro.restantes", { restantes: remaining, total })}</Text>
          </Flex>
          <Box h="6px" borderRadius="full" bg="#e5e9f2" overflow="hidden">
            <motion.div
              style={{ height: 6, background: C.accent, borderRadius: 999 }}
              initial={false}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.5, ease: EASE }}
            />
          </Box>
        </Box>
        <Button
          onClick={onReset}
          isDisabled={resetDisabled}
          leftIcon={<LuRotateCcw />}
          variant="outline"
          borderColor={C.border}
          color={C.navy}
          size="md"
          h="44px"
          fontSize="sm"
        >
          {t("sandbox.intro.reiniciar")}
        </Button>
      </Flex>
    </Flex>
  );
}
