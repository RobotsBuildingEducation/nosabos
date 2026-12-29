import { Component } from "react";
import { Box, Button, Text, VStack } from "@chakra-ui/react";
import { appUpdateCoordinator } from "../pwa/appUpdateCoordinator";
import { isChunkLoadError } from "../pwa/staleAssetRecovery";
import { recordCrashlyticsError } from "../firebaseResources/crashlytics.js";
import { getUpdateCopy } from "../pwa/updateCopy.js";
import { detectInitialLanguage } from "../utils/initialLanguage.js";

/**
 * Lightweight local error boundary for lazy-loaded feature surfaces (tabs,
 * drawers, modals). Prevents a transient chunk failure from tearing down the
 * entire App shell while still delegating stale-asset chunk errors to the
 * PWA update coordinator.
 */
export default class FeatureErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, isRecovering: false };
    this.handleRetry = this.handleRetry.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[FeatureErrorBoundary] Feature failed to load:", error);
    const chunkError = isChunkLoadError(error);
    void recordCrashlyticsError(error, {
      error_boundary: "FeatureErrorBoundary",
      is_chunk_load_error: chunkError,
      pathname: typeof window !== "undefined" ? window.location.pathname : "",
      component_stack: errorInfo?.componentStack
        ? String(errorInfo.componentStack).slice(0, 1000)
        : undefined,
    });
    if (chunkError && typeof navigator !== "undefined" && navigator.onLine) {
      appUpdateCoordinator
        .checkForUpdate({ force: true, reason: "chunk_error" })
        .catch(() => {});
    }
  }

  componentWillUnmount() {
    this.unsubscribeCoordinator?.();
  }

  handleRetry() {
    const error = this.state.error;
    if (isChunkLoadError(error) && typeof window !== "undefined") {
      // Switches to the new version; a bare reload would keep serving the
      // stale shell that references the missing chunk.
      this.setState({ isRecovering: true });
      void appUpdateCoordinator.recoverFromChunkError();
      // Ends in a reload into the new version. If that fails, free the button.
      this.unsubscribeCoordinator ??= appUpdateCoordinator.subscribe(({ uiState }) => {
        if (uiState === "error") this.setState({ isRecovering: false });
      });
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

    const isChunkError = isChunkLoadError(this.state.error);
    const copy = getUpdateCopy(detectInitialLanguage());

    return (
      <Box py={8} px={4} textAlign="center">
        <VStack spacing={3}>
          <Text fontSize="sm" color="var(--app-text-muted)">
            {isChunkError
              ? copy.section
              : "Something went wrong loading this section."}
          </Text>
          <Button
            size="sm"
            colorScheme="teal"
            onClick={this.handleRetry}
            isLoading={isChunkError && this.state.isRecovering}
            loadingText={copy.updating}
          >
            {isChunkError ? copy.updateApp : "Try again"}
          </Button>
        </VStack>
      </Box>
    );
  }
}
