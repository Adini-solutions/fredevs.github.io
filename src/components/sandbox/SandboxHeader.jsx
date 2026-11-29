import { Box, Flex, Image, Link, Text } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuArrowLeft } from "react-icons/lu";
import { C } from "./sandboxUi";

export default function SandboxHeader() {
  const { t } = useTranslation();
  return (
    <Box as="header" bg={C.navy} color="white">
      <Flex maxW="1376px" mx="auto" px={{ base: 4, md: 8 }} py={3} align="center" justify="space-between" gap={4} wrap="wrap">
        <Flex align="center" gap={3.5}>
          <RouterLink to="/" aria-label="Adini">
            <Image src="/assets/brand/adini-logotipo-white.svg" alt="Adini" h="26px" />
          </RouterLink>
          <Box w="1px" h="22px" bg="#33465c" />
          <Text m={0} fontSize="sm" color="#c9d3e3">
            {t("sandbox.header.etiqueta")}
          </Text>
        </Flex>
        <Link
          as={RouterLink}
          to="/ia"
          display="inline-flex"
          alignItems="center"
          gap={1.5}
          minH="44px"
          fontSize="sm"
          color="#c9d3e3"
          _hover={{ color: "white", textDecoration: "none" }}
        >
          <LuArrowLeft />
          {t("sandbox.header.volver")}
        </Link>
      </Flex>
    </Box>
  );
}
