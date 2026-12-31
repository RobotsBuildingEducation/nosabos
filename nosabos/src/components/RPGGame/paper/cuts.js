// The few cuts most paper things are made of.
const quiet = { streaks: false };
export const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
// Colour, then the line round it
export function cut(b, d, color, w = 5.4, o) { b.fill(d, color, quiet); b.ink(d.replace(/Z/g, ""), w, { tip: 0.45, ...o }); const [x, y] = d.match(/-?[\d.]+/g); const z = d.replace(/Z/g, "").trim().match(/-?[\d.]+/g).slice(-2); if (/[LC]/.test(d) && d.includes("Z") && !/[HV][^LC]*$/.test(d.replace("Z", ""))) b.ink(`M${z[0]} ${z[1]}L${x} ${y}`, w, { tip: 0.45 }); }
export function slab(b, x, y, w, h, color, line = 5.2) { b.fill(rect(x, y, w, h), color, quiet); if (line) b.ink(`M${x - 2} ${y}H${x + w}M${x + w} ${y - 1}V${y + h + 1}M${x + w + 1} ${y + h}H${x}M${x} ${y + h + 1}V${y - 1}`, line, { tip: 0.45 }); }
export const oval = (x, y, rx, ry = rx) => { const k = 0.552; return `M${x} ${y - ry}C${x + rx * k} ${y - ry} ${x + rx} ${y - ry * k} ${x + rx} ${y}C${x + rx} ${y + ry * k} ${x + rx * k} ${y + ry} ${x} ${y + ry}C${x - rx * k} ${y + ry} ${x - rx} ${y + ry * k} ${x - rx} ${y}C${x - rx} ${y - ry * k} ${x - rx * k} ${y - ry} ${x} ${y - ry}`; };
export function disc(b, x, y, rx, ry, color, w = 5) { b.dot(x, y, rx, ry, color); if (w) b.ink(oval(x, y, rx, ry), w, { tip: 0.4, from: 0.04, to: 0.06 }); }
