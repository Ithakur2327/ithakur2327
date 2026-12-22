// Things I've built: two cards per row on every layout. Each card holds its text, its diagram and its own GitHub button.
// Desktop, tablet and phone are cut into the same rows and pieces: a body band, then a footer band whose link pieces sit
// under each card, then the "Browse all repositories" band. Only the buttons are links.
import { K, D, f, T, MO, measure, wrap, panel, boxed } from "./core.mjs";
import { DIAG, PALS } from "./flow.mjs";
import { icon } from "../lib/svg.mjs";
import { mix } from "../lib/color.mjs";
import { ago, arrowUp } from "./ui.mjs";

// link pieces as fractions of the width: identical on every layout, and each one contains its button
const LINK_A = { x: .035, w: .31 }, LINK_B = { x: .5375, w: .31 }, BROWSE = { x: .33, w: .34 };
const INK = "#052B27";

function geom(L) {
  const d = L.k === "d", gap = d ? 14 : 10, cw = Math.floor((L.w - 2 * L.inset - gap) / 2);
  return { d, gap, cw, ax: L.inset, bx: L.inset + cw + gap, pad: d ? 24 : 10 };
}

// everything about one card that depends on its text
function plan(p, L, g) {
  const { d, cw: w, pad } = g, tw = w - 2 * pad, sz = d ? 11 : 9.5, lh = d ? 16.5 : 13;
  const ls = wrap(p.pitch, tw, { size: sz, weight: 400 });
  const y0 = d ? 74 : 68, tagY = y0 + (ls.length - 1) * lh + (d ? 16 : 12);
  const tags = []; let tx = pad, row = 0;
  for (const t of p.tags) {
    const gw = 14 + measure(t, { font: "mono", size: d ? 8.5 : 8, weight: 500 });
    if (tx + gw > pad + tw) { tx = pad; row++; }
    tags.push({ t, w: gw, x: tx, y: tagY + row * (d ? 22 : 19) }); tx += gw + 5;
  }
  const tagsEnd = tagY + row * (d ? 22 : 19) + (d ? 18 : 17);
  const pw = w - (d ? 32 : 12), ph = d ? 150 : 74;
  const sc = d ? Math.min((pw - 16) / 392, (ph - 24) / 126) : (pw - 16) / 392;
  const panelY = tagsEnd + (d ? 14 : 10), TOP = Math.round(panelY + ph + (d ? 14 : 10)), FH = d ? 64 : 48;
  return { d, w, pad, tw, ls, y0, lh, sz, tags, pw, ph, sc, panelY, TOP, FH, H: TOP + FH };
}

function card(cv, L, p, cx, cy, stats, pl, LK) {
  const { d, w, pad, TOP, FH } = pl, pal = PALS[p.id], when = ago(stats.repos?.[p.repo]?.pushed);
  panel(cv, cx, cy, w, pl.H, 14, p.name);
  let o = T(p.name, pad, d ? 44 : 30, { size: d ? 19 : 14.5, font: "display", weight: 800, fill: "#fff" }) + `<rect x="${pad}" y="${d ? 53 : 38}" width="${d ? 30 : 20}" height="3" rx="1.5" fill="${pal[1]}"/>`;
  if (d && when) o += T(`updated ${when}`, w - pad, 44, { size: 9, fill: K.mist, anchor: "end" });
  if (!d && when) o += T(`updated ${when}`, pad, 50, { size: 8, fill: K.mist });
  pl.ls.forEach((l, k) => (o += T(l, pad, pl.y0 + k * pl.lh, { size: pl.sz, opacity: .92 })));
  const tagC = mix(pal[0], "#ffffff", .45);
  pl.tags.forEach((g2) => (o += `<rect x="${f(g2.x)}" y="${f(g2.y)}" width="${f(g2.w)}" height="${d ? 18 : 17}" rx="${d ? 9 : 8.5}" fill="rgba(0,0,0,.35)" stroke="${pal[0]}" stroke-opacity=".42"/>` + T(g2.t, f(g2.x + g2.w / 2), f(g2.y + (d ? 12 : 11.5)), { size: d ? 8.5 : 8, font: "mono", weight: 500, fill: tagC, anchor: "middle" })));
  // the pipeline panel, in this project's own colours
  const px = (w - pl.pw) / 2, py = pl.panelY;
  o += `<rect x="${f(px)}" y="${py}" width="${pl.pw}" height="${pl.ph}" rx="11" fill="rgba(0,0,0,.3)" stroke="#fff" stroke-opacity=".07"/>` + (d ? MO("how it works", px + 12, py + 17, { size: 7.5, fill: K.dim }) : "")
    + `<g transform="translate(${f(px + (pl.pw - 392 * pl.sc) / 2)} ${f(py + (pl.ph - 126 * pl.sc) / 2)}) scale(${f(pl.sc)})">${DIAG[p.id](!d)}</g>`;
  cv.add(`<g transform="translate(${cx} ${cy})">${o}</g>`, [cx, cy, w, TOP - 1]);
  // footer: a hairline and the button, which is the only link; the button sits inside its link piece
  const cta = d ? (p.cta || "View on GitHub") : "GitHub", tw = measure(cta, { size: d ? 10.5 : 11, weight: 600 });
  const bh = d ? 30 : 28, by = TOP + (FH - bh) / 2, ay = by + bh / 2, ic = d ? 13 : 12, gi = 7, aw = d ? 9 : 8, pin = d ? 14 : 10;
  const bw = pin + ic + gi + tw + gi + aw + pin;
  const pieceL = LK.x * L.w - cx, pieceW = LK.w * L.w;
  if (pad < pieceL - .5 || pad + bw > pieceL + pieceW + .5) throw new Error(`${p.name}: the button is not inside its link piece`);
  const s = `<path d="M${pad} ${TOP + .5}H${w - pad}" stroke="#fff" stroke-opacity=".07"/><rect x="${pad}" y="${f(by)}" width="${f(bw)}" height="${bh}" rx="${bh / 2}" fill="rgba(45,212,191,.08)" stroke="${K.teal}" stroke-opacity=".75"/>`
    + icon("github", pad + pin, ay - ic / 2, ic, K.teal) + T(cta, pad + pin + ic + gi, ay + 3.8, { size: d ? 10.5 : 11, weight: 600 })
    + arrowUp(pad + pin + ic + gi + tw + gi, ay - aw / 2, aw - 1, K.teal);
  cv.add(`<g transform="translate(${cx} ${cy})">${s}</g>`, [cx, cy + TOP, w, FH]);
  cv.link(LK.x, LK.w, cy + TOP, FH, p.url, `${p.name} on GitHub`);
}

export function built(P, stats, L) {
  const g = geom(L), d = g.d, gapR = d ? 14 : 12, BH = d ? 64 : 46;
  const rows = []; for (let i = 0; i < P.projects.length; i += 2) rows.push(P.projects.slice(i, i + 2));
  const plans = rows.map((r) => {
    const ps = r.map((p) => plan(p, L, g)), TOP = Math.max(...ps.map((q) => q.TOP));   // both cards in a row share one footer line
    ps.forEach((q) => { q.TOP = TOP; q.H = TOP + q.FH; });
    return { r, ps, H: TOP + ps[0].FH };
  });
  const bodyH = plans.reduce((s, q) => s + q.H, 0) + (plans.length - 1) * gapR + BH;
  const { cv, y0 } = boxed("built", "Things I’ve built", d ? "Each diagram shows how the project actually works" : "How each one works", bodyH, L);
  let y = y0;
  plans.forEach((q) => { q.r.forEach((p, i) => card(cv, L, p, i ? g.bx : g.ax, y, stats, q.ps[i], i ? LINK_B : LINK_A)); y += q.H + gapR; });
  const band = y - gapR, lb = d ? "Browse all repositories" : "All repositories", tw = measure(lb, { size: d ? 10.5 : 9.5, weight: 600 });
  const bh = d ? 28 : 26, bw = d ? 14 + 13 + 8 + tw + 8 + 10 + 14 : 12 + 12 + 6 + tw + 6 + 8 + 12, bx = (L.w - bw) / 2, by = band + (BH - bh) / 2;
  if (bw > BROWSE.w * L.w - 2) throw new Error(`browse button (${Math.round(bw)}px) does not fit its ${BROWSE.w * L.w}px link piece`);
  cv.add(`<rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${bh}" rx="${bh / 2}" fill="url(#btn)"/>` + icon("github", bx + (d ? 14 : 12), by + bh / 2 - (d ? 7 : 6), d ? 14 : 12, INK) + T(lb, f(bx + (d ? 36 : 30)), by + bh / 2 + (d ? 3.8 : 3.4), { size: d ? 10.5 : 9.5, weight: 700, fill: INK })
    + `<path d="M${f(bx + bw - (d ? 24 : 20))} ${f(by + bh / 2)}h${d ? 8.5 : 7}M${f(bx + bw - (d ? 19.5 : 16))} ${f(by + bh / 2 - 3.5)}l4 3.5-4 3.5" stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, [bx - 1, by - 1, bw + 2, bh + 2], { defs: D.btn });
  cv.link(BROWSE.x, BROWSE.w, band, BH, P.reposUrl, "Browse all repositories on GitHub");
  return cv;
}
