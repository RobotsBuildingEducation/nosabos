import PaperPet from "../paperPet/PaperPet";

export default function TeamCompanionAvatar({ companion, label, size = 42 }) {
  return <PaperPet petType={companion.type} still close size={`${size}px`} label={label} />;
}
