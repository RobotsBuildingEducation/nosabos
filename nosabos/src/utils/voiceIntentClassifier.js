// src/utils/voiceIntentClassifier.js
//
// Loaded on demand by App for the voice guide: asks a fast text model whether
// a learner's words on a live call are an app request or practice.
import { voiceIntentModel } from "../firebaseResources/firebaseResources";
import { buildLiveIntentRequest, parseLiveIntent } from "./handsFreeVoice";

export async function classifyLiveIntent(options) {
  const response = await voiceIntentModel.generateContent(buildLiveIntentRequest(options));
  return parseLiveIntent(response.response.text());
}
