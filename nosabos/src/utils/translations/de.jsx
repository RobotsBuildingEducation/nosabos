// Auto-split UI translations for locale "de"
import { Button, HStack } from "@chakra-ui/react";
import { TRANSLATION_DE_STATIC } from "../translationDeStatic";

const dict = {
  ...TRANSLATION_DE_STATIC,
  skill_tree_next_level_progress: "{percent}% bis Level {level}",
  "passcode.instructions": (
    <div>
      Gib den Abonnement-Zugangscode ein, um fortzufahren.
      <br />
      <br />
      <div>
        <b style={{ marginBottom: 6 }}>Mit einem Abo erhältst du:</b>
        <ol style={{ marginTop: 12, marginLeft: 24 }}>
          <li style={{ marginBottom: 8 }}>
            Zugriff auf mehrere KI-gestützte Bildungs-Apps.
          </li>
          <li style={{ marginBottom: 8 }}>Persönliche Unterstützung.</li>
          <li style={{ marginBottom: 8 }}>
            Eine wachsende Sammlung von Inhalten für Abonnenten zu
            Startup-Engineering, Business und Investieren.
          </li>
          <li style={{ marginBottom: 8 }}>
            Die Möglichkeit, unsere Mission zu unterstützen, durch Lernen
            Stipendien zu schaffen.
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
            Abonnieren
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
            Einmal zahlen
          </Button>{" "}
        </HStack>
      </div>
    </div>
  ),
};

export default dict;
