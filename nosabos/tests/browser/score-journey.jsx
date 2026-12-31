// The Score card with no account: nothing is saved.
// /tests/browser/score-journey.html?score=50.4&lang=en&target=en&theme=dark
// Add &tags=1 for a strength and a focus area, &controls=1 to move the Score.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Box, Button, ChakraProvider, HStack } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import PlateScoreJourney from "../../src/components/PlateScoreJourney";
import { exactScoreForUser, scoreForUser, skillDisplayProfileForUser } from "../../src/utils/performanceEloModel";

const query = new URLSearchParams(window.location.search);
const lang = query.get("lang") || "en", target = query.get("target") || "en";
useThemeStore.getState().syncThemeMode(query.get("theme") || "light");
if (query.get("dir")) document.documentElement.dir = query.get("dir");

const skill = (offset, surprise) => ({ offset, count: 40, n: 30, surprise, variance: 6 });
const learner = (score) => ({ learningIntelligence: { [target]: { elo: {
  rating: 800 + score * 14, scaleVersion: 4,
  skills: query.get("tags")
    ? { speaking: skill(70, 9), grammar: skill(8, 0), vocabulary: skill(-4, 0), comprehension: skill(-75, -9), pronunciation: skill(12, 0) }
    : { speaking: skill(30, 0), grammar: skill(8, 0), vocabulary: skill(-14, 0), comprehension: skill(-32, 0), pronunciation: skill(18, 0) },
} } } });

export default function Preview() {
  const [score, setScore] = useState(Number(query.get("score") ?? 50.4));
  const user = learner(score);
  return (
    <Box maxW="535px" mx="auto" p={4}>
      <PlateScoreJourney
        score={scoreForUser(user, target)}
        exactScore={exactScoreForUser(user, target)}
        skillProfile={skillDisplayProfileForUser(user, target)}
        targetLang={target}
        appLanguage={lang}
      />
      {query.get("controls") ? (
        <HStack mt={4}>
          {[-1, -0.3, 0.3, 1].map((step) => (
            <Button key={step} size="sm" onClick={() => setScore((now) => Math.max(0, Math.min(100, now + step)))}>{step > 0 ? `+${step}` : step}</Button>
          ))}
        </HStack>
      ) : null}
    </Box>
  );
}

createRoot(document.getElementById("root")).render(<ChakraProvider theme={theme}><Preview /></ChakraProvider>);
