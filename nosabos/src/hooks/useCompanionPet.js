import { getLanguageXp } from "../utils/progressTracking";
import { getCompanionLevelFromXp, getEffectivePetType } from "../utils/petTypes";
import useUserStore from "./useUserStore";

// The learner's companion, the same one everywhere: their choice, or the
// starter while that one is still locked in the language being learned.
export default function useCompanionPet(targetLang) {
  return useUserStore(({ user }) =>
    getEffectivePetType(
      user?.dailyGoalPetType,
      getCompanionLevelFromXp(getLanguageXp(user?.progress || {}, targetLang)),
    ),
  );
}
