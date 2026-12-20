// Current focus, tools I build with, closing line.
import { Canvas, K, f, T, MO, measure, wrap, glass, panel, boxed } from "./core.mjs";
import { icon, brandColor } from "../lib/svg.mjs";

export function focus(P, L) {
  const d = L.k === "d", H = d ? 184 : 160, { cv, y0 } = boxed("focus", "Current focus", "", H, L), cx = L.inset, w = L.w - 2 * L.inset;
  glass(cv, cx, y0, w, H, 14, "Right now");
  const kw = Math.max(...P.state.map(([k]) => k.length)) + 1, mv = Math.max(...P.state.map(([, v]) => v.length)), c0 = d ? 30 : 16, cols = 4 + kw + 2 + mv + 2;
  const em = measure("M", { font: "mono", size: 10 }) / 10, size = Math.min(d ? 12.5 : 11.5, (w - 2 * c0) / (cols * em)), cw = em * size, lh = d ? 27 : 21, top = d ? 48 : 38; // the code always fits its card
  let x = c0, o = "";
  const seg = (s, fill, weight = 400) => { const r = T(s, x, top, { size, font: "mono", weight, fill }); x += cw * s.length; return r; };
  o += seg("class ", K.acc, 500) + seg("Indresh", K.accHi, 500) + seg("(", K.mist) + seg("TypedDict", K.aqua) + seg("):", K.mist);
  P.state.forEach(([k, v], i) => {
    const yy = top + (i + 1) * lh; let xx = c0 + cw * 4;
    o += T(k + ":", xx, yy, { size, font: "mono", weight: 500, fill: K.aqua }); xx += cw * (kw + 2);
    o += T('"', xx, yy, { size, font: "mono", fill: K.teal }) + T(v, xx + cw, yy, { size, font: "mono" }) + T('"', xx + cw * (v.length + 1), yy, { size, font: "mono", fill: K.teal });
    if (i === P.state.length - 1) o += `<rect x="${f(xx + cw * (v.length + 2.8))}" y="${f(yy - size * .84)}" width="${f(cw * .6)}" height="${f(size * 1.05)}" rx="1.5" fill="${K.teal}"><animate attributeName="opacity" values="1;0;1" keyTimes="0;.5;1" calcMode="discrete" dur="1.1s" repeatCount="indefinite"/></rect>`;
  });
  o += `<path d="M${f(c0 + cw * 1.2)} ${top + 14}V${top + 4 * lh + 4}" stroke="${K.blue}" stroke-opacity=".14"/>`;
  cv.add(`<g transform="translate(${cx} ${y0})">${o}</g>`, [cx, y0, w, H]);
  return cv;
}

// Tools: every skill as icon + name, packed tight in rows (desktop: inline and short; phone: a larger 5-column grid).
export function tools(P, L) {
  const d = L.k === "d", w = L.w - 2 * L.inset, cx = L.inset, items = P.stack.flatMap((r) => r.items);
  if (d) {
    const fs = 10.5, IC = 17, pad = 22, gapX = 14, rowH = 32, top = 14, maxX = w - pad;
    let x = pad, row = 0; const place = [];
    items.forEach(([lb, ic]) => {
      const cw = IC + 6 + measure(lb, { size: fs, weight: 600 }) + 14;
      if (x + cw > maxX) { x = pad; row++; }
      place.push({ lb, ic, x, row }); x += cw + gapX;
    });
    const H = top + (row + 1) * rowH + 10;
    const { cv, y0 } = boxed("tools", "Tools I build with", "", H, L);
    panel(cv, cx, y0, w, H, 14, "Tools I build with");
    let o = "";
    place.forEach(({ lb, ic, x: px, row: rr }, i) => {
      const y = top + rr * rowH, dd = 3.2 + (i % 3) * .3;
      o += `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2.2;0 0" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="${dd}s" begin="-${((i * .37) % dd).toFixed(2)}s" repeatCount="indefinite"/>${icon(ic, px, y + (rowH - IC) / 2, IC, brandColor(ic))}</g>`;
      o += T(lb, px + IC + 6, y + rowH / 2 + fs * .36, { size: fs, weight: 600 });
    });
    cv.add(`<g transform="translate(${cx} ${y0})">${o}</g>`, [cx, y0, w, H]);
    return cv;
  }
  const pad = 14, cols = 5, cell = (w - 2 * pad) / cols, rowH = 80, top = 14;
  const H = top + Math.ceil(items.length / cols) * rowH + 10;
  const { cv, y0 } = boxed("tools", "Tools I build with", "", H, L);
  panel(cv, cx, y0, w, H, 14, "Tools I build with");
  let o = "";
  items.forEach(([lb, ic], i) => {
    const col = i % cols, row = Math.floor(i / cols), x = pad + col * cell + cell / 2, y = top + row * rowH, dd = 3.2 + (i % 3) * .3;
    o += `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2.6;0 0" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="${dd}s" begin="-${((i * .37) % dd).toFixed(2)}s" repeatCount="indefinite"/>${icon(ic, x - 14, y + 2, 28, brandColor(ic))}</g>`;
    wrap(lb, cell - 4, { size: 10.5, weight: 600 }).forEach((l, k) => (o += T(l, x, y + 46 + k * 12, { size: 10.5, weight: 600, anchor: "middle" })));
  });
  cv.add(`<g transform="translate(${cx} ${y0})">${o}</g>`, [cx, y0, w, H]);
  return cv;
}

export function closing(text, L) {
  const d = L.k === "d", W = L.w, H = d ? 84 : 74, Y = L.marg, cv = new Canvas("closing", L, Y + H + 16), my = Y + H / 2;
  glass(cv, 0, Y, W, H, 16, "Closing line");
  const dot = (x) => `<circle cx="${x}" cy="${my}" r="4.4" fill="${K.blue}"/><circle cx="${x}" cy="${my}" r="1.7" fill="#0b0e14"/><circle cx="${x}" cy="${my}" r="4.4" fill="none" stroke="${K.blue}"><animate attributeName="r" values="4.4;10;4.4" dur="3s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".6;0;.6" dur="3s" repeatCount="indefinite"/></circle>`;
  const e = d ? 30 : 22;
  cv.add((d ? `<path d="M${e} ${my}H${e + 100}M${W - e - 100} ${my}H${W - e}" stroke="${K.blue}" stroke-opacity=".4"/>` : "") + dot(e) + dot(W - e) + T(text, W / 2, my + (d ? 6 : 4.6), { size: d ? 17 : 15.5, font: "display", weight: 700, fill: "#fff", anchor: "middle" }), [0, Y, W, H]);
  return cv;
}
