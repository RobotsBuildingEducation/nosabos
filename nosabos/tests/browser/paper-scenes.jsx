// The bigger paper pictures, side by side on a light and a dark page.
// /tests/browser/paper-scenes.html?only=heart&wide=460
import { createRoot } from "react-dom/client";
import { PaperScene } from "../../src/paperIcons/scene";
import * as landing from "../../src/paperIcons/landingScenes";
import { notebook, pencil } from "../../src/paperIcons/notebook";

const query = new URLSearchParams(window.location.search), only = query.get("only"), wide = Number(query.get("wide")) || 0;
const list = Object.entries({ ...landing, notebook, pencil }).filter(([name]) => !only || name === only);
createRoot(document.getElementById("root")).render(
  <>
    {["#f8f0e6", "#0b1220"].map((tone) => (
      <div key={tone} style={{ background: tone, padding: 16, display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center" }}>
        {list.map(([name, scene]) => <PaperScene key={name} scene={scene} style={{ width: wide || (scene.w > 400 ? 360 : 216), height: "auto" }} />)}
      </div>
    ))}
  </>,
);
