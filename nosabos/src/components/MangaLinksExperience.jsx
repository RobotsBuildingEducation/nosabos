import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Container,
  Heading,
  HStack,
  Text,
  VStack,
} from "@chakra-ui/react";
import { FaInstagram, FaLinkedinIn } from "react-icons/fa";
import { SiPatreon } from "react-icons/si";
import GmailIcon from "./GmailIcon";
import { LuArrowUpRight, LuPencilLine } from "react-icons/lu";
import { keyframes } from "@emotion/react";
import RandomCharacter from "./RandomCharacter";

const NahuaStoryArt = lazy(() => import("./NahuaStoryArt.jsx"));

const toolbarEntrance = keyframes`
  0% { opacity: 0; transform: translate3d(54px, -54px, 0) scale(0.72) rotate(7deg); }
  58% { opacity: 1; transform: translate3d(-7px, 8px, 0) scale(1.06) rotate(-1.5deg); }
  78% { transform: translate3d(3px, -3px, 0) scale(0.985) rotate(0.6deg); }
  100% { opacity: 1; transform: none; }
`;

const heroPanelEntrance = keyframes`
  0% {
    opacity: 0;
    transform: translate3d(-9%, 2%, 0) scale(0.94) rotate(-1.2deg);
  }
  46% {
    opacity: 1;
    transform: translate3d(1.4%, -0.6%, 0) scale(1.018) rotate(0.35deg);
  }
  72% { transform: translate3d(-0.45%, 0.2%, 0) scale(0.994) rotate(-0.12deg); }
  100% {
    opacity: 1;
    transform: none;
  }
`;

const impactFlash = keyframes`
  0%, 18% { opacity: 0; transform: translate3d(-135%, 0, 0) skewX(-12deg); }
  38% { opacity: 0.72; }
  72%, 100% { opacity: 0; transform: translate3d(135%, 0, 0) skewX(-12deg); }
`;

const sfxEntrance = keyframes`
  0% { opacity: 0; transform: scale3d(2.25, 2.25, 1) rotate(-18deg); }
  50% { opacity: 0.72; transform: scale3d(0.88, 0.88, 1) rotate(3deg); }
  72% { transform: scale3d(1.08, 1.08, 1) rotate(-1.5deg); }
  100% { opacity: 1; transform: none; }
`;

const portraitEntrance = keyframes`
  0% { opacity: 0; transform: translate3d(0, 34%, 0) scale(0.72) rotate(-6deg); }
  54% { opacity: 1; transform: translate3d(0, -4%, 0) scale(1.075) rotate(2deg); }
  72% { transform: translate3d(0, 2%, 0) scale(0.975) rotate(-0.8deg); }
  86% { transform: translate3d(0, -1%, 0) scale(1.018) rotate(0.35deg); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1) rotate(0deg); }
`;

const portraitIdle = keyframes`
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  48% { transform: translate3d(0, -7px, 0) rotate(0.7deg); }
  54% { transform: translate3d(0, -7px, 0) rotate(-0.35deg); }
`;

const bubbleEntrance = keyframes`
  0% { opacity: 0; transform: translate3d(-50%, 54px, 0) scale(0.56) rotate(-8.5deg); }
  56% { opacity: 1; transform: translate3d(-50%, -9px, 0) scale(1.075) rotate(0.3deg); }
  76% { transform: translate3d(-50%, 4px, 0) scale(0.975) rotate(-2.2deg); }
  100% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1) rotate(-1.5deg); }
`;

const sidePanelEntrance = keyframes`
  0% { opacity: 0; transform: translate3d(82px, 0, 0) scale(0.93) rotate(2.5deg); }
  62% { opacity: 1; transform: translate3d(-8px, 0, 0) scale(1.025) rotate(-0.7deg); }
  82% { transform: translate3d(3px, 0, 0) scale(0.99) rotate(0.25deg); }
  100% { opacity: 1; transform: none; }
`;

const focusBlockEntrance = keyframes`
  0% { opacity: 0; transform: translate3d(58px, 0, 0); }
  66% { opacity: 1; transform: translate3d(-5px, 0, 0); }
  100% { opacity: 1; transform: none; }
`;

const sloganEntrance = keyframes`
  0% { opacity: 0; transform: translate3d(72px, 72px, 0) scale(0.84) rotate(5deg); }
  60% { opacity: 1; transform: translate3d(-7px, -6px, 0) scale(1.045) rotate(-1.2deg); }
  82% { transform: translate3d(3px, 2px, 0) scale(0.985) rotate(0.35deg); }
  100% { opacity: 1; transform: none; }
`;

const ruleEntrance = keyframes`
  0% { opacity: 0; transform: scaleX(0); }
  68% { opacity: 1; transform: scaleX(1.04); }
  100% { opacity: 1; transform: none; }
`;

const radialLinesEntrance = keyframes`
  0% {
    opacity: 0;
    transform: scale3d(0.28, 0.28, 1) rotate(-7deg);
  }
  100% {
    opacity: 1;
    transform: none;
  }
`;

const speedLinesEntrance = keyframes`
  0% {
    opacity: 0;
    transform: translate3d(var(--emotion-start-x, -18%), 0, 0) skewX(-8deg);
  }
  62% {
    opacity: 1;
    transform: translate3d(var(--emotion-overshoot-x, 2.5%), 0, 0) skewX(1deg);
  }
  100% {
    opacity: 1;
    transform: none;
  }
`;

const perspectiveLinesEntrance = keyframes`
  0% {
    opacity: 0;
    transform: translate3d(0, 18%, 0) scale3d(0.72, 0.72, 1);
  }
  64% {
    opacity: 1;
    transform: translate3d(0, -2%, 0) scale3d(1.045, 1.045, 1);
  }
  100% {
    opacity: 1;
    transform: none;
  }
`;

const shockwaveEntrance = keyframes`
  0% { opacity: 0; transform: scale3d(0.32, 0.32, 1); }
  55% { opacity: 1; transform: scale3d(1.11, 1.11, 1); }
  76% { transform: scale3d(0.97, 0.97, 1); }
  100% { opacity: 1; transform: none; }
`;

const auraLinesEntrance = keyframes`
  0% {
    opacity: 0;
    transform: translate3d(0, 22%, 0) scaleY(0.48);
  }
  60% {
    opacity: 1;
    transform: translate3d(0, -3%, 0) scaleY(1.06);
  }
  80% { transform: translate3d(0, 1%, 0) scaleY(0.985); }
  100% {
    opacity: 1;
    transform: none;
  }
`;

const reducedHeroMotion = {
  "@media (prefers-reduced-motion: reduce)": {
    animation: "none !important",
    opacity: "1 !important",
    transform: "none !important",
    translate: "none !important",
    scale: "1 !important",
    rotate: "none !important",
    clipPath: "none !important",
    filter: "none !important",
  },
};

function useReveal(threshold = 0.14) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      setSettled(true);
      return undefined;
    }
    let timer;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
          timer = window.setTimeout(() => setSettled(true), 1100);
        }
      },
      { threshold, rootMargin: "0px 0px -7%" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [threshold]);

  return [ref, visible, settled];
}

function Screentone({ ink, opacity = 0.12, size = "14px" }) {
  return (
    <Box
      position="absolute"
      inset={0}
      pointerEvents="none"
      aria-hidden="true"
      opacity={opacity}
      bgImage={`radial-gradient(circle, ${ink} 1.1px, transparent 1.2px)`}
      bgSize={`${size} ${size}`}
    />
  );
}

function MangaRule({ ink, accent, reverse = false, animate = false }) {
  return (
    <HStack
      w="100%"
      spacing={2}
      direction={reverse ? "row-reverse" : "row"}
      transformOrigin={reverse ? "right center" : "left center"}
      animation={
        animate
          ? `${ruleEntrance} 720ms cubic-bezier(.16,.84,.22,1) 1.05s both`
          : undefined
      }
      sx={animate ? reducedHeroMotion : undefined}
    >
      <Box h="3px" flex="1" bg={ink} />
      <Box h="7px" w={{ base: "42px", md: "72px" }} bg={accent} />
      <Box h="3px" w={{ base: "16px", md: "28px" }} bg={ink} />
    </HStack>
  );
}

function Portrait({ randomCharacterKey, close = false, filter }) {
  return (
    <Box
      aria-hidden={close ? "true" : undefined}
      filter={filter}
      transform={
        close
          ? { base: "translateY(28%) scale(2.7)", md: "translateY(30%) scale(3.2)" }
          : {
              base: "translateY(12%) scale(0.9)",
              sm: "translateY(32%) scale(1.25)",
              md: "translateY(56%) scale(2.1)",
              lg: "translateY(36%) scale(2.1)",
            }
      }
      transformOrigin="center bottom"
      sx={
        close
          ? undefined
          : {
              "@media screen and (min-width: 390px) and (max-width: 479px)": {
                transform: "translateY(18%) scale(1.08)",
              },
            }
      }
    >
      <RandomCharacter
        notSoRandomCharacter={randomCharacterKey}
        width="190px"
        containerHeight={240}
        animate={false}
        priority={!close}
      />
    </Box>
  );
}

function MangaToolbar({
  isLightTheme,
  ink,
  accent,
  languageControl,
  themeControl,
  onSocialClick,
  animate = true,
}) {
  const socialItems = [
    {
      label: "Gmail",
      icon: <GmailIcon size={16} />,
      bg: isLightTheme ? "#ffffff" : "#17171a",
      url: "mailto:sheilfer@robotsbuildingeducation.com",
    },
    {
      label: "Instagram",
      icon: <FaInstagram size={19} />,
      bg: "radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 62%, #285AEB 92%)",
      url: "https://www.instagram.com/sheilfer",
    },
    {
      label: "LinkedIn",
      icon: <FaLinkedinIn size={16} />,
      bg: "#0A66C2",
      url: "https://www.linkedin.com/in/sheilfer",
    },
    {
      label: "Patreon",
      icon: <SiPatreon size={15} />,
      bg: "#111111",
      url: "https://subscribe.piyali.app/membership",
    },
  ];

  return (
    <HStack
      as="nav"
      aria-label="Page controls"
      position="absolute"
      top={{ base: 3, md: 5 }}
      right={{ base: 3, md: 6 }}
      zIndex={90}
      spacing={{ base: 3, md: 2.5 }}
      dir="ltr"
      px={{ base: 2, md: 2.5 }}
      py={{ base: 2, md: 2.5 }}
      bg={isLightTheme ? "rgba(255,252,244,0.96)" : "rgba(12,12,15,0.96)"}
      border="2px solid"
      borderColor={ink}
      boxShadow={`4px 5px 0 ${ink}`}
      animation={
        animate
          ? `${toolbarEntrance} 820ms cubic-bezier(.16,.88,.24,1.18) 520ms both`
          : undefined
      }
      willChange={animate ? "transform, opacity" : undefined}
      sx={animate ? reducedHeroMotion : undefined}
    >
      {socialItems.map((item) => (
        <Box
          key={item.label}
          as="button"
          type="button"
          aria-label={item.label}
          w={{ base: "34px", md: "36px" }}
          h={{ base: "34px", md: "36px" }}
          display="flex"
          alignItems="center"
          justifyContent="center"
          flexShrink={0}
          overflow="hidden"
          bg={item.bg}
          color="white"
          border={item.label === "Instagram" ? "none" : "1px solid"}
          borderColor={
            item.label === "Instagram"
              ? "transparent"
              : item.label === "Gmail" && isLightTheme
              ? "rgba(0, 0, 0, 0.12)"
              : isLightTheme
              ? "rgba(245, 158, 11, 0.36)"
              : "rgba(147, 197, 253, 0.32)"
          }
          borderRadius="12px"
          transition="transform 150ms ease"
          _hover={{ transform: "translateY(-2px)" }}
          _focusVisible={{ outline: `3px solid ${ink}`, outlineOffset: "2px" }}
          onClick={() => {
            if (onSocialClick) {
              onSocialClick(item.label.toLowerCase(), item.url);
            } else if (item.url?.startsWith("mailto:")) {
              window.location.href = item.url;
            } else {
              window.open(item.url, "_blank", "noopener,noreferrer");
            }
          }}
        >
          {item.icon}
        </Box>
      ))}
      {languageControl}
      {themeControl}
    </HStack>
  );
}

function RadialFocusLines({
  ink,
  opacity = 0.18,
  innerFade = "26%",
  center = "50% 50%",
  animate = false,
  animationDelay = "0ms",
}) {
  return (
    <Box
      position="absolute"
      inset="-10%"
      pointerEvents="none"
      aria-hidden="true"
      opacity={opacity}
    >
      <Box
        position="absolute"
        inset="0"
        transformOrigin={center}
        animation={
          animate
            ? `${radialLinesEntrance} 1320ms cubic-bezier(.2,.68,.22,1) ${animationDelay} both`
            : undefined
        }
        willChange={animate ? "transform, opacity" : undefined}
        style={{ "--radial-focus-center": center }}
        sx={{
          background: `repeating-conic-gradient(
            from 0deg at ${center},
            ${ink} 0deg 1.1deg,
            transparent 1.2deg 4.2deg,
            ${ink} 4.3deg 5.6deg,
            transparent 5.7deg 8.6deg
          )`,
          maskImage: `radial-gradient(ellipse at center, transparent ${innerFade}, black 68%)`,
          WebkitMaskImage: `radial-gradient(ellipse at center, transparent ${innerFade}, black 68%)`,
          ...(animate ? reducedHeroMotion : {}),
        }}
      />
    </Box>
  );
}

function ChapterEmotionLines({
  variant,
  ink,
  opacity = 0.24,
  visible = true,
  animate = false,
  animationDelay = "0ms",
  reverse = false,
}) {
  const isAura = variant === "aura";
  const isSpeed = variant === "speed";
  const isPerspective = variant === "perspective";
  const emotionAnimation = isAura
    ? `${auraLinesEntrance} 880ms cubic-bezier(.16,.88,.22,1.08) ${animationDelay} both`
    : isSpeed
      ? `${speedLinesEntrance} 820ms cubic-bezier(.16,.86,.22,1.04) ${animationDelay} both`
    : isPerspective
      ? `${perspectiveLinesEntrance} 900ms cubic-bezier(.16,.86,.22,1.06) ${animationDelay} both`
      : `${shockwaveEntrance} 860ms cubic-bezier(.16,.88,.24,1.14) ${animationDelay} both`;
  const maskImage = isAura
    ? "linear-gradient(to top, black 4%, black 68%, transparent 100%)"
    : isSpeed
      ? "linear-gradient(90deg, transparent 2%, black 20%, black 82%, transparent 98%)"
    : isPerspective
      ? "linear-gradient(to top, black 6%, black 74%, transparent 100%)"
      : "conic-gradient(from 8deg, black 0deg 24deg, transparent 25deg 36deg, black 37deg 84deg, transparent 85deg 101deg, black 102deg 158deg, transparent 159deg 174deg, black 175deg 232deg, transparent 233deg 250deg, black 251deg 306deg, transparent 307deg 320deg, black 321deg 360deg)";
  const backgroundImage = isAura
    ? `repeating-linear-gradient(
        88deg,
        transparent 0 17px,
        ${ink} 18px 21px,
        transparent 22px 39px,
        ${ink} 40px 41px,
        transparent 42px 63px
      ), repeating-linear-gradient(
        93deg,
        transparent 0 32px,
        ${ink} 33px 35px,
        transparent 36px 71px
      )`
    : isSpeed
      ? `repeating-linear-gradient(
        ${reverse ? "64deg" : "116deg"},
        transparent 0 13px,
        ${ink} 14px 17px,
        transparent 18px 32px,
        ${ink} 33px 34px,
        transparent 35px 49px
      )`
    : isPerspective
      ? `repeating-conic-gradient(
          from -38deg at 50% 108%,
          ${ink} 0deg 1.1deg,
          transparent 1.2deg 8.4deg
        ), repeating-linear-gradient(
          0deg,
          transparent 0 27px,
          ${ink} 28px 30px,
          transparent 31px 54px
        )`
      : `repeating-radial-gradient(
          circle at center,
          transparent 0 34px,
          ${ink} 35px 39px,
          transparent 40px 62px,
          ${ink} 63px 65px,
          transparent 66px 91px
        )`;

  return (
    <Box
      position="absolute"
      inset={isAura ? "-12%" : isSpeed ? "-18%" : isPerspective ? "-12%" : "-28%"}
      pointerEvents="none"
      aria-hidden="true"
      opacity={visible ? opacity : 0}
    >
      <Box
        position="absolute"
        inset="0"
        animation={animate ? emotionAnimation : undefined}
        willChange={animate ? "transform, opacity" : undefined}
        style={
          isSpeed
            ? {
                "--emotion-start-x": reverse ? "18%" : "-18%",
                "--emotion-overshoot-x": reverse ? "-2.5%" : "2.5%",
              }
            : undefined
        }
        sx={{
          backgroundImage,
          maskImage,
          WebkitMaskImage: maskImage,
          ...(animate ? reducedHeroMotion : {}),
        }}
      />
    </Box>
  );
}

function MangaCornerBrackets({ ink, size = 12, stroke = 2.5, offset = 7 }) {
  return (
    <>
      <Box
        position="absolute"
        top={`${offset}px`}
        left={`${offset}px`}
        w={`${size}px`}
        h={`${size}px`}
        borderTop={`${stroke}px solid ${ink}`}
        borderLeft={`${stroke}px solid ${ink}`}
        pointerEvents="none"
        aria-hidden="true"
        zIndex={3}
      />
      <Box
        position="absolute"
        top={`${offset}px`}
        right={`${offset}px`}
        w={`${size}px`}
        h={`${size}px`}
        borderTop={`${stroke}px solid ${ink}`}
        borderRight={`${stroke}px solid ${ink}`}
        pointerEvents="none"
        aria-hidden="true"
        zIndex={3}
      />
      <Box
        position="absolute"
        bottom={`${offset}px`}
        left={`${offset}px`}
        w={`${size}px`}
        h={`${size}px`}
        borderBottom={`${stroke}px solid ${ink}`}
        borderLeft={`${stroke}px solid ${ink}`}
        pointerEvents="none"
        aria-hidden="true"
        zIndex={3}
      />
      <Box
        position="absolute"
        bottom={`${offset}px`}
        right={`${offset}px`}
        w={`${size}px`}
        h={`${size}px`}
        borderBottom={`${stroke}px solid ${ink}`}
        borderRight={`${stroke}px solid ${ink}`}
        pointerEvents="none"
        aria-hidden="true"
        zIndex={3}
      />
    </>
  );
}

// Scripts whose letters join up or need their full width: tight spacing breaks
// them.
const UNTIGHTENED_LANGUAGES = new Set(["ar", "hi", "ja", "zh"]);

function MangaCover({
  heroCopy,
  language,
  translations,
  isLightTheme,
  isRtl,
  directionalTextAlign,
  primaryAccent,
  profilePicture,
  randomCharacterKey,
  welcomeText,
  editProfileText,
  onProfileOpen,
  onAboutOpen,
  onSelectSound,
  animate = true,
}) {
  const headerRef = useRef(null);
  const [coverInView, setCoverInView] = useState(true);

  useEffect(() => {
    const node = headerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setCoverInView(Boolean(entry?.isIntersecting));
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const ink = isLightTheme ? "#17171a" : "#f5f0e8";
  const paper = isLightTheme ? "#fffcf4" : "#0c0c0f";
  const panel = isLightTheme ? "#f3efe5" : "#151519";
  const focusAreas = [
    heroCopy.nahuaStoryFocus || "NAHUATL\nSTORY GAME",
    ...(heroCopy.focusAreas || [
      "LANGUAGE TUTOR",
      "CODING\nTUTOR",
      "DUAL CITIZENSHIP PLANNER",
      "INVESTING & BUSINESS",
    ]),
  ];
  // The tiles are raised buttons like the others on this page: their own
  // outline and a solid shadow down and to the right.
  const tileFace = isLightTheme ? "#ffffff" : "#2b2b32";

  return (
    <Box
      ref={headerRef}
      as="header"
      minH="100svh"
      bg={paper}
      color={ink}
      borderBottom="5px solid"
      borderColor={ink}
      position="relative"
      overflow="hidden"
    >
      <Screentone ink={ink} opacity={isLightTheme ? 0.055 : 0.07} size="18px" />
      <Container
        maxW="container.xl"
        minH="100svh"
        position="relative"
        zIndex={2}
        display="flex"
        flexDirection="column"
        gap={{ base: 14, md: 16 }}
        pt={{ base: "86px", sm: "90px", md: 32, lg: 28 }}
        pb={{ base: 16, md: 18, lg: 12 }}
      >
        <VStack
          align={isRtl ? "flex-end" : "flex-start"}
          textAlign={directionalTextAlign}
          spacing={{ base: 6, md: 6 }}
          position="relative"
          zIndex={3}
          order={2}
          w="100%"
        >
          <MangaRule ink={ink} accent={ink} reverse={isRtl} animate={animate} />

          <Heading
            as="h1"
            w="100%"
            maxW="100%"
            fontFamily="'DM Sans', sans-serif"
            fontSize={{ base: "clamp(2.3rem, 10.6vw, 4.6rem)", md: "clamp(5rem, 7.6vw, 8rem)" }}
            lineHeight="1.02"
            letterSpacing={UNTIGHTENED_LANGUAGES.has(language) ? "normal" : "-0.045em"}
            fontWeight="900"
            color={ink}
            overflowWrap="normal"
            wordBreak="normal"
          >
            <Text as="span" display="block">
              {heroCopy.titleLead}
            </Text>
            {/* A solid caption box: the message reads at a glance. */}
            <Text
              as="span"
              display="inline-block"
              maxW="100%"
              mt="0.14em"
              px="0.16em"
              pt="0.04em"
              pb="0.12em"
              bg={ink}
              color={paper}
            >
              {heroCopy.titleAccent}
            </Text>
          </Heading>

          <Box
            w="100%"
            bg={panel}
            border="2px solid"
            borderColor={ink}
            px={{ base: 4, md: 5 }}
            py={{ base: 3.5, md: 4 }}
            position="relative"
            _before={{
              content: '""',
              position: "absolute",
              top: "-2px",
              bottom: "-2px",
              insetInlineStart: "-2px",
              w: "7px",
              bg: ink,
            }}
          >
            <Text fontFamily="'DM Sans', sans-serif" fontSize={{ base: "md", md: "xl" }} lineHeight="1.55">
              {heroCopy.body}
            </Text>
          </Box>

          <Box
            as="button"
            type="button"
            onClick={onAboutOpen}
            alignSelf={isRtl ? "flex-end" : "flex-start"}
            h="48px"
            px={5}
            display="inline-flex"
            alignItems="center"
            justifyContent="center"
            gap={2}
            bg={isLightTheme ? "#ffffff" : ink}
            color={isLightTheme ? "#17171a" : paper}
            style={{
              backgroundColor: isLightTheme ? "#ffffff" : ink,
              color: isLightTheme ? "#17171a" : paper,
              borderColor: "#000000",
            }}
            border="2px solid #000000"
            borderColor="#000000"
            borderRadius="0"
            boxShadow={isLightTheme ? "4px 5px 0 #000000" : `4px 5px 0 ${ink}`}
            fontFamily="'DM Sans', sans-serif"
            fontWeight="900"
            fontSize="md"
            cursor="pointer"
            transition="all 0.15s ease"
            _hover={{
              bg: isLightTheme ? "#f4f4f5" : ink,
              transform: "translate(-2px, -2px)",
              boxShadow: isLightTheme
                ? "6px 7px 0 #000000"
                : `6px 7px 0 ${ink}`,
            }}
            _active={{
              transform: "translate(2px, 2px)",
              boxShadow: isLightTheme
                ? "2px 2px 0 #000000"
                : `2px 2px 0 ${ink}`,
            }}
          >
            <Text as="span">{translations.about}</Text>
            <LuArrowUpRight size={20} aria-hidden="true" focusable="false" />
          </Box>
        </VStack>

        <Box
          minH={{
            base: "max(560px, calc(100svh - 98px))",
            md: "680px",
            lg: "720px",
          }}
          display="grid"
          gridTemplateColumns={{
            base: "minmax(0, 1fr) clamp(118px, 31vw, 134px)",
            md: "minmax(0, 1fr) 190px",
          }}
          gridTemplateRows={{ base: "1fr 180px", md: "1fr 220px" }}
          gap={{ base: 2, md: 3 }}
          position="relative"
          dir="ltr"
          order={1}
          w="100%"
        >
          <Box
            gridColumn="1"
            gridRow="1 / span 2"
            position="relative"
            overflow="hidden"
            bg={panel}
            border="4px solid"
            borderColor={ink}
            animation={
              animate
                ? `${heroPanelEntrance} 980ms cubic-bezier(.16,.84,.22,1) 80ms both`
                : undefined
            }
            willChange={animate ? "transform, opacity" : undefined}
            sx={animate ? reducedHeroMotion : undefined}
          >
            <Screentone ink={ink} opacity={0.16} size="13px" />
            <RadialFocusLines
              ink={ink}
              opacity={isLightTheme ? 0.16 : 0.24}
              innerFade="18%"
              animate={animate}
              animationDelay="300ms"
            />
            <MangaCornerBrackets ink={ink} size={14} offset={8} stroke={2.5} />
            <Box
              position="absolute"
              inset="0"
              bgImage={`repeating-linear-gradient(116deg, transparent 0 38px, ${ink}14 39px 42px, transparent 43px 62px)`}
              opacity={0.35}
            />
            {animate ? (
              <Box
                position="absolute"
                inset="-25%"
                zIndex={6}
                pointerEvents="none"
                aria-hidden="true"
                bg={`linear-gradient(100deg, transparent 38%, ${
                  isLightTheme
                    ? "rgba(255,255,255,0.88)"
                    : "rgba(245,240,232,0.42)"
                } 49%, transparent 60%)`}
                animation={`${impactFlash} 980ms cubic-bezier(.2,.75,.2,1) 110ms both`}
                willChange="transform, opacity"
                sx={reducedHeroMotion}
              />
            ) : null}
            {/* Hero Entrance SFX Katakana Watermark */}
            <Box
              position="absolute"
              top={{ base: "10%", sm: "8%", md: "3.5%", lg: "4.5%" }}
              left={{ base: "50%", md: "3.5%", lg: "4.5%" }}
              right="auto"
              transform={{
                base: "translateX(-50%) rotate(-5deg)",
                md: "rotate(-10deg) skewX(-4deg)",
              }}
              zIndex={1}
              pointerEvents="none"
              userSelect="none"
              aria-hidden="true"
              w={{ base: "88%", md: "auto" }}
              display="flex"
              justifyContent={{ base: "center", md: "flex-start" }}
              sx={{
                "@media screen and (min-height: 740px) and (max-width: 767px)": {
                  top: "15%",
                },
                "@media screen and (min-height: 830px) and (max-width: 767px)": {
                  top: "18%",
                },
                "@media screen and (min-height: 900px) and (max-width: 767px)": {
                  top: "19.5%",
                },
              }}
            >
              <Text
                fontFamily="'Arial Black', 'Impact', sans-serif"
                fontSize={{
                  base: "clamp(2rem, 9.5vw, 3.4rem)",
                  sm: "clamp(2.8rem, 11vw, 4.4rem)",
                  md: "clamp(5.5rem, 8vw, 8.8rem)",
                }}
                fontWeight="900"
                lineHeight="0.82"
                letterSpacing="-0.04em"
                textAlign={{ base: "center", md: "left" }}
                whiteSpace="nowrap"
                color="transparent"
                animation={
                  animate
                    ? `${sfxEntrance} 760ms cubic-bezier(.18,.9,.24,1.22) 260ms both`
                    : undefined
                }
                willChange={animate ? "transform, opacity" : undefined}
                sx={{
                  WebkitTextStroke: isLightTheme
                    ? "2.5px rgba(23, 23, 26, 0.25)"
                    : "2.5px rgba(245, 240, 232, 0.28)",
                  textShadow: isLightTheme
                    ? "3px 4px 0 rgba(23, 23, 26, 0.07)"
                    : "3px 4px 0 rgba(245, 240, 232, 0.12)",
                  ...(animate ? reducedHeroMotion : {}),
                }}
              >
                バァァン!!
              </Text>
            </Box>
            <Box
              position="absolute"
              inset={{ base: "0 4%", sm: "0", md: "0 -8%" }}
              display="flex"
              alignItems="center"
              justifyContent="center"
              pt={{ base: "34%", sm: "28%", md: "22%" }}
              animation={`${portraitEntrance} 940ms cubic-bezier(.16,.86,.25,1.16) 360ms both, ${portraitIdle} 4.8s ease-in-out 1.7s infinite`}
              style={{ animationPlayState: coverInView ? "running" : "paused" }}
              willChange={animate ? "transform, opacity" : undefined}
              sx={reducedHeroMotion}
            >
              <Portrait
                randomCharacterKey={randomCharacterKey}
                filter={isLightTheme ? "none" : "saturate(0.84) contrast(1.05)"}
              />
            </Box>
            <Box
              position="absolute"
              top={{ base: "29%", sm: "26%", md: "13%", lg: "15%" }}
              left="50%"
              right="auto"
              zIndex={4}
              w={{ base: "calc(100% - 16px)", md: "min(380px, calc(100% - 64px))" }}
              maxW="380px"
              transform="translate3d(-50%, 0, 0) rotate(-1.5deg)"
              bg="#ffffff"
              color="#17171a"
              border="3.5px solid #17171a"
              borderRadius={{
                base: "255px 22px 225px 24px / 24px 225px 24px 255px",
                md: "255px 26px 225px 28px / 28px 225px 26px 255px",
              }}
              boxShadow={
                isLightTheme
                  ? "5px 6px 0 #17171a"
                  : "5px 6px 0 rgba(255, 255, 255, 0.32)"
              }
              px={{ base: 3, md: 5 }}
              py={{ base: 3, md: 3.5 }}
              animation={
                animate
                  ? `${bubbleEntrance} 760ms cubic-bezier(.17,.88,.26,1.2) 720ms both`
                  : undefined
              }
              willChange={animate ? "transform, opacity" : undefined}
              sx={{
                "@media screen and (min-height: 740px) and (max-width: 767px)": {
                  top: "32%",
                },
                "@media screen and (min-height: 830px) and (max-width: 767px)": {
                  top: "34%",
                },
                "@media screen and (min-height: 900px) and (max-width: 767px)": {
                  top: "35%",
                },
                ...(animate ? reducedHeroMotion : {}),
              }}
              _after={{
                content: '""',
                position: "absolute",
                left: "50%",
                bottom: { base: "-20px", md: "-24px" },
                w: 0,
                h: 0,
                borderLeft: { base: "14px solid transparent", md: "17px solid transparent" },
                borderRight: { base: "14px solid transparent", md: "17px solid transparent" },
                borderTop: { base: "20px solid #17171a", md: "24px solid #17171a" },
                transform: "translateX(-50%) rotate(-3deg)",
              }}
              _before={{
                content: '""',
                position: "absolute",
                zIndex: 2,
                left: "50%",
                bottom: { base: "-14px", md: "-17px" },
                w: 0,
                h: 0,
                borderLeft: { base: "10px solid transparent", md: "13px solid transparent" },
                borderRight: { base: "10px solid transparent", md: "13px solid transparent" },
                borderTop: { base: "15px solid #ffffff", md: "18px solid #ffffff" },
                transform: "translateX(-50%) rotate(-3deg)",
              }}
            >
              <HStack
                position="relative"
                zIndex={3}
                spacing={{ base: 2, md: 2.5 }}
                flexWrap="wrap"
                justify="center"
              >
                <Text
                  w="100%"
                  fontFamily="'Gaegu', 'Patrick Hand', 'Comic Neue', 'Chalkboard SE', 'Comic Sans MS', cursive, sans-serif"
                  fontSize={{ base: "clamp(16px, 4.6vw, 19px)", md: "22px" }}
                  fontWeight="700"
                  letterSpacing="0.01em"
                  lineHeight="1.25"
                  textAlign="center"
                  color="#17171a"
                >
                  {translations.welcome}, {welcomeText}
                </Text>
                <Button
                  onClick={onProfileOpen}
                  leftIcon={<LuPencilLine size={13} />}
                  iconSpacing={{ base: 1.5, md: 2 }}
                  minH={{ base: "34px", md: "38px" }}
                  w="fit-content"
                  maxW="100%"
                  mx="auto"
                  px={{ base: 3.5, md: 4 }}
                  bg="transparent"
                  color="#17171a"
                  border="2px solid #17171a"
                  borderRadius="255px 15px 225px 15px/15px 225px 15px 255px"
                  boxShadow={
                    isLightTheme
                      ? "3px 4px 0 #17171a"
                      : "3px 4px 0 rgba(255, 255, 255, 0.35)"
                  }
                  transform="rotate(0.8deg)"
                  fontFamily="'Gaegu', 'Patrick Hand', 'Comic Neue', 'DM Sans', sans-serif"
                  fontSize={{ base: "clamp(13px, 3.5vw, 15px)", md: "17px" }}
                  fontWeight="700"
                  letterSpacing="0.01em"
                  _hover={{
                    bg: "rgba(23, 23, 26, 0.08)",
                    transform: "translate(-2px, -2px) rotate(0deg)",
                    boxShadow: isLightTheme
                      ? "5px 6px 0 #17171a"
                      : "5px 6px 0 rgba(255, 255, 255, 0.45)",
                  }}
                  _active={{
                    transform: "translate(2px, 2px) rotate(0.8deg)",
                    boxShadow: isLightTheme
                      ? "1px 2px 0 #17171a"
                      : "1px 2px 0 rgba(255, 255, 255, 0.25)",
                  }}
                >
                  {editProfileText}
                </Button>
              </HStack>
            </Box>
          </Box>

          <Box
            gridColumn="2"
            gridRow="1"
            position="relative"
            display="flex"
            flexDirection="column"
            // Room for the shadows, so they end level with the panel below.
            gap={{ base: "14px", md: "16px" }}
            pr="5px"
            pb="6px"
            animation={
              animate
                ? `${sidePanelEntrance} 820ms cubic-bezier(.16,.86,.24,1.15) 400ms both`
                : undefined
            }
            willChange={animate ? "transform, opacity" : undefined}
            sx={animate ? reducedHeroMotion : undefined}
          >
            {focusAreas.map((area, index) => (
              <Box
                key={area}
                as="button"
                type="button"
                onClick={() => {
                  onSelectSound?.();
                  scrollToChapter(index);
                }}
                flex="1"
                w="100%"
                display="flex"
                flexDirection="column"
                alignItems="stretch"
                justifyContent="space-between"
                gap={1}
                px={{ base: "9px", md: "14px" }}
                py={{ base: "9px", md: 3 }}
                bg={tileFace}
                color={ink}
                border={`3px solid ${ink}`}
                borderRadius="0"
                boxShadow={`5px 6px 0 ${ink}`}
                cursor="pointer"
                transition="transform 0.1s ease, box-shadow 0.1s ease"
                _active={{
                  transform: "translate(4px, 5px)",
                  boxShadow: `1px 1px 0 ${ink}`,
                }}
                _focusVisible={{
                  outline: "3px solid",
                  outlineColor: ink,
                  outlineOffset: "-9px",
                }}
                animation={
                  animate
                    ? `${focusBlockEntrance} 520ms cubic-bezier(.2,.82,.24,1) ${
                        570 + index * 95
                      }ms backwards`
                    : undefined
                }
                willChange={animate ? "transform, opacity" : undefined}
                sx={animate ? reducedHeroMotion : undefined}
              >
                <Text
                  as="span"
                  aria-hidden="true"
                  display="block"
                  textAlign={isRtl ? "right" : "left"}
                  fontFamily="monospace"
                  fontSize={{ base: "clamp(9px, 2.5vw, 11px)", md: "xs" }}
                  fontWeight="900"
                  lineHeight="1.2"
                  opacity={0.7}
                  letterSpacing="0.08em"
                >
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <Text
                  as="span"
                  display="block"
                  fontFamily="'DM Sans', sans-serif"
                  fontSize={{ base: "clamp(10px, 2.7vw, 12px)", md: "md" }}
                  fontWeight="900"
                  lineHeight="1.03"
                  letterSpacing="-0.025em"
                  overflowWrap="anywhere"
                  whiteSpace="pre-line"
                  dir={isRtl ? "rtl" : "ltr"}
                  textAlign={isRtl ? "right" : "left"}
                >
                  {area}
                </Text>
              </Box>
            ))}
          </Box>

          <Box
            gridColumn="2"
            gridRow="2"
            bg={ink}
            color={paper}
            border="4px solid"
            borderColor={ink}
            display="flex"
            alignItems="flex-end"
            px={{ base: 4, md: 5 }}
            py={{ base: 4, md: 5 }}
            position="relative"
            overflow="hidden"
            animation={
              animate
                ? `${sloganEntrance} 780ms cubic-bezier(.16,.88,.24,1.16) 760ms both`
                : undefined
            }
            willChange={animate ? "transform, opacity" : undefined}
            sx={animate ? reducedHeroMotion : undefined}
          >
            <Box
              position="absolute"
              left="-20%"
              top="12%"
              w="150%"
              h="6px"
              bg={isLightTheme ? "#ffffff" : "#0c0c0f"}
              transform="rotate(-24deg)"
            />
            <Text
              position="relative"
              fontFamily="'DM Sans', sans-serif"
              fontWeight="900"
              fontSize={{ base: "clamp(12px, 3vw, 14px)", md: "xl" }}
              lineHeight="0.96"
              letterSpacing="-0.03em"
              whiteSpace="pre-line"
              dir={isRtl ? "rtl" : "ltr"}
              textAlign={isRtl ? "right" : "left"}
            >
              {heroCopy.scholarshipSlogan || "CREATE\nSCHOLARSHIPS\nWITH LEARNING."}
            </Text>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

// The cover's tiles and the stories below share one order, so tile n opens
// story n.
const chapterId = (index) => `chapter-${index + 1}`;

function scrollToChapter(index) {
  const chapter = document.getElementById(chapterId(index));
  if (!chapter) return;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  chapter.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start",
  });
  // Keyboard and screen reader users carry on from the story, not the tile.
  chapter.focus({ preventScroll: true });
}

const CHAPTERS = [
  {
    number: "01",
    title: "THE FIRST WORD",
    verb: "LEARN",
    sfx: "ドドド",
    emotion: "aura",
  },
  {
    number: "02",
    title: "THE FIRST BUILD",
    verb: "BUILD",
    sfx: "ゴゴゴ",
    emotion: "speed",
  },
  {
    number: "03",
    title: "THE WAY HOME",
    verb: "PLAN",
    sfx: "ザッ",
    emotion: "perspective",
  },
  {
    number: "04",
    title: "THE OPEN DOOR",
    verb: "INVEST",
    sfx: "ドン!!",
    emotion: "shockwave",
  },
];

// NahuaStory's chapter opens the stories: the game itself is its artwork.
const NAHUASTORY_CHAPTER = {
  number: "01",
  title: "THE FIRST STORY",
  verb: "PLAY",
  sfx: "ワン!",
  emotion: "shockwave",
};

function nahuaStoryLink(heroCopy, language) {
  return {
    title: "NahuaStory",
    description: heroCopy.nahuaStoryDescription,
    analyticsName: "nahuastory",
    onLaunch: () => window.location.assign("/nahuatl"),
    visual: (
      <Suspense fallback={null}>
        <NahuaStoryArt language={language} />
      </Suspense>
    ),
    fullBleedVisual: true,
    launchAppText: heroCopy.nahuaStoryPlay || "Play",
    accent: "#7a4f93",
    accentSoft: "rgba(122, 79, 147, 0.2)",
    shadowAccent: "#4a2d5e",
    labelAccent: "#4a2d5e",
    buttonTextShadow: "0px 1px 2px rgba(7, 16, 29, 0.55)",
  };
}

function MangaChapter({
  link,
  index,
  chapter: chapterData,
  chapterVerb,
  productLabel,
  isLightTheme,
  pageDirection,
  onLaunchSound,
  onLaunchEvent,
}) {
  const [sectionRef, visible, settled] = useReveal();
  const ink = isLightTheme ? "#17171a" : "#f5f0e8";
  const paper = isLightTheme ? "#fffcf4" : "#0c0c0f";
  const panel = "#151519";
  const visualPanel = isLightTheme ? "#f5f0e8" : panel;
  const muted = "#f1ede7";
  const titleSurface = "#f5f0e8";
  const titleText = "#0c0c0f";
  const reverse = index % 2 === 1;
  const chapter = chapterData || CHAPTERS[index];
  const stackedBrandTitle =
    link.analyticsName === "robots_building_education"
      ? link.title.trim().split(/\s+/)
      : null;
  const isOrbArtwork =
    link.analyticsName === "nosabos_app" ||
    link.analyticsName === "robots_building_education";
  // Art with a shape of its own (a video) gets a frame of exactly that shape,
  // as large as the panel around it allows, so none of it is cropped.
  const artFrame = link.visualAspect
    ? {
        inset: 0,
        margin: "auto",
        boxSizing: "content-box",
        width: "var(--art-width)",
        height: "calc(var(--art-width) / var(--art-aspect))",
        sx: {
          "--art-aspect": link.visualAspect,
          "--art-width": {
            base: "min(86cqw, 84cqh * var(--art-aspect))",
            md: "min(82cqw, 80cqh * var(--art-aspect))",
          },
        },
      }
    : {
        inset: { base: "20% 7%", md: "10% 12%" },
        sx: {
          "@media screen and (min-width: 400px) and (max-width: 767px)": {
            inset: "25% 7%",
          },
        },
      };
  const actionProps = link.onLaunch
    ? {
        as: "button",
        onClick: () => {
          onLaunchSound?.();
          onLaunchEvent?.();
          link.onLaunch?.();
        },
      }
    : {
        as: "a",
        href: link.href,
        target: "_blank",
        rel: "noopener noreferrer",
        onClick: () => {
          onLaunchSound?.();
          onLaunchEvent?.();
        },
      };

  const revealStyle = settled
    ? undefined
    : {
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0,0,0)" : "translate3d(0,42px,0)",
        transition: "opacity 620ms ease, transform 760ms cubic-bezier(.16,.8,.2,1)",
      };

  return (
    <Box
      ref={sectionRef}
      as="article"
      id={chapterId(index)}
      tabIndex={-1}
      _focus={{ outline: "none" }}
      h={{ base: "100svh", md: "auto" }}
      minH="100svh"
      display="flex"
      alignItems="center"
      position="relative"
      overflow="hidden"
      bg={paper}
      color={ink}
      borderBottom="5px solid"
      borderColor={ink}
      pb={{ base: 0, md: 20 }}
      scrollSnapAlign="start"
    >
      <Screentone ink={ink} opacity={isLightTheme ? 0.05 : 0.065} size="17px" />

      <Container
        maxW="container.xl"
        h={{ base: "100%", md: "auto" }}
        minH={0}
        position="relative"
        zIndex={2}
        display={{ base: "flex", md: "block" }}
        flexDirection="column"
        py={{ base: 4, md: 0 }}
        px={{ base: 4, md: 4 }}
      >
        <Box
          h={{ base: "clamp(56px, 9svh, 72px)", md: "138px" }}
          flexShrink={0}
          display="flex"
          alignItems="center"
          overflow="hidden"
        >
          <Text
            aria-hidden="true"
            w="100%"
            textAlign={pageDirection === "rtl" ? "right" : "left"}
            dir={pageDirection}
            fontFamily="'DM Sans', sans-serif"
            fontSize={{ base: "clamp(3rem, 14vw, 4.5rem)", md: "7rem" }}
            fontWeight="900"
            letterSpacing="-0.08em"
            lineHeight="0.82"
            color={link.accent}
            opacity={isLightTheme ? 0.62 : 0.82}
            textShadow={`0 0 24px ${link.accent}44`}
          >
            {chapterVerb || chapter.verb}
          </Text>
        </Box>
        <MangaRule ink={ink} accent={link.accent} reverse={reverse} />

        <Box
          mt={{ base: 3.5, md: 6 }}
          flex={{ base: "1", md: "initial" }}
          minH={0}
          display="grid"
          gridTemplateColumns={{
            base: reverse
              ? "minmax(126px, 0.85fr) minmax(0, 1.15fr)"
              : "minmax(0, 1.15fr) minmax(126px, 0.85fr)",
            lg: "repeat(12, minmax(0, 1fr))",
          }}
          gridTemplateRows={{
            base: "minmax(0, 0.72fr) minmax(0, 1.28fr)",
            md: "minmax(210px, 0.78fr) minmax(300px, 1fr)",
            lg: "minmax(240px, 0.78fr) minmax(300px, 1fr)",
          }}
          gap={{ base: 2.5, md: 4 }}
          dir="ltr"
          sx={{
            "@media screen and (max-width: 340px)": {
              gridTemplateRows: "minmax(0, 0.54fr) minmax(0, 1.46fr)",
            },
            "@media (prefers-reduced-motion: reduce)": {
              "& > *": { opacity: "1 !important", transform: "none !important", transition: "none !important" },
            },
          }}
        >
          <Box
            gridColumn={{
              base: reverse ? "2" : "1",
              lg: reverse ? "6 / span 7" : "1 / span 7",
            }}
            gridRow="1 / span 2"
            minH={{ base: 0, md: "520px", lg: "670px" }}
            position="relative"
            overflow="hidden"
            bg={link.accent}
            border="4px solid"
            borderColor={ink}
            style={revealStyle ? { ...revealStyle, transitionDelay: "60ms" } : undefined}
          >
            <Screentone ink={ink} opacity={0.2} size="12px" />
            <ChapterEmotionLines
              variant={chapter.emotion}
              ink={isLightTheme ? "#000000" : "#ffffff"}
              opacity={isLightTheme ? 0.22 : 0.3}
              visible={visible}
              animate={visible && !settled}
              animationDelay="140ms"
              reverse={reverse}
            />
            <Box
              position="absolute"
              inset="-10%"
              bgImage={`repeating-linear-gradient(${reverse ? "62deg" : "118deg"}, transparent 0 44px, ${ink}26 45px 48px, transparent 49px 70px)`}
              opacity={0.48}
            />

            {/* Inner Art Panel Frame with Dynamic Komawari Tilt & Bleed */}
            <Box position="absolute" inset={0} sx={link.visualAspect ? { containerType: "size" } : undefined}>
              <Box
                position="absolute"
                {...artFrame}
                display="flex"
                alignItems="center"
                justifyContent="center"
                bg={visualPanel}
                border={{ base: "3px solid", md: "4px solid" }}
                borderColor={isLightTheme ? ink : "#000000"}
                overflow="hidden"
                boxShadow={`8px 9px 0 ${
                  isLightTheme ? ink : "rgba(245, 240, 232, 0.52)"
                }`}
                transform={reverse ? "rotate(1.2deg)" : "rotate(-1.2deg)"}
                transition="transform 300ms ease"
                _hover={{ transform: "rotate(0deg) scale(1.02)" }}
              >
                <Screentone ink={ink} opacity={0.12} size="11px" />
                <MangaCornerBrackets
                  ink={isLightTheme ? ink : "#ffffff"}
                  size={10}
                  offset={6}
                  stroke={2}
                />

                {/* Japanese SFX Katakana Stamp directly inside the logo container */}
                <Box
                  position="absolute"
                  bottom={{ base: "14px", md: "20px" }}
                  right={{ base: "10px", md: "18px" }}
                  zIndex={0}
                  zIndex={link.fullBleedVisual ? 2 : 0}
                  pointerEvents="none"
                  userSelect="none"
                  aria-hidden="true"
                  transform="rotate(-5deg)"
                >
                  <Text
                    fontFamily="'Arial Black', 'Impact', sans-serif"
                    fontSize={{
                      base: "clamp(1.45rem, 6vw, 2.4rem)",
                      md: "clamp(3.6rem, 6vw, 5.2rem)",
                    }}
                    fontWeight="900"
                    lineHeight="0.8"
                    letterSpacing="-0.04em"
                    color="transparent"
                    sx={{
                      WebkitTextStroke: isLightTheme
                        ? "2px rgba(23, 23, 26, 0.22)"
                        : "2px rgba(245, 240, 232, 0.28)",
                      textShadow: isLightTheme
                        ? "2px 3px 0 rgba(23, 23, 26, 0.05)"
                        : "2px 3px 0 rgba(0, 0, 0, 0.35)",
                    }}
                  >
                    {chapter.sfx}
                  </Text>
                </Box>

                {link.fullBleedVisual ? (
                  // Under the screentone and corner brackets, over the panel.
                  <Box position="absolute" inset={0} zIndex={-1}>
                    {link.visual}
                  </Box>
                ) : (
                  <Box
                    position="relative"
                    zIndex={1}
                    transform={{
                      base:
                        link.analyticsName === "patreon"
                          ? "scale(0.7)"
                          : "scale(1.06)",
                      md: isOrbArtwork ? "scale(2.5)" : "scale(2.8)",
                      lg: isOrbArtwork ? "scale(3.5)" : "scale(2.8)",
                    }}
                    sx={{
                      "@media screen and (min-width: 400px) and (max-width: 767px)": {
                        transform:
                          link.analyticsName === "patreon"
                            ? "scale(0.9)"
                            : "scale(1.3)",
                      },
                    }}
                  >
                    {link.visual}
                  </Box>
                )}
              </Box>
            </Box>
          </Box>

          <Box
            gridColumn={{
              base: reverse ? "1" : "2",
              lg: reverse ? "1 / span 5" : "8 / span 5",
            }}
            gridRow="1"
            minH={{ base: 0, md: "210px" }}
            position="relative"
            overflow="hidden"
            bg={titleSurface}
            color={titleText}
            border="4px solid"
            borderColor={ink}
            px={{ base: 2, md: 7 }}
            py={{ base: 2, md: 7 }}
            display="flex"
            flexDirection="column"
            justifyContent={{ base: "center", md: "space-between" }}
            gap={{ base: "clamp(10px, 2svh, 16px)", md: 0 }}
            style={revealStyle ? { ...revealStyle, transitionDelay: "170ms" } : undefined}
          >
            <Box position="absolute" top="0" right="0" w="11px" h="100%" bg={link.accent} />
            <Text
              fontFamily="monospace"
              fontSize={{ base: "clamp(10px, 2.5vw, 12px)", md: "10px" }}
              letterSpacing="0.18em"
              color={link.labelAccent || link.shadowAccent || link.accent}
              fontWeight="900"
              dir={pageDirection}
              textAlign={pageDirection === "rtl" ? "right" : "left"}
            >
              {productLabel || "PRODUCT"} {index + 1}
            </Text>
            <Heading
              fontFamily="'DM Sans', sans-serif"
              fontSize={{ base: "clamp(1.1rem, 4.8vw, 1.65rem)", md: "5xl" }}
              lineHeight={{ base: "0.96", md: "0.9" }}
              letterSpacing="-0.055em"
              fontWeight="900"
              textAlign={pageDirection === "rtl" ? "right" : "left"}
              dir={pageDirection}
            >
              {stackedBrandTitle ? (
                stackedBrandTitle.map((word, wordIndex) => (
                  <Box
                    as="span"
                    key={`${word}-${wordIndex}`}
                    display="block"
                    whiteSpace="nowrap"
                  >
                    {word}
                  </Box>
                ))
              ) : (
                link.title
              )}
            </Heading>
          </Box>

          <Box
            gridColumn={{
              base: reverse ? "1" : "2",
              lg: reverse ? "1 / span 5" : "8 / span 5",
            }}
            gridRow="2"
            minH={0}
            h={{ base: "100%", md: "fit-content" }}
            alignSelf="start"
            bg={panel}
            border="4px solid"
            borderColor={ink}
            px={{ base: 3, md: 7 }}
            py={{ base: 2, md: 6 }}
            display="flex"
            flexDirection="column"
            justifyContent={{ base: "center", md: "space-between" }}
            position="relative"
            style={revealStyle ? { ...revealStyle, transitionDelay: "280ms" } : undefined}
            dir={pageDirection}
          >
            <Text
              fontFamily="'DM Sans', sans-serif"
              fontSize={{ base: "clamp(0.75rem, 3.35vw, 1rem)", md: "lg" }}
              lineHeight={{ base: "1.38", md: "1.7" }}
              color={muted}
              textAlign={pageDirection === "rtl" ? "right" : "left"}
              whiteSpace="pre-line"
              mb={{ base: 3, md: 6 }}
              sx={{
                "@media screen and (min-width: 400px) and (max-width: 767px)": {
                  fontSize: "1.05rem",
                },
              }}
            >
              {link.description}
            </Text>
            <Button
              {...actionProps}
              alignSelf={pageDirection === "rtl" ? "flex-end" : "flex-start"}
              w={{ base: "100%", md: "auto" }}
              minW={0}
              minH={{ base: "44px", md: "58px" }}
              pl={{ base: 2, md: 7 }}
              pr={{ base: 1, md: 7 }}
              py={{ base: 2, md: 0 }}
              bg={link.accent}
              color="white"
              textShadow={link.buttonTextShadow}
              border="2px solid #000000"
              borderColor="#000000"
              style={{ borderColor: "#000000" }}
              borderRadius="0"
              boxShadow={`4px 5px 0 ${link.shadowAccent}`}
              fontFamily="'DM Sans', sans-serif"
              fontSize={{ base: "sm", md: "xl" }}
              lineHeight={{ base: "1.05", md: "1.2" }}
              whiteSpace="nowrap"
              fontWeight="900"
              justifyContent="space-between"
              gap={{ base: 1, md: 2 }}
              _hover={{
                bg: link.accent,
                color: "white",
                textDecoration: "none",
                transform: "translate(-2px,-2px)",
                boxShadow: `6px 7px 0 ${link.shadowAccent}`,
              }}
              _active={{
                transform: "translate(3px,3px)",
                boxShadow: `1px 2px 0 ${link.shadowAccent}`,
              }}
              sx={{ "&:visited": { color: "white" } }}
            >
              <Box as="span" minW={0} textAlign="left" whiteSpace="nowrap">
                {link.launchAppText || "Launch app"}
              </Box>
              <LuArrowUpRight
                size={18}
                aria-hidden="true"
                focusable="false"
                style={{ flexShrink: 0 }}
              />
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

function MangaStories({
  links,
  heroCopy,
  language,
  isLightTheme,
  pageDirection,
  onLaunchSound,
  onLaunchEvent,
}) {
  const ink = isLightTheme ? "#17171a" : "#f5f0e8";
  const paper = isLightTheme ? "#fffcf4" : "#0c0c0f";

  const chapters = [
    { link: nahuaStoryLink(heroCopy, language), chapter: NAHUASTORY_CHAPTER, verb: heroCopy.nahuaStoryVerb },
    ...links.map((link, index) => ({ link, chapter: CHAPTERS[index], verb: heroCopy.chapterVerbs?.[index] })),
  ];

  return (
    <Box id="projects" scrollMarginTop="0" bg={paper} color={ink}>
      {chapters.map(({ link, chapter, verb }, index) => (
        <MangaChapter
          key={link.title}
          link={link}
          index={index}
          chapter={chapter}
          chapterVerb={verb}
          productLabel={heroCopy.productLabel}
          isLightTheme={isLightTheme}
          pageDirection={pageDirection}
          onLaunchSound={onLaunchSound}
          onLaunchEvent={() => onLaunchEvent(link)}
        />
      ))}
    </Box>
  );
}

const MangaLinksExperience = React.memo(function MangaLinksExperience({
  heroCopy,
  translations,
  links,
  isLightTheme,
  isRtl,
  directionalTextAlign,
  pageDirection,
  primaryAccent,
  profilePicture,
  randomCharacterKey,
  welcomeText,
  editProfileText,
  onProfileOpen,
  onAboutOpen,
  onSocialClick,
  onSelectSound,
  languageControl,
  themeControl,
  onLaunchSound,
  onLaunchEvent,
  language,
}) {
  const [heroSettled, setHeroSettled] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setHeroSettled(true), 1850);
    return () => window.clearTimeout(timer);
  }, []);

  const ink = isLightTheme ? "#17171a" : "#f5f0e8";
  const paper = isLightTheme ? "#fffcf4" : "#0c0c0f";
  const accent = ink;
  const animateHero = !heroSettled;

  return (
    <Box bg={paper} color={ink} position="relative">
      <MangaToolbar
        isLightTheme={isLightTheme}
        ink={ink}
        accent={accent}
        languageControl={languageControl}
        themeControl={themeControl}
        onSocialClick={onSocialClick}
        animate={animateHero}
      />
      <MangaCover
        heroCopy={heroCopy}
        language={language}
        translations={translations}
        isLightTheme={isLightTheme}
        isRtl={isRtl}
        directionalTextAlign={directionalTextAlign}
        primaryAccent={primaryAccent}
        profilePicture={profilePicture}
        randomCharacterKey={randomCharacterKey}
        welcomeText={welcomeText}
        editProfileText={editProfileText}
        onProfileOpen={onProfileOpen}
        onAboutOpen={onAboutOpen}
        onSelectSound={onSelectSound}
        animate={animateHero}
      />
      <MangaStories
        links={links}
        heroCopy={heroCopy}
        language={language}
        isLightTheme={isLightTheme}
        pageDirection={pageDirection}
        onLaunchSound={onLaunchSound}
        onLaunchEvent={onLaunchEvent}
      />
    </Box>
  );
});

export default MangaLinksExperience;
