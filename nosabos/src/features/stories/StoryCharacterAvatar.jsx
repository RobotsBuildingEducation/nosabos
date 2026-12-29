import React from "react";
import { Box, Center } from "@chakra-ui/react";
import { characterImagesMap } from "../../components/RandomCharacter";
import {
  getStoryCharacterPortraitId,
  getUserPetType,
  isUserCharacter,
} from "./storyCharacters";
import PaperPet from "../../components/paperPet/PaperPet";

export default function StoryCharacterAvatar({
  name,
  user = null,
  size = "40px",
  isSpeaking = false,
  accentColor = "teal.400",
  showIndicator = false,
  indicatorIcon = null,
  borderRadius = "full",
  portraitId: explicitPortraitId = null,
  userLabel = "YOU",
  ...rest
}) {
  const isUser = isUserCharacter(name, user);
  const petType = isUser ? getUserPetType(user) : null;
  const portraitId =
    explicitPortraitId || getStoryCharacterPortraitId(name, user);
  const portraitImg = characterImagesMap[portraitId] || characterImagesMap["35"];

  return (
    <Box
      position="relative"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      flexShrink={0}
      {...rest}
    >
      <Box
        w={size}
        h={size}
        borderRadius={borderRadius}
        overflow="hidden"
        border="2.5px solid"
        borderColor={
          isSpeaking
            ? accentColor
            : "var(--app-border-strong, rgba(255, 255, 255, 0.2))"
        }
        boxShadow={
          isSpeaking
            ? `0 0 14px ${
                accentColor === "purple.400"
                  ? "rgba(168, 85, 247, 0.45)"
                  : "rgba(45, 212, 191, 0.45)"
              }`
            : "0 2px 4px rgba(0, 0, 0, 0.15)"
        }
        bg={isUser ? "rgba(45, 212, 191, 0.14)" : "var(--app-surface-elevated, #1a202c)"}
        transition="all 0.25s cubic-bezier(0.4, 0, 0.2, 1)"
      >
        {isUser ? (
          <PaperPet petType={petType} still={!isSpeaking} close size="100%" label={`${petType} pet avatar`} />
        ) : (
          <>
            <Box
              as="img"
              src={portraitImg}
              alt={name || "Character"}
              w="100%"
              h="100%"
              objectFit="cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const fb = e.currentTarget.nextElementSibling;
                if (fb) fb.style.display = "flex";
              }}
            />
            <Center
              display="none"
              w="100%"
              h="100%"
              bg="teal.700"
              color="white"
              fontWeight="bold"
              fontSize="sm"
            >
              {(name || "?")[0]?.toUpperCase()}
            </Center>
          </>
        )}
      </Box>
      {showIndicator && indicatorIcon && (
        <Center
          position="absolute"
          bottom="-2px"
          right="-2px"
          bg={isSpeaking ? accentColor : "var(--app-surface, #1e293b)"}
          color={isSpeaking ? "white" : "var(--app-text-secondary, #94a3b8)"}
          rounded="full"
          p={1}
          boxShadow="sm"
          border="2px solid"
          borderColor="var(--app-surface, #1e293b)"
          fontSize="xs"
        >
          {indicatorIcon}
        </Center>
      )}
      {isUser && (
        <Box
          position="absolute"
          top="-4px"
          left="50%"
          transform="translateX(-50%)"
          bg="teal.500"
          color="white"
          fontSize="9px"
          fontWeight="bold"
          px={1.5}
          py={0.2}
          rounded="full"
          letterSpacing="0.04em"
          boxShadow="xs"
          pointerEvents="none"
          whiteSpace="nowrap"
        >
          {userLabel || "YOU"}
        </Box>
      )}
    </Box>
  );
}
