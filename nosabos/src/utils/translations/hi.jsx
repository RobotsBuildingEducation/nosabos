// Auto-split UI translations for locale "hi"
import { Button, HStack } from "@chakra-ui/react";
import { TRANSLATION_HI_STATIC } from "../translationHiStatic";

const dict = {
  ...TRANSLATION_HI_STATIC,
  skill_tree_next_level_progress: "स्तर {level} तक {percent}%",
  "passcode.instructions": (
    <div>
      जारी रखने के लिए सदस्यता पासकोड दर्ज करें।
      <br />
      <br />
      <div>
        <b style={{ marginBottom: 6 }}>सदस्यता लेने पर आपको मिलेगा:</b>
        <ol style={{ marginTop: 12, marginLeft: 24 }}>
          <li style={{ marginBottom: 8 }}>
            कई AI शिक्षा ऐप्स तक पहुँच।
          </li>
          <li style={{ marginBottom: 8 }}>व्यक्तिगत सहायता।</li>
          <li style={{ marginBottom: 8 }}>
            स्टार्टअप इंजीनियरिंग, निवेश और निर्माण पर बढ़ती हुई सदस्य सामग्री।
          </li>
          <li style={{ marginBottom: 8 }}>
            सीखते हुए छात्रवृत्तियाँ बनाने के मिशन को सहयोग देने का अवसर।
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
            सदस्यता लें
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
            एक बार भुगतान करें
          </Button>
        </HStack>
      </div>
    </div>
  ),
};

export default dict;
