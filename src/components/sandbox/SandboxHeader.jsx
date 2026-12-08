import { Box, Flex, Image, Link } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuArrowLeft } from "react-icons/lu";
import { Eyebrow } from "./SandboxPrimitives";
import { C } from "./sandboxUi";

export default function SandboxHeader() {
  const { t } = useTranslation();
  return (
    <Box as="header" w="100%" maxW="1376px" mx="auto" px={{ base: 4, md: 8 }} pt={2}>
      <Flex align="center" justify="space-between" gap={4} minH="44px">
        <Flex align="center" gap={3} minW={0}>
          <RouterLink to="/" aria-label="Adini">
            <Image src="/assets/brand/adini-logotipo-purple.svg" alt="Adini" h="22px" />
          </RouterLink>
          <Box display={{ base: "none", md: "block" }} w="1px" h="18px" bg={C.border} />
          <Eyebrow display={{ base: "none", md: "block" }}>{t("sandbox.intro.eyebrow")}</Eyebrow>
        </Flex>
        <Link
          as={RouterLink}
          to="/ia"
          display="inline-flex"
          alignItems="center"
          gap={1.5}
          minH="44px"
          fontSize="sm"
          color={C.muted}
          _hover={{ color: C.navy, textDecoration: "none" }}
        >
          <LuArrowLeft />
          {t("sandbox.header.volver")}
        </Link>
      </Flex>
    </Box>
  );
}
