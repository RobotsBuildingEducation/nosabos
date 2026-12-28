// Auto-split UI translations for locale "ar"
import { Button, HStack } from "@chakra-ui/react";
import { TRANSLATION_AR_STATIC } from "../translationArStatic";

const dict = {
  ...TRANSLATION_AR_STATIC,
  skill_tree_next_level_progress: "{percent}% إلى المستوى {level}",
  "passcode.instructions": (
    <div>
      اكتب كود الاشتراك علشان تكمل.
      <br />
      <br />
      <div>
        <b style={{ marginBottom: 6 }}>الاشتراك بيديك:</b>
        <ol style={{ marginTop: 12, marginLeft: 24 }}>
          <li style={{ marginBottom: 8 }}>
            دخول لعدة تطبيقات تعليمية بالذكاء الاصطناعي.
          </li>
          <li style={{ marginBottom: 8 }}>دعم شخصي.</li>
          <li style={{ marginBottom: 8 }}>
            محتوى متزايد للمشتركين عن هندسة البرمجيات، المشاريع، والاستثمار.
          </li>
          <li style={{ marginBottom: 8 }}>
            فرصة تدعم مهمة صناعة منح دراسية من خلال التعلم.
          </li>
        </ol>
        <br />
        <HStack>
          <Button
            onMouseDown={() => {
              window.open(
                "https://subscribe.piyali.app/membership",
                "_blank",
              );
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                window.open(
                  "https://subscribe.piyali.app/membership",
                  "_blank",
                );
              }
            }}
            colorScheme="blue"
          >
            اشترك
          </Button>
          <Button
            onMouseDown={() => {
              window.open(
                "https://www.patreon.com/posts/146522893?forSale=true",
                "_blank",
              );
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                window.open(
                  "https://www.patreon.com/posts/146522893?forSale=true",
                  "_blank",
                );
              }
            }}
          >
            ادفع مرة واحدة
          </Button>
        </HStack>
      </div>
    </div>
  ),
};

export default dict;
