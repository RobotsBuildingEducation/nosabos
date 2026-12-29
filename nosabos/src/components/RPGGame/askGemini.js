import { callResponses } from "../../utils/llm";

// The game runs on Gemini alone. When Gemini doesn't answer this gives back
// "", and the game goes on with its built-in lines.
export const askGemini = (request) =>
  callResponses({ ...request, geminiOnly: true });
