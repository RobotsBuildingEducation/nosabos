// Development only, imported by the test button: finish Today's Focus tasks
// without doing them.
import { doc, runTransaction } from "firebase/firestore";
import { database } from "../firebaseResources/firebaseResources";
import useUserStore from "../hooks/useUserStore";
import { finishedTasksPatch } from "./devPlateTasksModel.js";
import {
  DAILY_PLATE_ACTIVITY_FIELDS,
  getDailyPlateDayKey,
  normalizePlateLang,
} from "./dailyPlate";

export async function finishPlateTasks(npub, targetLang, courses) {
  const langKey = normalizePlateLang(targetLang);
  const today = {
    langKey,
    dayKey: getDailyPlateDayKey(),
    fields: DAILY_PLATE_ACTIVITY_FIELDS,
  };
  const ref = doc(database, "users", npub);
  // Saved first: the daily bonus checks the saved tasks, not the screen.
  await runTransaction(database, async (tx) => {
    const data = (await tx.get(ref)).data() || {};
    const { days, bucket } = finishedTasksPatch(data, courses, today);
    const update = { updatedAt: new Date().toISOString() };
    Object.entries(days).forEach(([field, entries]) => {
      update[`progress.${field}.${langKey}`] = entries;
    });
    if (bucket) update[`learningIntelligence.${langKey}`] = bucket;
    tx.update(ref, update);
  });

  const { user, patchUser } = useUserStore.getState();
  if ((user?.local_npub || user?.id || user?.identity) !== npub) return;
  const { days, bucket } = finishedTasksPatch(user, courses, today);
  const progress = { ...user.progress };
  Object.entries(days).forEach(([field, entries]) => {
    progress[field] = { ...progress[field], [langKey]: entries };
  });
  patchUser({
    progress,
    ...(bucket && {
      learningIntelligence: { ...user.learningIntelligence, [langKey]: bucket },
    }),
  });
}
