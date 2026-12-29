import PaperPet from "./paperPet/PaperPet";

const DEFAULT_SIZE = { base: "96px", md: "112px" };

// The learner's pet doing its own little jig, wherever there is something to
// celebrate. The steps are in RPGGame/paper/pets.js and paperPet/moves.js.
export default function CompanionRewardDance({ petType, prefersReducedMotion, size = DEFAULT_SIZE, label = "" }) {
  return <PaperPet petType={petType} dance still={Boolean(prefersReducedMotion)} size={size} label={label} />;
}
