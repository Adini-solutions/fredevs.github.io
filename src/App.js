import { useEffect } from "react";
import { ChakraProvider } from "@chakra-ui/react";
import theme from "./utils/theme.js";
import Navigation from "./navigation/Navigation.jsx";
import { HelmetProvider } from "react-helmet-async";

export default function App() {
  useEffect(() => {
    import("./utils/analytics.js")
      .then(({ startProductAnalytics }) => startProductAnalytics())
      .catch(() => {});
  }, []);

  return (
    <HelmetProvider>
      <ChakraProvider theme={theme}>
        <Navigation />
      </ChakraProvider>
    </HelmetProvider>
  );
}
