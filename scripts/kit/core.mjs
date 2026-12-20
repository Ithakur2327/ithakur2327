// Shared drawing kit. Every panel is a Canvas of positioned items, drawn twice: a desktop layout (800 wide) and a mobile layout (400 wide).
// A Canvas is cut into slices so only real links (buttons, platform names) are clickable and everything else is plain, non-clickable image.
// The two layouts of a panel must be cut into the same rows and pieces (same skeleton), so one README markup can swap between them with <picture>.
import fs from "node:fs";
import path from "node:path";
import { txt, measure, wrap } from "../lib/type.mjs";

export { measure, wrap };
export const LAY = {
  d: { k: "d", w: 800, head: 50, marg: 18, padb: 16, inset: 24, minband: 62 }, // desktop: the README column is ~830px wide
  m: { k: "m", w: 400, head: 46, marg: 14, padb: 14, inset: 10, minband: 40 }, // phones (<= 640px wide): ~350px column, so 1 design px is ~0.9 real px
};
// Palette: blue is the base; teal and wine are the accents (no orange or pink anywhere).
export const K = { pearl: "#F4F6FD", mist: "#C5CCE0", dim: "#9AA4BE", blue: "#8FAEFF", aqua: "#C2D3FF", acc: "#B3375A", accHi: "#E4779A", wine: "#B3375A", wineLo: "#7A1F3A", teal: "#2DD4BF", tealHi: "#99F6E4", vio: "#A78BFA" };
export const NF = "rgba(6,8,13,.88)"; // fill of diagram nodes
export const f = (v) => Math.round(v * 10) / 10;
export const g3 = (v) => Math.round(v * 1000) / 1000;
export const fmt = (v) => Math.round(v).toLocaleString("en-US");
export const T = (s, x, y, o = {}) => txt(s, { x, y, size: 11, fill: K.pearl, ...o });
export const MO = (s, x, y, o = {}) => txt(s, { x, y, size: 8, font: "mono", weight: 500, fill: K.mist, ...o });

// Gradients several panels share. An item that uses one passes it as `defs`.
export const D = {
  cor: `<linearGradient id="cor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4779A"/><stop offset=".5" stop-color="#B3375A"/><stop offset="1" stop-color="#7A1F3A"/></linearGradient>`,
  blu: `<linearGradient id="blu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#C9D8FF"/><stop offset="1" stop-color="#7C9BFF"/></linearGradient>`,
  btn: `<linearGradient id="btn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4DE8D4"/><stop offset="1" stop-color="#17B8A5"/></linearGradient>`,
  pr: `<linearGradient id="pr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/></linearGradient>`,
};

Object.assign(D, {
  brn: `<linearGradient id="brn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0BC86"/><stop offset=".5" stop-color="#C98446"/><stop offset="1" stop-color="#8F5222"/></linearGradient>`,
  // metallic title: a bright top, a cool band across the middle, a soft lower reflection (dark page), and its darker twin (light page)
  mt: `<linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".42" stop-color="#E4ECFF"/><stop offset=".5" stop-color="#9DB5F0"/><stop offset=".56" stop-color="#F2F6FF"/><stop offset="1" stop-color="#B8C9F2"/></linearGradient>`,
  mtL: `<linearGradient id="mtL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B6B8C"/><stop offset=".45" stop-color="#2A3550"/><stop offset=".5" stop-color="#6E80A8"/><stop offset=".56" stop-color="#3C4C70"/><stop offset="1" stop-color="#55648A"/></linearGradient>`,
});

export class Canvas {
  constructor(name, L, h) { this.name = name; this.L = L; this.w = L.w; this.h = h; this.items = []; this.links = []; this.cuts = []; this.n = 0; }
  id(p = "i") { return `${p}${this.n++}`; }
  // the bbox only decides which slices an item is drawn into, so it is snapped outward to whole pixels (never clipped short)
  add(svg, bbox, o = {}) { const b = [Math.floor(bbox[0]), Math.floor(bbox[1]), Math.ceil(bbox[0] + bbox[2]) - Math.floor(bbox[0]), Math.ceil(bbox[1] + bbox[3]) - Math.floor(bbox[1])]; this.items.push({ svg, bbox: b, defs: o.defs ?? "", theme: o.theme }); return this; }
  // a clickable rectangle; x and w come from fractions of the canvas width, so desktop and mobile cut at the same places
  link(fx, fw, y, h, url, alt) { this.links.push({ x: Math.round(fx * this.w), y: Math.round(y), w: Math.round(fw * this.w), h: Math.round(h), url, alt }); }
  cut(y) { this.cuts.push(Math.round(y)); }
}

const hits = (it, [x, y, w, h]) => it.bbox[0] < x + w && it.bbox[0] + it.bbox[2] > x && it.bbox[1] < y + h && it.bbox[1] + it.bbox[3] > y;

// One slice of a canvas as a standalone SVG: only the items that touch the slice, only the defs they need.
export function crop(cv, box, theme) {
  const hit = cv.items.filter((it) => hits(it, box) && (!it.theme || it.theme === theme));
  const defs = [...new Set(hit.flatMap((i) => (Array.isArray(i.defs) ? i.defs : [i.defs])).filter(Boolean))].join("");
  const [x, y, w, h] = box;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ""}${hit.map((i) => i.svg).join("")}</svg>`;
  if (/NaN|undefined|Infinity/.test(svg)) throw new Error(`Bad number in ${cv.name}`);
  return process.env.STATIC_SVG === "1" ? svg.replace(/<animate(?:Transform|Motion)?\b[^>]*\/>/g, "") : svg; // STATIC_SVG=1 is only for pixel-exact tests
}

// Horizontal bands between every cut and every link edge; inside a band, link rectangles become their own pieces.
export function bands(cv) {
  // every band edge is a whole pixel: fractional slice heights are what made browsers resample a slice by half a pixel
  const ys = [...new Set([0, cv.h, ...cv.cuts, ...cv.links.flatMap((l) => [l.y, l.y + l.h])].map((v) => Math.round(v)))].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const [y0, y1] = [ys[i], ys[i + 1]];
    const ls = cv.links.filter((l) => l.y <= y0 && l.y + l.h >= y1).sort((a, b) => a.x - b.x);
    const pieces = []; let x = 0;
    for (const l of ls) { if (l.x > x) pieces.push({ x, w: l.x - x }); pieces.push({ x: l.x, w: l.w, link: l }); x = l.x + l.w; }
    if (x < cv.w) pieces.push({ x, w: cv.w - x });
    out.push({ y: y0, h: y1 - y0, pieces });
  }
  // A browser never draws a line shorter than ~24px, so a thin band in the middle of a panel would show as a gap on narrow pages.
  while (out.length > 1 && out[out.length - 1].h < cv.L.minband) { const l = out.pop(); out[out.length - 1].h += l.h; }
  out.slice(0, -1).forEach((b) => { if (b.h < cv.L.minband) throw new Error(`${cv.name} (${cv.L.k}): band at y=${b.y} is ${b.h}px tall, needs at least ${cv.L.minband}px`); });
  return out;
}

// Writes every slice of a canvas. Slices that carry a section title exist twice (dark and light page), chosen by <picture>.
export function writeSlices(cv, dir) {
  return bands(cv).map((b, bi) => b.pieces.map((p, pi) => {
    const box = [p.x, b.y, p.w, b.h], name = `${cv.name}${cv.L.k === "m" ? "-m" : ""}-${String(bi).padStart(2, "0")}${"abcdefgh"[pi]}`;
    const themed = cv.items.some((it) => it.theme && hits(it, box));
    const files = themed ? { d: `${name}-d.svg`, l: `${name}-l.svg` } : { s: `${name}.svg` };
    if (themed) { fs.writeFileSync(path.join(dir, files.d), crop(cv, box, "dark")); fs.writeFileSync(path.join(dir, files.l), crop(cv, box, "light")); }
    else fs.writeFileSync(path.join(dir, files.s), crop(cv, box));
    return { ...files, w: p.w, h: b.h, link: p.link };
  }));
}

// Joins the desktop and the mobile slices of one panel. They must have the same rows and pieces, cut at the same fractions of the width.
export function pair(name, rd, rm) {
  if (rd.length !== rm.length) throw new Error(`${name}: desktop has ${rd.length} rows, mobile ${rm.length}`);
  return rd.map((row, ri) => {
    if (row.length !== rm[ri].length) throw new Error(`${name}: row ${ri} has ${row.length} pieces on desktop and ${rm[ri].length} on mobile`);
    return row.map((p, pi) => {
      const q = rm[ri][pi];
      if (Math.abs(p.w / LAY.d.w - q.w / LAY.m.w) > 0.004) throw new Error(`${name}: row ${ri} piece ${pi} is ${(p.w / LAY.d.w * 100).toFixed(1)}% wide on desktop and ${(q.w / LAY.m.w * 100).toFixed(1)}% on mobile`);
      return { d: p, m: q, link: p.link, frac: p.w / LAY.d.w };
    });
  });
}

// ---- glass: the v4 frosted glass (blurred colour blobs over a navy base, darker toward the bottom) plus real-glass cues:
// a crisp top highlight, a soft gloss, and a rim that catches blue light on one corner and pink on the other. No dots, no grain. ----
const S0 = .665; // v4 cards were drawn 1200px wide and shown at ~0.665, so blob sizes are kept in that space
const hash = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const BLOBS = ["#9FB4D6", "#7FA8C9", "#B7C4DB", "#8C9CC0"], BOP = [.20, .14, .16, .12];
export function glass(cv, x, y, w, h, r, seed, o = {}) {
  if (!o.unique) return panel(cv, x, y, w, h, r, seed); // every card uses the project look unless it is the name card
  return nameCard(cv, x, y, w, h, r, seed);
  const drift = o.drift ?? cv.L.k === "d"; // phones get static glass: it costs less and never lags
  const id = cv.id("g"), w0 = w / S0, h0 = h / S0, r0 = r / S0, Rn = rng(hash(seed));
  const n = Math.max(3, Math.round(h0 / 240) + 2), off = Math.floor(Rn() * 4);
  const clip = `<clipPath id="${id}c"><rect width="${f(w0)}" height="${f(h0)}" rx="${f(r0)}"/></clipPath>`;
  const place = (inner) => `<g transform="translate(${x} ${y}) scale(${S0})"><g clip-path="url(#${id}c)">${inner}</g></g>`;
  const Q = (fill) => `<rect width="${f(w0)}" height="${f(h0)}" fill="${fill}"/>`;
  cv.add(place(Q(`url(#${id}base)`)), [x, y, w, h], { defs: [clip, `<linearGradient id="${id}base" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1D2433"/><stop offset=".55" stop-color="#121826"/><stop offset="1" stop-color="#0A0E17"/></linearGradient>`] });
  for (let i = 0; i < n; i++) {
    const k = (i + off) % 4, rr = Math.min(300, Math.max(130, h0 * .36)) * (.8 + Rn() * .55) * 1.35;
    const cx = Math.round(Rn() * w0), cy = Math.round(((i + Rn() * .7) / n) * h0), op = BOP[k];
    const dx = Math.round((Rn() - .5) * 150), dy = Math.round((Rn() - .5) * 110), dur = 20 + Math.round(Rn() * 16), bg = Math.round(Rn() * dur);
    const m = drift ? 1 : 0; // a blob is its own item, so a slice that can never see it does not carry (or animate) it
    const bx0 = Math.max(x, x + (cx - rr - m * Math.abs(dx)) * S0), by0 = Math.max(y, y + (cy - rr - m * Math.abs(dy)) * S0), bx1 = Math.min(x + w, x + (cx + rr + m * Math.abs(dx)) * S0), by1 = Math.min(y + h, y + (cy + rr + m * Math.abs(dy)) * S0);
    if (bx1 <= bx0 || by1 <= by0) continue;
    const grad = `<radialGradient id="${id}r${i}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${Math.round(rr)}"><stop offset="0" stop-color="${BLOBS[k]}" stop-opacity="${op}"/><stop offset=".35" stop-color="${BLOBS[k]}" stop-opacity="${g3(op * .72)}"/><stop offset=".7" stop-color="${BLOBS[k]}" stop-opacity="${g3(op * .22)}"/><stop offset="1" stop-color="${BLOBS[k]}" stop-opacity="0"/></radialGradient>`;
    const mv = drift ? `<animateTransform attributeName="transform" type="translate" values="0 0;${dx} ${dy};${-Math.round(dx * .6)} ${Math.round(dy * .7)};0 0" keyTimes="0;.33;.66;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1" dur="${dur}s" begin="-${bg}s" repeatCount="indefinite"/>` : "";
    cv.add(place(`<rect x="${Math.round(cx - rr)}" y="${Math.round(cy - rr)}" width="${Math.round(2 * rr)}" height="${Math.round(2 * rr)}" fill="url(#${id}r${i})">${mv}</rect>`), [bx0, by0, bx1 - bx0, by1 - by0], { defs: [clip, grad] });
  }
  const tail = `<linearGradient id="${id}fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>`
    + `<linearGradient id="${id}sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${id}liq" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E8F0FF" stop-opacity="0"/><stop offset=".5" stop-color="#E8F0FF" stop-opacity=".09"/><stop offset="1" stop-color="#E8F0FF" stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${id}gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".085"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${id}band" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(18 .5 .5)"><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".47" stop-color="#fff" stop-opacity=".045"/><stop offset=".56" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${id}top" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".1" stop-color="#fff" stop-opacity=".36"/><stop offset=".55" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${id}edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CFDBFF" stop-opacity=".62"/><stop offset=".45" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#E4779A" stop-opacity=".30"/></linearGradient>`;
  const liquidDrift = drift ? `<animateTransform attributeName="transform" type="translate" values="-260 0;260 0;-260 0" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="11s" repeatCount="indefinite"/>` : "";
  const liquidBand = `<rect x="${Math.round(-w0 * .6)}" y="${Math.round(-h0 * .2)}" width="${Math.round(w0 * .5)}" height="${Math.round(h0 * 1.4)}" fill="url(#${id}liq)" transform="rotate(16 ${f(w0 / 2)} ${f(h0 / 2)})">${liquidDrift}</rect>`;
  cv.add(`<g transform="translate(${x} ${y}) scale(${S0})"><g clip-path="url(#${id}c)">${Q(`url(#${id}fade)`)}${Q(`url(#${id}sheen)`)}${liquidBand}${Q(`url(#${id}gloss)`)}${Q(`url(#${id}band)`)}</g>`
    + `<path d="M${f(r0)} 1.4H${f(w0 - r0)}" stroke="url(#${id}top)" stroke-width="1.2" fill="none"/>`
    + `<rect x=".6" y=".6" width="${f(w0 - 1.2)}" height="${f(h0 - 1.2)}" rx="${f(r0 - .6)}" fill="none" stroke="url(#${id}edge)" stroke-width="1.2"/>`
    + `<rect x="3.2" y="3.2" width="${f(w0 - 6.4)}" height="${f(h0 - 6.4)}" rx="${f(r0 - 3.2)}" fill="none" stroke="#fff" stroke-opacity=".045" stroke-width="1"/></g>`, [x, y, w, h], { defs: [clip, tail] });
}

// ---- panel: a solid black card with a navy fade rising from the bottom-right corner, and a fine rim. No glass, no blobs.
// the name card: black with a navy blue fade and a soft grey fade, both light, plus a small navy glint at the top-right.
export function nameCard(cv, x, y, w, h, r, seed) {
  const id = cv.id("n");
  const defs = [
    `<clipPath id="${id}c"><rect width="${w}" height="${h}" rx="${r}"/></clipPath>`,
    `<radialGradient id="${id}nv" cx=".84" cy="1" r=".95"><stop offset="0" stop-color="#4A74E0" stop-opacity=".92"/><stop offset=".42" stop-color="#25479E" stop-opacity=".6"/><stop offset="1" stop-color="#05070C" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="${id}gr" cx=".1" cy="0" r=".85"><stop offset="0" stop-color="#AEB8CC" stop-opacity=".34"/><stop offset=".45" stop-color="#6F7A90" stop-opacity=".16"/><stop offset="1" stop-color="#05070C" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="${id}gl" cx=".97" cy=".02" r=".55"><stop offset="0" stop-color="#7C9BFF" stop-opacity=".3"/><stop offset="1" stop-color="#05070C" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6EEFF" stop-opacity=".42"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#7C9BFF" stop-opacity=".38"/></linearGradient>`,
  ];
  cv.add(`<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="${r}" fill="#05070C"/><g clip-path="url(#${id}c)"><rect width="${w}" height="${h}" fill="url(#${id}nv)"/><rect width="${w}" height="${h}" fill="url(#${id}gr)"/><rect width="${w}" height="${h}" fill="url(#${id}gl)"/></g><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r - .5}" fill="none" stroke="url(#${id}e)"/></g>`, [x, y, w, h], { defs });
}

export function panel(cv, x, y, w, h, r, seed) {
  const id = cv.id("p");
  const defs = [
    `<clipPath id="${id}c"><rect width="${w}" height="${h}" rx="${r}"/></clipPath>`,
    `<radialGradient id="${id}n" cx="1" cy="1" r=".42"><stop offset="0" stop-color="#2B55B5" stop-opacity=".55"/><stop offset=".5" stop-color="#16306E" stop-opacity=".28"/><stop offset="1" stop-color="#05070C" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#5B7CFF" stop-opacity=".25"/></linearGradient>`,
  ];
  cv.add(`<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="${r}" fill="#05070C"/><g clip-path="url(#${id}c)"><rect width="${w}" height="${h}" fill="url(#${id}n)"/></g><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r - .5}" fill="none" stroke="url(#${id}e)"/></g>`, [x, y, w, h], { defs });
}

// ---- boxed section: plain title on the page background + every card of the section inside ONE thin box ----
export function boxed(name, title, note, bodyH, L) {
  const d = L.k === "d", boxH = L.head + bodyH + L.padb, cv = new Canvas(name, L, L.marg + boxH), y0 = L.marg + L.head, ty = L.marg + (d ? 32 : 32), tx = d ? 24 : 18, ts = d ? 16 : 17, ns = d ? 9.5 : 8.5;
  cv.add(`<rect x=".5" y="${L.marg + .5}" width="${L.w - 1}" height="${boxH - 1}" rx="16" fill="none" stroke="#8b949e" stroke-opacity=".45"/>`, [0, L.marg, L.w, boxH]);
  cv.cut(y0); // the header is its own slice, so it can exist in a dark and a light version
  const tw = measure(title, { font: "title", weight: 700, size: ts + 2 }), nw = note ? measure(note, { size: ns }) : 0;
  const x1 = tx + tw + 12, x2 = note ? L.w - tx - nw - 12 : L.w - tx;
  for (const [theme, tc, nc, hc, ho] of [["dark", "#fff", K.mist, K.blue, .2], ["light", "#1F2328", "#57606A", "#0969DA", .3]]) {
    const tag = theme === "light" ? `<rect x="${tx - 10}" y="${ty - 22}" width="${tw + 20}" height="30" rx="9" fill="#05070C" stroke="#7C9BFF" stroke-opacity=".55"/>` : "";
    cv.add(tag + T(title, tx, ty, { size: ts + 2, font: "title", weight: 700, fill: "#FFFFFF", extra: `stroke="#FFFFFF" stroke-width=".4" stroke-linejoin="round"` }) + `<path d="M${f(x1)} ${ty - 4}H${f(x2)}" stroke="${hc}" stroke-opacity="${ho}"/>` + (note ? T(note, L.w - tx, ty - 1, { size: ns, fill: nc, anchor: "end" }) : ""), [0, L.marg, L.w, L.head], { theme, defs: theme === "dark" ? D.mt : D.mtL });
  }
  return { cv, y0 };
}
