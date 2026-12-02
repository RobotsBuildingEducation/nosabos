import { Component } from "react";
import { Box, Button, Text, VStack } from "@chakra-ui/react";
import { appUpdateCoordinator } from "../pwa/appUpdateCoordinator";
import { isChunkLoadError } from "../pwa/staleAssetRecovery";

/**
 * Lightweight local error boundary for lazy-loaded feature surfaces (tabs,
 * drawers, modals). Prevents a transient chunk failure from tearing down the
 * entire App shell while still delegating stale-asset chunk errors to the
 * PWA update coordinator.
 */
export default class FeatureErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
    this.handleRetry = this.handleRetry.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("[FeatureErrorBoundary] Feature failed to load:", error);
    if (isChunkLoadError(error) && typeof navigator !== "undefined" && navigator.onLine) {
      appUpdateCoordinator
        .checkForUpdate({ force: true, reason: "chunk_error" })
        .catch(() => {});
    }
  }

  handleRetry() {
    const error = this.state.error;
    if (isChunkLoadError(error) && typeof window !== "undefined") {
      // Activates a waiting update when there is one; a bare reload would
      // keep serving the stale shell that references the missing chunk.
      void appUpdateCoordinator.recoverFromChunkError();
      return;
    }
    this.setState({ error: null });
    this.props.onRetry?.();
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    if (typeof this.props.fallback === "function") {
      return this.props.fallback({
        error: this.state.error,
        retry: this.handleRetry,
      });
    }

    return (
      <Box py={8} px={4} textAlign="center">
        <VStack spacing={3}>
          <Text fontSize="sm" color="var(--app-text-muted)">
            {isChunkLoadError(this.state.error)
              ? "This section needs a quick reload to finish updating."
              : "Something went wrong loading this section."}
          </Text>
          <Button size="sm" colorScheme="teal" onClick={this.handleRetry}>
            {isChunkLoadError(this.state.error) ? "Reload" : "Try again"}
          </Button>
        </VStack>
      </Box>
    );
  }
}
