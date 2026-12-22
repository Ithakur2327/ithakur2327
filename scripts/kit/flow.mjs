// Diagram engine. A connector is drawn from the edge of one box to the edge of the next, and boxes are painted after the
// connectors, so the moving light (a shine plus optional tiny dots) can only ever travel on the line, never inside a box.
import { K, NF, f, g3, T, MO, measure } from "./core.mjs";
import { mix } from "../lib/color.mjs";
import { icon, brandColor } from "../lib/svg.mjs";

// Every diagram gets its own base and highlight colour (set before drawing); phones draw a lighter version (no dots, no glow).
let PAL = { base: K.blue, hi: K.teal, baseHi: mix(K.blue, "#ffffff", .45) }, LITE = false;
export function setPal(base, hi, lite = false) { PAL = { base, hi, baseHi: mix(base, "#ffffff", .45) }; LITE = lite; }

const DARK = "#0b0e14";
const bnd = (n, t) => {
  const dx = t[0] - n.x, dy = t[1] - n.y;
  if (!dx && !dy) return [n.x, n.y];
  if (n.shape === "circle") { const L = Math.hypot(dx, dy); return [n.x + dx / L * n.r, n.y + dy / L * n.r]; }
  const k = n.shape === "diamond" ? 1 / (Math.abs(dx) / (n.w / 2) + Math.abs(dy) / (n.h / 2)) : 1 / Math.max(Math.abs(dx) / (n.w / 2), Math.abs(dy) / (n.h / 2));
  return [n.x + dx * k, n.y + dy * k];
};
const plen = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
function rpath(p, r = 5) {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), rr = Math.min(r, l1 / 2, l2 / 2);
    d += `L${f(b[0] + (a[0] - b[0]) / l1 * rr)} ${f(b[1] + (a[1] - b[1]) / l1 * rr)}Q${f(b[0])} ${f(b[1])} ${f(b[0] + (c[0] - b[0]) / l2 * rr)} ${f(b[1] + (c[1] - b[1]) / l2 * rr)}`;
  }
  return d + `L${f(p[p.length - 1][0])} ${f(p[p.length - 1][1])}`;
}
function arrow(tip, from, c) {
  const dx = tip[0] - from[0], dy = tip[1] - from[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s = 4.2;
  return `<path d="M${f(tip[0])} ${f(tip[1])}L${f(tip[0] - ux * s - uy * s * .55)} ${f(tip[1] - uy * s + ux * s * .55)}L${f(tip[0] - ux * s + uy * s * .55)} ${f(tip[1] - uy * s - ux * s * .55)}Z" fill="${c}" fill-opacity=".9"/>`;
}

// One travelling shine (+ tiny dot) per connector: glide along the path, rest, repeat. Phases are spread with negative begin times.
function lights(d, L, i, c, hi, dots, phase) {
  const dur = Math.max(1.8, L / 34), per = dur + 1.4 + (i % 3) * .45, g = dur / per, bg = -(((i * .83) + phase * per) % per), Ls = Math.min(16, L * .5);
  const sh = (w, op, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${f(Ls)} ${f(L + Ls)}" stroke-dashoffset="${f(Ls)}"><animate attributeName="stroke-dashoffset" values="${f(Ls)};${f(-L)};${f(-L)}" keyTimes="0;${g3(g)};1" dur="${g3(per)}s" begin="${g3(bg)}s" repeatCount="indefinite"/></path>`;
  let s = (LITE ? "" : sh(4, .28, c)) + sh(1.6, 1, hi);
  if (dots && !LITE) {
    const t = `dur="${g3(per)}s" begin="${g3(bg + .25)}s" repeatCount="indefinite"`;
    const m = Math.min(.35, 5 / L); // the dot only travels the stretch that is at least 5px away from both boxes
    const mot = `<animateMotion ${t} keyPoints="${g3(m)};${g3(1 - m)};${g3(1 - m)}" keyTimes="0;${g3(g)};1" calcMode="linear" path="${d}"/><animate attributeName="opacity" ${t} values="0;1;1;0;0" keyTimes="0;${g3(g * .12)};${g3(g * .88)};${g3(g)};1"/>`;
    s += `<circle r="3.2" fill="${c}" fill-opacity=".25" opacity="0">${mot}</circle><circle r="1.3" fill="#fff" opacity="0">${mot}</circle>`;
  }
  return s;
}

function label(o) {
  if (!o.label) return "";
  const ls = o.label.split("\n"), s = o.size ?? 8.5;
  if (o.sub) return T(o.label, o.x, o.y - 1, { size: s, weight: 600, anchor: "middle" }) + MO(o.sub, o.x, o.y + 9.5, { size: 7.5, anchor: "middle" });
  const lh = s * 1.2, y0 = o.y - (ls.length - 1) * lh / 2 + s * .35;
  return ls.map((l, i) => T(l, o.x, y0 + i * lh, { size: s, weight: 600, anchor: "middle" })).join("");
}
function node(o) {
  if (o.draw) return o.draw(o);
  const st = o.tone === "gold" ? PAL.hi : o.tone === "ghost" ? K.mist : PAL.base, so = o.tone === "gold" ? .85 : o.tone === "ghost" ? .5 : .6;
  const S1 = `fill="${NF}" stroke="${st}" stroke-opacity="${so}" stroke-width="1"${o.tone === "ghost" ? ' stroke-dasharray="2.5 3"' : ""}`;
  const x0 = o.x - o.w / 2, y0 = o.y - o.h / 2;
  const cap = o.cap ? MO(o.cap, o.x, o.capY ?? o.y + o.h / 2 + 11, { anchor: "middle" }) : "";
  if (o.shape === "circle") return `<circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${o.solid ? st : NF}" stroke="${st}"/>${o.solid ? `<circle cx="${o.x}" cy="${o.y}" r="${o.r * .4}" fill="${DARK}"/>` : ""}${cap}`;
  if (o.shape === "diamond") return `<polygon points="${o.x},${y0} ${o.x + o.w / 2},${o.y} ${o.x},${y0 + o.h} ${x0},${o.y}" ${S1} stroke-linejoin="round"/>${label(o)}`;
  if (o.shape === "cyl") { const ry = 5, rx = o.w / 2; return `<path d="M${x0} ${y0 + ry}V${y0 + o.h - ry}A${rx} ${ry} 0 0 0 ${x0 + o.w} ${y0 + o.h - ry}V${y0 + ry}" ${S1}/><ellipse cx="${o.x}" cy="${y0 + ry}" rx="${rx}" ry="${ry}" fill="#252d44" stroke="${st}" stroke-opacity="${so}"/>${label({ ...o, y: o.y + 3 })}`; }
  if (o.shape === "chip") return `<rect x="${x0}" y="${y0}" width="${o.w}" height="${o.h}" rx="${o.h / 2}" ${S1}/>${o.dot ? `<circle cx="${x0 + 9}" cy="${o.y}" r="2.2" fill="${PAL.hi}"/>` : ""}${T(o.label, o.x + (o.dot ? 5 : 0), o.y + 2.8, { size: o.size ?? 8, font: "mono", weight: 500, fill: o.tone === "gold" ? PAL.hi : PAL.baseHi, anchor: "middle" })}`;
  if (o.shape === "custom") return o.draw(o);
  return `<rect x="${x0}" y="${y0}" width="${o.w}" height="${o.h}" rx="5" ${S1}/>${label(o)}`;
}

export function flow(nodes, edges, { under = "", over = "", dots = true } = {}) {
  nodes.forEach((o) => { if (o.shape === "circle") o.w = o.h = 2 * o.r; });
  const N = Object.fromEntries(nodes.map((o) => [o.id, o])), pt = (v) => (Array.isArray(v) ? { x: v[0], y: v[1], shape: "circle", r: 0 } : N[v]);
  let u = under;
  edges.forEach((e, i) => {
    const A = pt(e.from), B = pt(e.to), via = e.via || [];
    const p = [bnd(A, via[0] || [B.x, B.y]), ...via, bnd(B, via[via.length - 1] || [A.x, A.y])];
    const c = e.tone === "gold" ? PAL.hi : PAL.base, hi = mix(c, "#ffffff", .82), d = rpath(p), L = plen(p);
    u += `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${e.dash ? .55 : .45}" stroke-width="1.1"${e.dash ? ' stroke-dasharray="3 3.5"' : ""} stroke-linecap="round"/>`;
    if (!e.noArrow) {
      u += lights(d, L, i, c, hi, dots && e.dots !== false, 0);
      if (e.bi) u += lights(rpath([...p].reverse()), L, i, c, hi, dots && e.dots !== false, .5);
      if (e.arrow !== false) u += arrow(p[p.length - 1], p[p.length - 2], c) + (e.bi ? arrow(p[0], p[1], c) : "");
    }
    if (e.label) u += MO(e.label.t, e.label.x, e.label.y, { anchor: e.label.anchor ?? "middle", fill: e.tone === "gold" ? PAL.hi : PAL.baseHi });
  });
  return u + nodes.map(node).join("") + over;
}

// ---- project diagrams (392 x 126 each) ----
const FLOWFORGE = () => flow([
  { id: "tr", x: 38, y: 74, w: 46, h: 24, label: "Trigger" }, { id: "su", x: 102, y: 74, w: 56, h: 24, label: "Supervisor" },
  { id: "ag", x: 178, y: 74, w: 62, h: 28, label: "Specialist\nagents", size: 8 },
  { id: "ap", shape: "diamond", x: 266, y: 74, w: 72, h: 48, tone: "gold", label: "Human\napproval", size: 7.5 },
  { id: "dn", shape: "circle", x: 358, y: 74, r: 6, solid: true, cap: "done", capY: 94 },
  { id: "mcp", shape: "chip", x: 178, y: 42, w: 56, h: 14, label: "MCP tools", tone: "ghost" },
  { id: "mon", shape: "chip", x: 52, y: 114, w: 68, h: 14, label: "monitoring", dot: true, tone: "ghost" },
  { id: "db", x: 240, y: 114, w: 280, h: 16, label: "PostgreSQL checkpoints", size: 8.5, tone: "ghost" },
], [
  { from: "tr", to: "su" }, { from: "su", to: "ag" }, { from: "ag", to: "ap" }, { from: "ap", to: "dn", label: { t: "approved", x: 327, y: 68 } },
  { from: "ap", to: "su", via: [[266, 20], [102, 20]], dash: 1, tone: "gold", label: { t: "rejected: plan again", x: 184, y: 15 } },
  { from: "mcp", to: "ag", dash: 1, noArrow: 1 }, { from: "su", to: [108, 106], dash: 1, noArrow: 1 }, { from: "ag", to: [178, 106], dash: 1, noArrow: 1 },
  { from: "ap", to: [266, 106], dash: 1, noArrow: 1 }, { from: "mon", to: "db", dash: 1, noArrow: 1 },
]);
const QUERYPILOT = () => flow([
  { id: "q", x: 36, y: 50, w: 52, h: 24, label: "Question" }, { id: "gn", x: 110, y: 50, w: 56, h: 26, label: "Generate\nSQL", size: 8 },
  { id: "va", shape: "diamond", x: 188, y: 50, w: 70, h: 46, tone: "gold", label: "SQLGlot\ncheck", size: 7.5 },
  { id: "rv", x: 280, y: 50, w: 58, h: 26, tone: "gold", label: "Human\nreview", size: 8 }, { id: "rn", x: 280, y: 100, w: 60, h: 26, label: "Run on\nyour DB", size: 8 },
  { id: "ex", x: 198, y: 100, w: 58, h: 26, label: "Explain\nresult", size: 8 }, { id: "yo", shape: "circle", x: 130, y: 100, r: 6, solid: true, cap: "you", capY: 120 },
  { id: "c1", shape: "chip", x: 356, y: 78, w: 46, h: 13, label: "DuckDB", size: 7.5, tone: "ghost" }, { id: "c2", shape: "chip", x: 356, y: 98, w: 46, h: 13, label: "MySQL", size: 7.5, tone: "ghost" },
  { id: "c3", shape: "chip", x: 358, y: 118, w: 58, h: 13, label: "PostgreSQL", size: 7.5, tone: "ghost" },
], [
  { from: "q", to: "gn" }, { from: "gn", to: "va" }, { from: "va", to: "rv", label: { t: "valid", x: 237, y: 43 } }, { from: "rv", to: "rn" }, { from: "rn", to: "ex" }, { from: "ex", to: "yo" },
  { from: "va", to: "gn", via: [[188, 16], [110, 16]], dash: 1, tone: "gold", label: { t: "invalid: self-correct", x: 149, y: 11 } },
  { from: "rn", to: "c1", via: [[320, 100], [320, 78]], dash: 1, noArrow: 1 }, { from: "rn", to: "c2", dash: 1, noArrow: 1 }, { from: "rn", to: "c3", via: [[320, 100], [320, 118]], dash: 1, noArrow: 1 },
]);
const IVISION = () => flow([
  { id: "d", x: 60, y: 36, w: 62, h: 26, label: "Your\nsources", size: 8 }, { id: "e", x: 150, y: 36, w: 62, h: 26, label: "Chunk +\nembed", size: 8 },
  { id: "v", shape: "cyl", x: 244, y: 36, w: 60, h: 38, label: "Qdrant\nvector DB", size: 7.5 }, { id: "q", x: 60, y: 98, w: 62, h: 24, label: "Question" },
  { id: "r", x: 150, y: 98, w: 62, h: 26, label: "Retrieve\ntop-k", size: 8 }, { id: "l", x: 244, y: 98, w: 52, h: 26, tone: "gold", label: "LLM", sub: "Groq" },
  { id: "a", x: 334, y: 98, w: 66, h: 28, label: "Answer\n+ sources", size: 8 },
], [
  { from: "d", to: "e" }, { from: "e", to: "v" }, { from: "q", to: "r" }, { from: "r", to: "l" }, { from: "l", to: "a" },
  { from: "v", to: "r", via: [[244, 68], [150, 68]], dash: 1, tone: "gold", label: { t: "matching chunks", x: 197, y: 63 } },
]);
function HEALTH() {
  const xs = [52, 148, 244, 340], cy = 61, w = 66, h = 66, ttl = ["Intake", "Risk score", "Prevention", "Trends"];
  const frame = (o, i, inner) => `<rect x="${o.x - w / 2}" y="${o.y - h / 2}" width="${w}" height="${h}" rx="9" fill="${NF}" stroke="${i === 2 ? PAL.hi : PAL.base}" stroke-opacity="${i === 2 ? .85 : .6}"/>${inner}${T(ttl[i], o.x, o.y + h / 2 - 8, { size: 8.5, weight: 600, anchor: "middle" })}`;
  const arc = (x, y, r, a0, a1) => { const p = (a) => [x + r * Math.cos(Math.PI - a), y - r * Math.sin(Math.PI - a)], [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${f(x0)} ${f(y0)}A${r} ${r} 0 0 1 ${f(x1)} ${f(y1)}`; };
  const row = [0, 1, 2];
  const draw = [
    (o) => row.map((k) => { const yy = o.y - 20 + k * 11; return `<rect x="${o.x - 22}" y="${yy - 4}" width="44" height="8" rx="4" fill="none" stroke="${PAL.baseHi}" stroke-opacity=".6"/><circle cx="${o.x - 17.5}" cy="${yy}" r="1.5" fill="${PAL.hi}"/><path d="M${o.x - 12} ${yy}h${[20, 14, 17][k]}" stroke="${PAL.baseHi}" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>`; }).join(""),
    // the gauge needle sweeps gently around the risk value
    (o) => `<path d="${arc(o.x, o.y + 4, 17, 0, Math.PI)}" fill="none" stroke="#2A3146" stroke-width="5" stroke-linecap="round"/><path d="${arc(o.x, o.y + 4, 17, 0, Math.PI * .62)}" fill="none" stroke="${PAL.base}" stroke-width="5" stroke-linecap="round"/><path d="${arc(o.x, o.y + 4, 17, Math.PI * .62, Math.PI * .86)}" fill="none" stroke="${PAL.hi}" stroke-width="5" stroke-linecap="round"/><g transform="translate(${o.x} ${o.y + 4})"><g><animateTransform attributeName="transform" type="rotate" values="-8;6;-8" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="5s" repeatCount="indefinite"/><path d="M0 0l13 -6" stroke="${K.pearl}" stroke-width="1.6" stroke-linecap="round"/></g><circle r="2.5" fill="${K.pearl}"/></g>`,
    (o) => row.map((k) => { const yy = o.y - 18 + k * 11; return `<path d="M${o.x - 21} ${yy}l2.6 2.6 5-5.8" fill="none" stroke="${PAL.hi}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M${o.x - 9} ${yy}h${[28, 22, 25][k]}" stroke="${PAL.baseHi}" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>`; }).join(""),
    (o) => { const pts = [[-22, 4], [-13, -4], [-5, 1], [4, -11], [13, -6], [22, -18]].map(([a, b]) => [o.x + a, o.y - 4 + b]), d = pts.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(""), l = pts[5]; return `<path d="M${o.x - 24} ${o.y + 12}H${o.x + 24}" stroke="#3C4663"/><path d="${d}L${l[0]} ${o.y + 12}L${pts[0][0]} ${o.y + 12}Z" fill="${PAL.base}" fill-opacity=".2"/><path d="${d}" fill="none" stroke="${PAL.baseHi}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${l[0]}" cy="${l[1]}" r="2.6" fill="${PAL.hi}"><animate attributeName="r" values="2.6;3.4;2.6" dur="2.6s" repeatCount="indefinite"/></circle>`; },
  ];
  const nodes = xs.map((x, i) => ({ id: "n" + i, shape: "custom", x, y: cy, w, h, draw: (o) => frame(o, i, draw[i](o)) }));
  nodes.push({ id: "ll", shape: "chip", x: 244, y: 13, w: 34, h: 13, label: "LLM", tone: "gold", size: 8 }, { id: "ml", shape: "chip", x: 148, y: 13, w: 58, h: 13, label: "ML models", tone: "gold", size: 8 });
  const cap = [["lifestyle,", "family history"], ["disease risk", "per condition"], ["plan written", "by an LLM"], ["metrics over", "time"]].map((c, i) => MO(c[0], xs[i], 108, { anchor: "middle" }) + MO(c[1], xs[i], 118, { anchor: "middle" })).join("");
  return flow(nodes, [{ from: "n0", to: "n1" }, { from: "n1", to: "n2" }, { from: "n2", to: "n3" }, { from: "ll", to: "n2", dash: 1, tone: "gold", noArrow: 1 }, { from: "ml", to: "n1", dash: 1, tone: "gold", noArrow: 1 }], { over: cap, dots: false });
}
// Same family, different accents: every project keeps a cool base and gets its own highlight colour.
export const PALS = { flowforge: ["#7C9BFF", "#2DD4BF"], querypilot: ["#6FB6FF", "#E4779A"], ivision: ["#5ED0E8", "#A78BFA"], healthnex: ["#4FD1A8", "#E4779A"] };
const draw = (id, fn) => (lite = false) => { setPal(PALS[id][0], PALS[id][1], lite); return fn(); };
export const DIAG = { flowforge: draw("flowforge", FLOWFORGE), querypilot: draw("querypilot", QUERYPILOT), ivision: draw("ivision", IVISION), healthnex: draw("healthnex", HEALTH) };

// ---- hero: my path so far. A route map of the person, not an architecture: stations joined by a line, lights only on the line. ----
export function journey(items, mode, nowIdx, lite) {
  const h = mode === "h", n = items.length;
  setPal(K.blue, K.teal, lite);
  const pos = items.map((_, i) => (h ? [20 + i * 85, i % 2 ? 76 : 126] : [30, 26 + i * 52]));
  const nodes = items.map((it, i) => {
    const [x, y] = pos[i], now = i === nowIdx, future = i > nowIdx, r = now ? 8.5 : 6, col = now ? K.acc : future ? K.teal : K.blue;
    return { id: "s" + i, shape: "circle", x, y, r, draw: () => `<circle cx="${x}" cy="${y}" r="${r}" fill="${NF}" stroke="${col}" stroke-width="${now ? 1.7 : 1.4}"${future ? ' stroke-dasharray="2.5 2.5"' : ""}/><circle cx="${x}" cy="${y}" r="${now ? 3.6 : 2.4}" fill="${col}" fill-opacity="${future ? .55 : 1}"/>` + (now ? `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${col}"><animate attributeName="r" values="${r};${r + 8};${r}" dur="2.4s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".7;0;.7" dur="2.4s" repeatCount="indefinite"/></circle>` : "") };
  });
  let lab = "";
  items.forEach((it, i) => {
    const [x, y] = pos[i], now = i === nowIdx, tc = now ? K.accHi : K.pearl;
    if (h) {
      const low = i % 2 === 0, an = i === 0 ? "start" : i === n - 1 ? "end" : "middle", lx = i === 0 ? x - 8 : i === n - 1 ? x + 8 : x;
      lab += T(it.label, lx, low ? y + 27 : y - 27, { size: 10.5, weight: 600, fill: tc, anchor: an }) + MO(it.sub, lx, low ? y + 38 : y - 16, { size: 8, anchor: an });
    } else lab += T(it.label, 54, y - 1, { size: 14, weight: 600, fill: tc }) + MO(it.sub, 54, y + 13, { size: 10.5 });
  });
  const edges = items.slice(1).map((_, i) => ({ from: "s" + i, to: "s" + (i + 1), arrow: false, ...(i + 1 > nowIdx ? { tone: "gold", dash: 1 } : {}) }));
  return flow(nodes, edges, { over: lab, dots: !lite });
}

// ---- hero: a full-stack GenAI + agentic pipeline. A request enters on the left, an agent loop plans and calls tools
// (RAG, DB, APIs), the LLM answers, and the result returns to the user. Lights travel the lines only.
export function thinking() {
  setPal(K.blue, K.teal, false);
  // how I approach a problem: four steps across the top, with what each step produces underneath. Lights run along the arrows.
  const X = (c) => 6 + c * 100, Y1 = 46, Y2 = 136, W = 88, H = 42;
  const cards = [
    { id: "p", x: X(0), y: Y1, w: W, h: H, label: "Problem", sub: "real users" },
    { id: "a", x: X(1), y: Y1, w: W, h: H, label: "Approach", sub: "plan first" },
    { id: "b", x: X(2), y: Y1, w: W, h: H, label: "Build", sub: "ship in slices" },
    { id: "v", x: X(3), y: Y1, w: W, h: H, tone: "gold", label: "Verify", sub: "tests · evals" },
    { id: "o1", x: X(0), y: Y2, w: W, h: 34, label: "requirements", sub: "a clear goal" },
    { id: "o2", x: X(1), y: Y2, w: W, h: 34, label: "architecture", sub: "agents · RAG" },
    { id: "o3", x: X(2), y: Y2, w: W, h: 34, label: "full-stack", sub: "API · UI · data" },
    { id: "o4", x: X(3), y: Y2, w: W, h: 34, label: "feedback", sub: "measure, fix" },
  ];
  const edges = [
    { from: "p", to: "a" }, { from: "a", to: "b" }, { from: "b", to: "v" },
    { from: "p", to: "o1", bi: 0, dash: 1, dots: false, arrow: false }, { from: "a", to: "o2", dash: 1, dots: false, arrow: false },
    { from: "b", to: "o3", dash: 1, dots: false, arrow: false }, { from: "v", to: "o4", dash: 1, dots: false, arrow: false },
    { from: [X(3) + 46, Y1], to: [X(2) + 46, Y1], via: [[X(3) + 46, Y1 - 16], [X(2) + 46, Y1 - 16]], tone: "gold", dash: 1, noArrow: false, label: { t: "loop", x: X(2) + 94, y: Y1 - 22, anchor: "middle" } },
  ];
  return flow(cards.map((c) => ({ ...c, shape: "rect" })), edges, { over: MO("how I approach a problem", 190, 194, { anchor: "middle", size: 8, fill: K.dim }) });
}

// ---- hero: a square-cornered loop. Four steps sit at the middle of each side of a rounded rectangle. A light runs round the loop,
// a gold progress arc travels the outer track, and small satellites circle an inner track around the hub.
export function loopDiagram(cx, cy, hw, hh, steps) {
  setPal(K.blue, K.teal, false);
  const rr = 30;
  const rect = (w, h, r) => `M${f(cx - w + r)} ${f(cy - h)}H${f(cx + w - r)}A${r} ${r} 0 0 1 ${f(cx + w)} ${f(cy - h + r)}V${f(cy + h - r)}A${r} ${r} 0 0 1 ${f(cx + w - r)} ${f(cy + h)}H${f(cx - w + r)}A${r} ${r} 0 0 1 ${f(cx - w)} ${f(cy + h - r)}V${f(cy - h + r)}A${r} ${r} 0 0 1 ${f(cx - w + r)} ${f(cy - h)}Z`;
  const perim = (w, h, r) => 2 * (2 * (w - r) + 2 * (h - r)) + 2 * Math.PI * r;
  const loopD = rect(hw, hh, rr), L = perim(hw, hh, rr);
  const outD = rect(hw + 24, hh + 24, rr + 6), inD = rect(44, 28, 12);
  let u = "";
  // outer progress track: faint, with a gold arc travelling round it (pathLength 100 keeps the arc length simple)
  u += `<path d="${outD}" fill="none" stroke="${PAL.base}" stroke-opacity=".12" stroke-width="1"/>`;
  u += `<path d="${outD}" fill="none" stroke="${PAL.hi}" stroke-width="1.6" stroke-linecap="round" pathLength="100" stroke-dasharray="22 100"><animate attributeName="stroke-dashoffset" values="0;-100" dur="9s" repeatCount="indefinite"/></path>`;
  // inner tool track: dashed, with four satellites moving round it
  u += `<path d="${inD}" fill="none" stroke="${PAL.base}" stroke-opacity=".28" stroke-width="1" stroke-dasharray="2 4"/>`;
  u += [0, 1, 2, 3].map((k) => `<circle r="2.4" fill="${PAL.baseHi}" fill-opacity="${k % 2 ? .9 : .5}"><animateMotion dur="14s" begin="-${(k * 3.5).toFixed(1)}s" repeatCount="indefinite" path="${inD}"/></circle>`).join("")
;
  // the loop of steps, with two lights running round it
  u += `<path d="${loopD}" fill="none" stroke="${PAL.base}" stroke-opacity=".4" stroke-width="1.2"/>` + lights(loopD, L, 0, PAL.base, "#EAF0FF", true, 0) + lights(loopD, L, 1, PAL.hi, "#EAF0FF", true, .5);
  // hub
  u += `<circle cx="${cx}" cy="${cy}" r="19" fill="${NF}" stroke="${PAL.base}" stroke-opacity=".6"/><circle cx="${cx}" cy="${cy}" r="4" fill="${PAL.hi}"><animate attributeName="r" values="3;5.5;3" dur="2.8s" repeatCount="indefinite"/></circle>`;
  const pos = [[cx, cy - hh], [cx + hw, cy], [cx, cy + hh], [cx - hw, cy]];
  steps.forEach((s, i) => {
    const [x, y] = pos[i];
    u += node({ shape: "rect", x, y, w: 104, h: 42, tone: s.tone, label: s.label, sub: s.sub, size: 9.5 });
    u += `<circle cx="${f(x - 46)}" cy="${f(y - 21)}" r="8" fill="${s.tone === "gold" ? PAL.hi : PAL.base}"/>` + T(String(i + 1).padStart(2, "0"), f(x - 46), f(y - 18), { size: 7.5, weight: 700, anchor: "middle", fill: "#05070C" });
  });
  return u;
}

// ---- hero: what I can build, as a small architecture: frontend, backend and deployment, with the agent and RAG layer and design.
export function archDiagram(SW) {
  setPal(K.blue, K.teal, false);
  // a request enters at the top left and flows right, then down into retrieval and the model; deployment hosts the frontend
  const X = [37, 37 + (SW - 74) / 3, 37 + 2 * (SW - 74) / 3, 37 + (SW - 74)], Y = [40, 118, 196], W = 70, H = 36;
  const N = (id, x, y, label, tone, extra = {}) => ({ id, shape: "rect", x, y, w: W, h: H, label, size: 8.5, tone, ...extra });
  const nodes = [
    N("u", X[0], Y[0], "User"),
    N("fe", X[1], Y[0], "Frontend"),
    N("be", X[2], Y[0], "Backend\nAPI"),
    N("ag", X[3], Y[0], "Agent"),
    N("vd", X[2], Y[1], "Vector\nDB"),
    N("rg", X[3], Y[1], "RAG"),
    N("lm", X[3], Y[2], "LLM", "gold"),
    N("dp", (X[0] + X[1]) / 2, Y[2], "Deployment", "", { w: X[1] - X[0] + W + 4, sub: "Docker · AWS", label: "Deployment" }),
  ];
  const edges = [
    { from: "u", to: "fe" }, { from: "fe", to: "be" }, { from: "be", to: "ag" },
    { from: "ag", to: "rg" }, { from: "rg", to: "vd" }, { from: "rg", to: "lm" },
    { from: [X[1], Y[0] + H / 2], to: [X[1], Y[2] - H / 2], dash: 1, arrow: false },
  ];
  return flow(nodes, edges, { over: MO("one request, end to end", SW / 2, 224, { anchor: "middle", size: 8, fill: K.dim }) });
}

// ---- hero: a small hub. "me" sits in the middle and six things I work with hang off it; lights travel out along each spoke.
export function hubDiagram(SW, SH) {
  setPal(K.blue, K.teal, false);
  const cx = SW / 2, cy = SH / 2, rx = SW / 2 - 52, ry = SH / 2 - 24;
  const items = [["Frontend", ""], ["Backend", ""], ["Agents", "gold"], ["RAG", ""], ["Deployment", ""], ["System design", ""]];
  const ang = [-90, -30, 30, 90, 150, 210];
  const nodes = [{ id: "me", shape: "circle", x: cx, y: cy, r: 20 }], edges = [];
  items.forEach(([label, tone], i) => {
    const a = (ang[i] * Math.PI) / 180;
    nodes.push({ id: "n" + i, shape: "rect", x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), w: 96, h: 26, label, size: 8.5, tone });
    edges.push({ from: "me", to: "n" + i });
  });
  return flow(nodes, edges, { over: T("me", cx, cy + 3.5, { size: 10.5, weight: 700, anchor: "middle", fill: "#fff" }) });
}

// ---- the agent core: an arc reactor. A segmented ring turns slowly around a bright core that breathes.
function reactor(o) {
  const x = o.x, y = o.y, R = 22, c = PAL.hi, base = PAL.base;
  return `<circle cx="${x}" cy="${y}" r="${R}" fill="${NF}" stroke="${c}" stroke-width="1.6" stroke-opacity=".9"/>`
    + `<circle cx="${x}" cy="${y}" r="${R - 5}" fill="none" stroke="${base}" stroke-width="2" stroke-dasharray="6 5" stroke-opacity=".9"><animateTransform attributeName="transform" type="rotate" from="0 ${x} ${y}" to="360 ${x} ${y}" dur="10s" repeatCount="indefinite"/></circle>`
    + `<circle cx="${x}" cy="${y}" r="9" fill="${c}" fill-opacity=".22"/>`
    + `<circle cx="${x}" cy="${y}" r="5" fill="${c}"><animate attributeName="r" values="4;6.5;4" dur="2.6s" repeatCount="indefinite"/></circle>`
    + `<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`;
}

// ---- hero (desktop): one compact flow under the name. Mono chips and small dots instead of big boxes; the reactor at its
// centre is the agents core. idea -> design -> frontend/backend -> agents -> test -> launch, with RAG feeding the agents.
export function flowHero() {
  setPal(K.blue, K.teal, false);
  const nodes = [
    { id: "id", shape: "circle", x: 14, y: 46, r: 6, solid: true, cap: "idea", capY: 62 },
    { id: "de", shape: "chip", x: 100, y: 46, w: 62, h: 22, label: "design", size: 8.5 },
    { id: "fe", shape: "chip", x: 228, y: 22, w: 84, h: 22, label: "frontend", size: 8.5 },
    { id: "be", shape: "chip", x: 228, y: 70, w: 84, h: 22, label: "backend", size: 8.5 },
    { id: "ag", shape: "custom", x: 320, y: 46, w: 36, h: 36, draw: reactor },
    { id: "rg", shape: "chip", x: 320, y: 98, w: 56, h: 22, label: "RAG", size: 8.5 },
    { id: "te", shape: "diamond", x: 398, y: 46, w: 46, h: 32, tone: "gold", label: "test", size: 8 },
    { id: "ln", shape: "circle", x: 466, y: 46, r: 6, solid: true, cap: "launch", capY: 62 },
  ];
  const edges = [
    { from: "id", to: "de" }, { from: "de", to: "fe" }, { from: "de", to: "be" }, { from: "fe", to: "ag" }, { from: "be", to: "ag" },
    { from: "ag", to: "te" }, { from: "te", to: "ln" }, { from: "ag", to: "rg", bi: true },
    { from: "te", to: "de", via: [[398, 118], [100, 118]], dash: 1, tone: "gold", label: { t: "fix", x: 250, y: 116 } },
  ];
  return flow(nodes, edges, { over: MO("agents", 320, 20, { anchor: "middle", size: 8, fill: K.aqua }) + MO("open for roles", 466, 84, { anchor: "middle", size: 8, fill: K.teal }) });
}

// ---- hero (phone): the same flow, stacked to fit a narrow card. The fix loop is left out here to keep the phone clean.
export function flowMobile() {
  setPal(K.blue, K.teal, false);
  const nodes = [
    { id: "id", shape: "circle", x: 34, y: 30, r: 7, solid: true, cap: "idea", capY: 46 },
    { id: "de", shape: "rect", x: 132, y: 30, w: 84, h: 28, label: "design", size: 9 },
    { id: "fe", shape: "rect", x: 88, y: 96, w: 112, h: 32, label: "frontend", sub: "React · Next.js" },
    { id: "be", shape: "rect", x: 252, y: 96, w: 112, h: 32, label: "backend", sub: "FastAPI · Node" },
    { id: "ag", shape: "custom", x: 170, y: 166, w: 44, h: 44, draw: reactor },
    { id: "rg", shape: "rect", x: 292, y: 166, w: 72, h: 26, label: "RAG", size: 9 },
    { id: "te", shape: "diamond", x: 170, y: 224, w: 60, h: 36, tone: "gold", label: "test", size: 8.5 },
    { id: "ln", shape: "circle", x: 262, y: 224, r: 7, solid: true, cap: "launch", capY: 240 },
  ];
  const edges = [
    { from: "id", to: "de" }, { from: "de", to: "fe" }, { from: "de", to: "be" }, { from: "fe", to: "ag" }, { from: "be", to: "ag" },
    { from: "ag", to: "te" }, { from: "te", to: "ln" }, { from: "ag", to: "rg", bi: true },
  ];
  return flow(nodes, edges, { over: MO("agents", 130, 170, { anchor: "end", size: 8.5, fill: K.aqua }) + MO("open for roles", 262, 196, { anchor: "middle", size: 8.5, fill: K.teal }) });
}
