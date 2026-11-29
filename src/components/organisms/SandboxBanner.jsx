import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router-dom";
import { LuArrowRight, LuBookOpen, LuFileText, LuSparkles, LuUserCheck, LuWrench } from "react-icons/lu";

const NAVY = "#091c30";
const ACCENT = "#2563eb";
const LAYER_ICONS = [LuBookOpen, LuFileText, LuWrench, LuUserCheck];

export default function SandboxBanner({ origin }) {
  const { t } = useTranslation();
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.2 });

  return (
    <Box ref={ref} maxW="1200px" mx="auto" px={{ base: 5, md: 12, xl: 20 }} mt={{ base: 14, md: 20 }}>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, ease: "easeOut" }}>
        <Flex
          direction={{ base: "column", md: "row" }}
          align={{ base: "flex-start", md: "center" }}
          gap={{ base: 6, md: 10 }}
          p={{ base: 6, md: 10 }}
          bg={NAVY}
          color="white"
          borderRadius="2xl"
          boxShadow="md"
          overflow="hidden"
        >
          <Flex gap={2} flexShrink={0}>
            {LAYER_ICONS.map((Icon, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 8 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.4, ease: "easeOut", delay: 0.25 + index * 0.1 }}
              >
                <Flex w="44px" h="44px" borderRadius="xl" bg="whiteAlpha.100" border="1px solid" borderColor="whiteAlpha.200" align="center" justify="center">
                  <Box as={Icon} boxSize="20px" color="#9ec0ff" />
                </Flex>
              </motion.div>
            ))}
          </Flex>

          <Box flex={1}>
            <Flex align="center" gap={2} color="#9ec0ff" fontSize="xs" fontWeight="700" letterSpacing="wider" textTransform="uppercase">
              <Box as={LuSparkles} boxSize={4} />
              {t("sandbox.banner.etiqueta")}
            </Flex>
            <Text m={0} mt={2} fontSize={{ base: "xl", md: "2xl" }} fontWeight="800" lineHeight="1.25">
              {t("sandbox.banner.titulo")}
            </Text>
            <Text m={0} mt={2} color="#c9d3e3" lineHeight="1.6">
              {t("sandbox.banner.texto")}
            </Text>
          </Box>

          <Button
            as={RouterLink}
            to="/sandbox"
            onClick={() => window.gtag?.("event", "sandbox_banner_click", { origin })}
            flexShrink={0}
            h="3rem"
            px={6}
            borderRadius="full"
            bg={ACCENT}
            color="white"
            rightIcon={<LuArrowRight />}
            _hover={{ bg: "#1d4ed8" }}
          >
            {t("sandbox.banner.boton")}
          </Button>
        </Flex>
      </motion.div>
    </Box>
  );
}
