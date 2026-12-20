// Hero card and link pills.
import { Canvas, LAY, K, f, fmt, T, MO, D, measure, glass } from "./core.mjs";
import { journey, archDiagram } from "./flow.mjs";
import { icon } from "../lib/svg.mjs";
import { LOGO_ON, lcSolved } from "./ui.mjs";

// The route map next to the name is about me: every stop comes from data/profile.json ("journey"), and {lc} is today's LeetCode count.
const ROUTE = [
  { label: "Studying", sub: "B.Tech CSE (AI) · NIET" },
  { label: "Practising", sub: "{lc} LeetCode problems" },
  { label: "Freelancing", sub: "full-stack · Dec 2025" },
  { label: "Building", sub: "agents · RAG · agentic AI", now: true },
  { label: "Open to roles", sub: "AI + full-stack" },
];

export function hero(P, S, L) {
  const d = L.k === "d", W = L.w, H = d ? 252 : 472, cv = new Canvas("hero", L, H + 10);
  glass(cv, 0, 0, W, H, d ? 20 : 18, `${P.name}, ${P.role}. ${P.tagline.join(" ")}`, { unique: true });
  const x0 = d ? 30 : 22, sz = d ? 10.5 : 11.5, hh = d ? 24 : 26, cy = d ? 196 : 148;
  let o = T(P.role, x0, d ? 54 : 38, { size: d ? 11.5 : 13, weight: 600, fill: K.aqua }) + T(P.name, x0 - 1, d ? 112 : 82, { size: d ? 41 : 37, font: "display", weight: 800, ls: -.9, fill: "#fff" });
  P.tagline.forEach((l, i) => (o += T(l, x0, d ? 146 + i * 22 : 112 + i * 21, { size: d ? 14.5 : 14.5, weight: 500 })));
  const c1 = 32 + measure(P.status, { size: sz, weight: 500 }), c2 = 36 + measure(P.location, { size: sz, weight: 500 }), x2 = x0 + c1 + 8, ty = cy + hh / 2 + sz * .36;
  const chip = (x, w) => `<rect x="${f(x)}" y="${cy}" width="${f(w)}" height="${hh}" rx="${hh / 2}" fill="rgba(0,0,0,.35)" stroke="url(#pr)"/>`;
  o += chip(x0, c1) + `<circle cx="${x0 + 12}" cy="${cy + hh / 2}" r="2.8" fill="${K.teal}"/><circle cx="${x0 + 12}" cy="${cy + hh / 2}" r="5.4" fill="none" stroke="${K.teal}" stroke-opacity=".4"><animate attributeName="r" values="3;8.5;3" dur="2.6s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".5;0;.5" dur="2.6s" repeatCount="indefinite"/></circle>` + T(P.status, x0 + 24, ty, { size: sz, weight: 500 });
  o += chip(x2, c2) + icon("pin", x2 + 11, cy + hh / 2 - 6, 12, K.aqua) + T(P.location, x2 + 27, ty, { size: sz, weight: 500 });
  cv.add(o, [0, 0, W, H], { defs: D.pr });

  const L1 = S.lc, plus = L1.live && L1.easy != null ? "" : L1.plus ? "+" : "";
  const items = (P.journey ?? ROUTE).map((j) => ({ ...j, sub: j.sub.replace("{lc}", fmt(lcSolved(L1)) + plus) }));
  const now = Math.max(0, items.findIndex((j) => j.now)), dg = journey(items, d ? "h" : "v", now, !d);
  // what I can build: a compact architecture beside the name, with a clear gap from the title
  const nameW = measure(P.name, { font: "display", weight: 800, size: 41 }) + 16, slotX = Math.round(x0 + nameW + 28), slotW = W - slotX - 18;
  const AW = Math.min(slotW, 350), AX = slotW - AW;
  if (d) cv.add(`<g transform="translate(${slotX + AX} 14)">${archDiagram(AW)}</g>`, [slotX + AX, 14, AW, 236]);
  else cv.add(MO("my path so far", x0, 196, { size: 9.5, fill: K.dim }) + `<g transform="translate(16 208)">${dg}</g>`, [0, 184, W, H - 184]);
  return cv;
}

// Solid link buttons in each platform's own colour (no glass). Each is its own image, so only the button itself is clickable.
const PILL = { portfolio: { bg: "#4F7CFF", fg: "#FFFFFF", edge: "#9DB8FF" }, linkedin: { bg: "#0A66C2", fg: "#FFFFFF", edge: "#3D8BE0" }, x: { bg: "#000000", fg: "#FFFFFF", edge: "#3A3F48" }, leetcode: { bg: "#FFA116", fg: "#1A1A1A", edge: "#FFC766" }, email: { bg: "#EA4335", fg: "#FFFFFF", edge: "#FF7A70" } };
export function pill(l) {
  const S = PILL[l.id] ?? PILL.portfolio, tw = measure(l.label, { size: 11.5, weight: 600 }), w = Math.ceil(13 + 13 + 8 + tw + 15), h = 32, m = 4, cv = new Canvas(`link-${l.id}`, LAY.d, h + 2 * m);
  cv.w = w + 2 * m;
  cv.add(`<rect x="${m}" y="${m}" width="${w}" height="${h}" rx="16" fill="${S.bg}" stroke="${S.edge}" stroke-opacity=".6"/>` + (LOGO_ON[l.id] ?? LOGO_ON.portfolio)(m + 14, m + 10.5) + T(l.label, m + 35, m + 21.5, { size: 11.5, weight: 600, fill: S.fg }), [0, 0, w + 2 * m, h + 2 * m]);
  return cv;
}
