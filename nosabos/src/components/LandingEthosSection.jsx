import { readPublicPageCopy } from "../features/publicCopy/index.js";
import { heart, robot, schools } from "../paperIcons/landingScenes";
import { PaperScene } from "../paperIcons/scene";

const ARTWORK = [heart, schools, robot];

export default function LandingEthosSection({ lang }) {
  const copy = readPublicPageCopy("landing", lang).ethos;
  return (
    <section className="lp-section lp-ethos" aria-labelledby="lp-ethos-title">
      <div className="lp-ethos-heading">
        <h2 id="lp-ethos-title">{copy.title}</h2>
      </div>
      <div className="lp-ethos-principles">
        {copy.principles.map((principle, index) => (
          <article className="lp-ethos-principle" key={principle.title}>
            <PaperScene className="lp-ethos-art" scene={ARTWORK[index]} />
            <h3>{principle.title}</h3>
            <div className="lp-ethos-description">
              <p className="lp-ethos-lead">{principle.lead}</p>
              <p>{principle.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
