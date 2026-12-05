import {
  Button,
  Icon,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Stack,
  Text,
} from "@chakra-ui/react";
import { FaInstagram } from "react-icons/fa";
import GmailIcon from "./GmailIcon";
import { APP_BUTTON_RADIUS, APP_SQUIRCLE_SHAPE } from "../theme";
import {
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  normalizeSupportLanguage,
} from "../constants/languages";

export const SHEILFER_INSTAGRAM_URL = "https://www.instagram.com/sheilfer";
export const SHEILFER_EMAIL = "sheilfer@robotsbuildingeducation.com";

const CONTACT_LABELS = {
  en: { instagram: "Message on Instagram", email: "Contact via Email" },
  es: { instagram: "Escribir por Instagram", email: "Contactar por correo" },
  pt: { instagram: "Mensagem no Instagram", email: "Contato por e-mail" },
  it: { instagram: "Scrivi su Instagram", email: "Contatta via email" },
  fr: { instagram: "Écrire sur Instagram", email: "Contacter par e-mail" },
  de: { instagram: "Auf Instagram schreiben", email: "Per E-Mail kontaktieren" },
  ja: { instagram: "Instagramでメッセージ", email: "メールで連絡" },
  hi: { instagram: "Instagram पर संदेश भेजें", email: "ईमेल से संपर्क करें" },
  ar: { instagram: "راسله على Instagram", email: "تواصل عبر البريد الإلكتروني" },
  zh: { instagram: "在 Instagram 上留言", email: "通过邮件联系" },
};

const SQUIRCLE_STYLE = { cornerShape: APP_SQUIRCLE_SHAPE };

// The global theme pads a modal's first body section as if no header sat
// above it; tighten header-bottom/body-top here so the copy reads as one
// block. "&&&" outranks the theme's !important selector.
const TIGHT_HEADER_SX = { "&&&": { paddingBottom: "8px !important" } };
const TIGHT_BODY_SX = { "&&&": { paddingTop: "4px !important" } };

/**
 * "Report an issue / feedback" modal shared by the app menu and the
 * citizenship guide: thank-you copy plus Instagram and email contact buttons.
 */
export default function FeedbackContactModal({
  isOpen,
  onClose,
  language = DEFAULT_SUPPORT_LANGUAGE,
  title,
  body,
  emailSubject = "Feedback",
  onSelectSound,
}) {
  const lang = normalizeSupportLanguage(language, DEFAULT_SUPPORT_LANGUAGE);
  const labels = CONTACT_LABELS[lang] || CONTACT_LABELS.en;
  const mailtoHref = `mailto:${SHEILFER_EMAIL}?subject=${encodeURIComponent(
    emailSubject,
  )}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered motionPreset="none">
      <ModalOverlay
        motionProps={nativeOverlayMotionProps}
        bg="var(--app-overlay)"
      />
      <ModalContent
        style={SQUIRCLE_STYLE}
        motionProps={nativeModalMotionProps}
        bg="var(--app-surface)"
        color="var(--app-text-primary)"
        border="4px solid"
        borderColor="#c13584"
        mx={4}
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
        <ModalHeader textAlign="center" sx={TIGHT_HEADER_SX}>
          <Text>{title}</Text>
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={2} sx={TIGHT_BODY_SX}>
          <Text color="var(--app-text-secondary)">{body}</Text>
        </ModalBody>
        <ModalFooter justifyContent="center">
          <Stack spacing={3} w="100%">
            <Button
              as="a"
              href={SHEILFER_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              borderRadius={APP_BUTTON_RADIUS}
              style={SQUIRCLE_STYLE}
              w="100%"
              minH="52px"
              px={7}
              leftIcon={<Icon as={FaInstagram} boxSize="20px" />}
              bg="linear-gradient(135deg, #833ab4, #c13584, #f77737)"
              color="white"
              boxShadow="0px 4px 0px #7a245d"
              transform="translateY(0)"
              onClick={onSelectSound}
              _hover={{
                bg: "linear-gradient(135deg, #6f2f9b, #ad2f76, #df6329)",
                color: "white",
                boxShadow: "0px 4px 0px #7a245d",
              }}
              _active={{
                bg: "linear-gradient(135deg, #5d2783, #922864, #c65323)",
                color: "white",
                boxShadow: "none",
                transform: "translateY(4px)",
              }}
            >
              {labels.instagram}
            </Button>
            <Button
              as="a"
              href={mailtoHref}
              borderRadius={APP_BUTTON_RADIUS}
              style={SQUIRCLE_STYLE}
              w="100%"
              minH="52px"
              px={7}
              leftIcon={<GmailIcon size={18} />}
              bg="var(--app-surface-elevated)"
              color="var(--app-text-primary)"
              border="1px solid"
              borderColor="var(--app-border)"
              boxShadow="0px 4px 0px var(--app-border)"
              transform="translateY(0)"
              onClick={onSelectSound}
              _hover={{
                bg: "var(--app-surface-muted, var(--app-surface-elevated))",
                color: "var(--app-text-primary)",
                boxShadow: "0px 4px 0px var(--app-border)",
              }}
              _active={{
                boxShadow: "none",
                transform: "translateY(4px)",
              }}
            >
              {labels.email}
            </Button>
          </Stack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
