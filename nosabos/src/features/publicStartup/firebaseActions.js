import { logAnalyticsEvent } from "../../firebaseResources/firebaseResources.js";
export { updateUser } from "../../firebaseResources/userPersistence.js";

export function recordEvent(name, parameters) { logAnalyticsEvent(name, parameters); }
