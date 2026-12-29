import { createElement } from "react";
import { createRoot } from "react-dom/client";
import * as flags from "../../src/paperIcons/flags";

// Every flag at the sizes the app shows them, on a light and a dark page
const row = (size) => <div key={size} style={{ display: "flex", gap: Math.max(10, size / 4), alignItems: "center" }}>{Object.entries(flags).map(([name, flag]) => createElement(flag, { key: name, width: size, height: size }))}</div>;
createRoot(document.getElementById("root")).render(["#fffdf9", "#0b1220"].map((bg) => <div key={bg} style={{ background: bg, padding: 24, display: "grid", gap: 22 }}>{[96, 40, 24, 14].map(row)}</div>));
