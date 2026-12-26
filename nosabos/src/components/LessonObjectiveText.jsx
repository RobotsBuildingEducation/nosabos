import { Box, Text } from "@chakra-ui/react";

/**
 * One lesson objective: what the learner will do, in their own language, and
 * a short example of it in the language they practice.
 */
export default function LessonObjectiveText({
  label,
  example = "",
  targetLang,
  ...textProps
}) {
  return (
    <Box minW={0}>
      <Text fontSize="sm" lineHeight="1.45" {...textProps}>
        {label}
      </Text>
      {example ? (
        <Text fontSize="xs" lineHeight="1.45" mt={0.5} opacity={0.8} {...textProps}>
          {/* bdi keeps the example readable inside an Arabic page. */}
          <bdi lang={targetLang}>{example}</bdi>
        </Text>
      ) : null}
    </Box>
  );
}
