import { IconButton, Spinner } from "@chakra-ui/react";
import { RiMicLine } from "../paperIcons";
import { oneColor } from "../paperIcons/tone";
import { useThemeStore } from "../useThemeStore";
import VoiceWaveIcon from "./VoiceWaveIcon";

export default function CardMicButton({
  speech,
  onClick,
  recordLabel,
  stopLabel,
  connectingLabel,
  evaluatingLabel,
  isDisabled = false,
  size = "lg",
}) {
  const light = useThemeStore((state) => state.themeMode === "light");
  const { isConnecting, isRecording, isEvaluating, supportsSpeech, stream } = speech;
  const label = isConnecting ? connectingLabel
    : isEvaluating ? evaluatingLabel
    : isRecording ? stopLabel : recordLabel;

  return (
    <IconButton
      type="button"
      size={size}
      flexShrink={0}
      p={0}
      aria-label={label}
      title={label}
      variant="outline"
      sx={oneColor}
      color={light ? "#404040" : "#ffffff"}
      icon={
        isConnecting || isEvaluating ? <Spinner size="xs" thickness="2px" color="currentColor" />
          : isRecording ? <VoiceWaveIcon stream={stream} size={20} />
          : <RiMicLine size={20} />
      }
      onClick={onClick}
      isDisabled={isDisabled || !supportsSpeech || isConnecting || isEvaluating}
    />
  );
}
