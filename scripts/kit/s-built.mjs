// Things I've built. Projects marked "wide" in data/profile.json get a full-width card; the others sit two per row.
// Desktop and phone layouts are cut into the same rows and pieces: every card row ends in a footer row of link pieces
// ([padding | button | rest], or [padding | button | gap | button | rest] for a pair), then one row for "Browse all repositories".
// On a phone the two cards of a pair are stacked and share one footer bar with a labelled button for each. Only buttons are links.
import { K, D, f, T, MO, measure, wrap, glass, panel, boxed } from "./core.mjs";
import { DIAG, PALS } from "./flow.mjs";
import { icon } from "../lib/svg.mjs";
import { mix } from "../lib/color.mjs";
import { ago, arrowUp } from "./ui.mjs";

const FOOT = { x: .06, w: .22 }, FOOT_A = { x: .06, w: .23 }, FOOT_B = { x: .54, w: .23 }, BROWSE = { x: .33, w: .34 }; // link pieces as fractions of the width, identical on desktop and phones
const INK = "#052B27";

function rowsOf(list) { // wide projects take a row alone; the rest are paired in order
  const rows = []; let open = null;
  for (const p of list) {
    if (p.wide) { if (open) { rows.push([open]); open = null; } rows.push([p]); }
    else if (open) { rows.push([open, p]); open = null; } else open = p;
  }
  if (open) rows.push([open]);
  return rows;
}

// everything about a card that depends on its text
function plan(p, L, kind) {
  const d = L.k === "d", small = d && kind === "small", w = small ? 368 : Math.round(L.w - 2 * L.inset), pad = d ? 24 : 14, side = d && !small; // side: diagram panel sits to the right of the text
  const tw = side ? 300 : w - 2 * pad, lh = d ? (small ? 16.5 : 17) : 17.5, y0 = d ? (small ? 74 : 76) : 62;
  let sz = d ? (small ? 11 : 11.5) : 12, ls = wrap(p.pitch, tw, { size: sz, weight: 400 });
  if (ls.length > 6) { sz -= .5; ls = wrap(p.pitch, tw, { size: sz, weight: 400 }); }
  const ty = y0 + (ls.length - 1) * lh + (d ? 15 : 13), tags = []; let tx = pad, row = 0;
  for (const t of p.tags) { const gw = 14 + measure(t, { font: "mono", size: 9.5, weight: 500 }); if (tx + gw > pad + tw) { tx = pad; row++; } tags.push({ t, w: gw, x: tx, y: ty + row * 22 }); tx += gw + 5; }
  const tagsEnd = Math.round(ty + row * 22 + 18), FH = kind === "stack" ? 0 : d ? 64 : 46, panelY = side ? 16 : tagsEnd + 14, TOP = Math.round(side ? 208 : panelY + 150 + 14);
  return { d, small, side, w, pad, tw, ls, lh, y0, sz, tags, FH, panelY, TOP, H: TOP + FH, kind };
}

function card(cv, L, p, cxIn, cyIn, stats, pl, frac) {
  let cx = Math.round(cxIn), cy = Math.round(cyIn);
  const { d, TOP, FH, w, pad } = pl, pal = PALS[p.id], when = ago(stats.repos?.[p.repo]?.pushed);
  panel(cv, cx, cy, w, pl.H, 14, p.name);
  let o = T(p.name, pad, d ? 44 : 34, { size: d ? 19 : 20, font: "display", weight: 800, fill: "#fff" }) + `<rect x="${pad}" y="${d ? 53 : 43}" width="${d ? 30 : 24}" height="3" rx="1.5" fill="${pal[1]}"/>`;
  if (!d && pl.kind === "stack" && when) o += icon("clock", w - pad - measure(`updated ${when}`, { size: 9.5 }) - 17, 21, 11, K.mist) + T(`updated ${when}`, w - pad, 30, { size: 9.5, fill: K.mist, anchor: "end" });
  pl.ls.forEach((l, k) => (o += T(l, pad, pl.y0 + k * pl.lh, { size: pl.sz, opacity: .92 })));
  const tagC = mix(pal[0], "#ffffff", .45);
  pl.tags.forEach((g) => (o += `<rect x="${f(g.x)}" y="${f(g.y)}" width="${f(g.w)}" height="18" rx="9" fill="rgba(0,0,0,.35)" stroke="${pal[0]}" stroke-opacity=".42"/>` + T(g.t, f(g.x + g.w / 2), f(g.y + 12), { size: 9.5, font: "mono", weight: 500, fill: tagC, anchor: "middle" })));
  // the pipeline panel with this project's own colours
  const px = pl.side ? 344 : d ? 16 : 14, py = pl.panelY, pw = pl.side ? 384 : w - 2 * px, ph = pl.side ? 176 : 150, sc = pl.side ? .94 : (pw - 16) / 392;
  o += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="11" fill="rgba(0,0,0,.3)" stroke="#fff" stroke-opacity=".07"/>` + MO("how it works", px + 12, py + 17, { size: 7.5, fill: K.dim })
    + `<g transform="translate(${f(px + (pw - 392 * sc) / 2)} ${f(py + 22 + (ph - 22 - 126 * sc) / 2)}) scale(${f(sc)})">${DIAG[p.id](!d)}</g>`;
  cv.add(`<g transform="translate(${cx} ${cy})">${o}</g>`, [cx, cy, w, FH ? TOP - 1 : pl.H]);
  if (!FH) return;
  // footer row: hairline, the button (the only link) and "updated ..."
  const cta = d ? p.cta : "GitHub", tw = measure(cta, { size: d ? 10.5 : 11, weight: 600 }), bw = d ? 14 + 12 + 7 + tw + 8 + 7 + 12 : 10 + 11 + 5 + tw + 5 + 7 + 9, bh = d ? 28 : 26, by = TOP + (FH - bh) / 2, linkW = frac.w * L.w, lx = frac.x * L.w - cx;
  if (bw > linkW - 2) throw new Error(`${p.name}: the button (${Math.round(bw)}px) does not fit its ${linkW}px link piece`);
  if (Math.abs(lx - pad) > 1) throw new Error(`${p.name}: link piece starts at ${lx}px but the card padding is ${pad}px`);
  const ux = lx + linkW + 12, ay = by + bh / 2;
  const s = `<path d="M${pad} ${TOP + .5}H${w - pad}" stroke="#fff" stroke-opacity=".07"/><rect x="${pad}" y="${f(by)}" width="${f(bw)}" height="${bh}" rx="${bh / 2}" fill="rgba(45,212,191,.08)" stroke="${K.teal}" stroke-opacity=".75"/>`
    + icon("github", pad + (d ? 12 : 10), ay - (d ? 6.5 : 5.5), d ? 13 : 11, K.teal) + T(cta, pad + (d ? 12 + 13 + 7 : 10 + 11 + 5), ay + (d ? 3.8 : 3.8), { size: d ? 10.5 : 11, weight: 600 }) + arrowUp(pad + bw - (d ? 12 + 6.5 : 9 + 6.5), ay - 4, 6.5, K.teal)
    + (when ? icon("clock", ux, ay - 5.5, 11, K.mist) + T(`updated ${when}`, ux + 15, ay + 3.4, { size: d ? 9 : 9.5, fill: K.mist }) : "");
  cv.add(`<g transform="translate(${cx} ${cy})">${s}</g>`, [cx, cy + TOP, w, FH]);
  cv.link(frac.x, frac.w, cy + TOP, FH, p.url, `${p.name} on GitHub`);
}

// phone only: the two stacked cards of a pair share one footer bar, one labelled button each
function stackFooter(cv, L, row, cx, y, W) {
  glass(cv, cx, y, W, 46, 14, "footer " + row.map((p) => p.name).join());
  let s = "";
  row.forEach((p, i) => {
    const fr = i ? FOOT_B : FOOT_A, tw = measure(p.name, { size: 10, weight: 700 }), bw = 8 + tw + 5 + 6 + 8, x = fr.x * L.w - cx, by = 10;
    if (bw > fr.w * L.w - 2) throw new Error(`${p.name}: the button (${Math.round(bw)}px) does not fit its ${fr.w * L.w}px link piece`);
    s += `<rect x="${f(x)}" y="${by}" width="${f(bw)}" height="26" rx="13" fill="rgba(45,212,191,.08)" stroke="${K.teal}" stroke-opacity=".75"/>` + T(p.name, f(x + 8), by + 16.4, { size: 10, weight: 700 }) + arrowUp(x + bw - 14.5, by + 9.5, 6.5, K.teal);
    cv.link(fr.x, fr.w, y, 46, p.url, `${p.name} on GitHub`);
  });
  cv.add(`<g transform="translate(${cx} ${y})">${s}</g>`, [cx, y, W, 46]);
}

export function built(P, stats, L) {
  const d = L.k === "d", gap = d ? 14 : 12, BH = d ? 64 : 46, cx = L.inset, W = Math.round(L.w - 2 * L.inset), rows = rowsOf(P.projects);
  const info = rows.map((r) => {
    if (r.length === 1) { const pl = plan(r[0], L, "big"); return { r, pl: [pl], h: pl.H }; }
    if (d) { // two smaller cards side by side: equalise their heights so the footers line up
      const pls = r.map((p) => plan(p, L, "small")), py = Math.max(...pls.map((q) => q.panelY)), TOP = py + 150 + 14;
      pls.forEach((q) => { q.panelY = py; q.TOP = TOP; q.H = TOP + q.FH; });
      return { r, pl: pls, h: TOP + pls[0].FH };
    }
    const pls = r.map((p) => plan(p, L, "stack")); return { r, pl: pls, h: pls[0].H + gap + pls[1].H + gap + 46 };
  });
  const bodyH = info.reduce((s, q) => s + q.h, 0) + (info.length - 1) * gap + BH;
  const { cv, y0 } = boxed("built", "Things I’ve built", (L.k === "d" ? "Each diagram shows how the project actually works" : "How each one works"), bodyH, L);
  let y = y0;
  info.forEach((q) => {
    if (q.r.length === 1) card(cv, L, q.r[0], cx, y, stats, q.pl[0], FOOT);
    else if (d) { const wS = Math.round(q.pl[0].w); card(cv, L, q.r[0], cx, y, stats, q.pl[0], FOOT_A); card(cv, L, q.r[1], cx + W - wS, y, stats, q.pl[1], FOOT_B); }
    else { let yy = y; q.pl.forEach((pl, i) => { card(cv, L, q.r[i], cx, yy, stats, pl, null); yy += pl.H + gap; }); stackFooter(cv, L, q.r, cx, yy, W); }
    y += q.h + gap;
  });
  const band = y - gap, lb = d ? "Browse all repositories" : "All repositories", tw = measure(lb, { size: d ? 10.5 : 9.5, weight: 600 }), bh = d ? 28 : 26, bw = d ? 14 + 13 + 8 + tw + 8 + 10 + 14 : 12 + 12 + 6 + tw + 6 + 8 + 12, bx = (L.w - bw) / 2, by = band + (BH - bh) / 2;
  if (bw > BROWSE.w * L.w - 2) throw new Error(`browse button (${Math.round(bw)}px) does not fit its ${BROWSE.w * L.w}px link piece`);
  cv.add(`<rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${bh}" rx="${bh / 2}" fill="url(#btn)"/>` + icon("github", bx + (d ? 14 : 12), by + bh / 2 - (d ? 7 : 6), d ? 14 : 12, INK) + T(lb, f(bx + (d ? 36 : 30)), by + bh / 2 + (d ? 3.8 : 3.4), { size: d ? 10.5 : 9.5, weight: 700, fill: INK })
    + `<path d="M${f(bx + bw - (d ? 24 : 20))} ${f(by + bh / 2)}h${d ? 8.5 : 7}M${f(bx + bw - (d ? 19.5 : 16))} ${f(by + bh / 2 - 3.5)}l4 3.5-4 3.5" stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, [bx - 1, by - 1, bw + 2, bh + 2], { defs: D.btn });
  cv.link(BROWSE.x, BROWSE.w, band, BH, P.reposUrl, "Browse all repositories on GitHub");
  return cv;
}
