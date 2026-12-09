import { Box, Flex, Text } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { C, EASE } from "./sandboxUi";

const SCROLLBAR_THUMB = "#c9d2e3";
const THIN_SCROLLBARS = {
  "& *": { scrollbarWidth: "thin", scrollbarColor: `${SCROLLBAR_THUMB} transparent` },
  "& *::-webkit-scrollbar": { width: "6px", height: "6px" },
  "& *::-webkit-scrollbar-track": { background: "transparent" },
  "& *::-webkit-scrollbar-thumb": { background: SCROLLBAR_THUMB, borderRadius: "999px" },
};

export function Panel({ label, children, ...props }) {
  return (
    <Flex
      as="section"
      aria-label={label}
      direction="column"
      bg="white"
      border="1px solid"
      borderColor={C.border}
      borderRadius="2xl"
      overflow="hidden"
      minW={0}
      boxShadow="sm"
      sx={THIN_SCROLLBARS}
      {...props}
    >
      {children}
    </Flex>
  );
}

export function PanelHeader({ title, children }) {
  return (
    <Flex align="center" justify="space-between" gap={3} px={5} minH="56px" borderBottom="1px solid" borderColor={C.line}>
      <Text as="h2" m={0} fontSize="md" fontWeight="700" color={C.navy}>
        {title}
      </Text>
      {children}
    </Flex>
  );
}

export function Tag({ bg = "#f0f2f7", color = C.text, icon: Icon, children, ...props }) {
  return (
    <Flex
      as="span"
      display="inline-flex"
      align="center"
      gap={1.5}
      fontSize="xs"
      fontWeight="600"
      px={2.5}
      py={0.5}
      borderRadius="full"
      bg={bg}
      color={color}
      whiteSpace="nowrap"
      transition="background-color 0.3s ease, color 0.3s ease"
      {...props}
    >
      {Icon && <Box as={Icon} boxSize="13px" flexShrink={0} />}
      {children}
    </Flex>
  );
}

export function Eyebrow({ children, ...props }) {
  return (
    <Text m={0} fontSize="xs" fontWeight="700" letterSpacing="wider" textTransform="uppercase" color={C.muted} {...props}>
      {children}
    </Text>
  );
}

export function Appear({ children, delay = 0, y = 10, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.35, ease: EASE, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function TypingDots() {
  return (
    <Flex as="span" display="inline-flex" gap="3px" align="center" aria-hidden>
      {[0, 1, 2].map((dot) => (
        <motion.span
          key={dot}
          style={{ width: 5, height: 5, borderRadius: 999, background: C.accent, display: "inline-block" }}
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: dot * 0.18 }}
        />
      ))}
    </Flex>
  );
}
