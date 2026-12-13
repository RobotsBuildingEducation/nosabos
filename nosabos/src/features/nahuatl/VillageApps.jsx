import { ArrowUpRight, CodeXml, Languages } from "lucide-react";

export function VillageAppLink({ href, icon, title, description }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer">
        {icon}
        <div>
          <strong>{title}</strong>
          <span>{description}</span>
        </div>
        <ArrowUpRight size={18} aria-hidden="true" />
      </a>
    </li>
  );
}

export default function VillageApps({ copy, translations, children }) {
  return (
    <ul className="village-apps">
      <VillageAppLink href="https://piyali.app" icon={<Languages aria-hidden="true" />}
        title={<bdi lang="en">{translations.noSabosTitle}</bdi>} description={copy.languageTutor} />
      <VillageAppLink href="https://robotsbuildingeducation.com" icon={<CodeXml aria-hidden="true" />}
        title={<bdi lang="en">{translations.rbeTitle}</bdi>} description={copy.codingTutor} />
      {children}
    </ul>
  );
}
