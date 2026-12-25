import React from "react";
import { Box, Center, HStack, Text } from "@chakra-ui/react";

// One plain section on a Guest Pass card: an icon, a title and what it means.
export default function GuestPassInfoRow({ icon, color, title, body, children }) {
  return (
    <Box
      bg="var(--app-surface-muted)"
      borderRadius="20px"
      px={3.5}
      py={3}
      sx={{ "@media (max-height: 860px)": { paddingBlock: "8px" } }}
    >
      <HStack spacing={3.5} align="center">
        <Center
          boxSize="40px"
          flexShrink={0}
          borderRadius="14px"
          bg={color}
          color="white"
        >
          {React.createElement(icon, { size: 20, "aria-hidden": true })}
        </Center>
        <Box minW={0}>
          <Text fontWeight="bold" lineHeight="1.3">
            {title}
          </Text>
          <Text
            fontSize="sm"
            lineHeight="1.4"
            color="var(--app-text-secondary)"
            sx={{ textWrap: "pretty" }}
          >
            {body}
          </Text>
        </Box>
      </HStack>
      {children}
    </Box>
  );
}
