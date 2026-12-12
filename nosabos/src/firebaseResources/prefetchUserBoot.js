import { doc, getDoc } from "firebase/firestore";
import { database } from "./firebaseResources.js";
import { COURSE_PROGRESS_COLLECTION } from "../utils/courseProgress.js";
import {
  courseSummaryBootKey,
  rememberBootRead,
  userRootBootKey,
} from "./bootPrefetch.js";

let prefetchedUserId = "";

// Start the signed-in user's startup reads in parallel with the App chunk
// download. App boot (connectDID -> loadUserObjectFromDB) consumes them once.
export function prefetchUserBoot(rawUserId) {
  const userId = String(rawUserId || "").trim();
  if (!userId || prefetchedUserId === userId) return;
  prefetchedUserId = userId;

  const rootRead = getDoc(doc(database, "users", userId));
  rememberBootRead(userRootBootKey(userId), rootRead);

  // Chain the course-progress summary read once the target language is known
  // (same derivation as loadUserObjectFromDB).
  rootRead
    .then((snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data() || {};
      const languageKey = String(
        data?.progress?.targetLang || data?.targetLang || "es",
      ).toLowerCase();
      const summaryRead = getDoc(
        doc(database, "users", userId, COURSE_PROGRESS_COLLECTION, languageKey),
      );
      rememberBootRead(courseSummaryBootKey(userId, languageKey), summaryRead);
    })
    .catch(() => {});
}
