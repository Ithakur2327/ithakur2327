// Stats / CP: LeetCode card, then CodeChef and Codeforces side by side (on phones too). Only the platform names are links.
import { K, D, f, fmt, T, MO, measure, glass, boxed } from "./core.mjs";
import { icon } from "../lib/svg.mjs";
import { smooth } from "../lib/chart.mjs";
import { arrowUp, lcSolved } from "./ui.mjs";

const LC = { x: .05, w: .32 }, CC = { x: .05, w: .30 }, CF = { x: .52, w: .30 }; // link pieces as fractions of the width (same on both layouts)
const ccStars = (r) => (r < 1400 ? 1 : r < 1600 ? 2 : r < 1800 ? 3 : r < 2000 ? 4 : r < 2200 ? 5 : r < 2500 ? 6 : 7);
const CC_COL = ["#B8B8B8", "#4CD964", "#6B9CFF", "#C48BFF", "#FFD23F", "#FF9A3D", "#FF5A5A"];
const cfRank = (r) => (r < 1200 ? "Newbie" : r < 1400 ? "Pupil" : r < 1600 ? "Specialist" : r < 1900 ? "Expert" : r < 2100 ? "Candidate Master" : r < 2300 ? "Master" : r < 2400 ? "International Master" : r < 2600 ? "Grandmaster" : r < 3000 ? "International Grandmaster" : "Legendary Grandmaster");
const CF_COL = { newbie: "#BDBDBD", pupil: "#5CD65C", specialist: "#35D0C6", expert: "#7C9BFF", "candidate master": "#D26BFF", master: "#FFAA33", "international master": "#FFAA33", grandmaster: "#FF5A5A", "international grandmaster": "#FF5A5A", "legendary grandmaster": "#FF5A5A" };
const title = (s) => s.replace(/\b\w/g, (m) => m.toUpperCase());
const ok = Number.isFinite;

export function statsCP(P, S, L) {
  const d = L.k === "d", w = L.w - 2 * L.inset, cx = L.inset, LH = d ? 252 : 386, SH = d ? 122 : 104, gap = d ? 14 : 12, LB = d ? 62 : 44, half = d ? (w - 12) / 2 : (w - 10) / 2;
  const { cv, y0 } = boxed("stats", "Stats / CP", "Live from LeetCode, CodeChef and Codeforces", LH + gap + SH, L), Lc = S.lc;
  glass(cv, cx, y0, w, LH, 14, "LeetCode");
  const split = Lc.live && Lc.easy != null, solved = lcSolved(Lc), plus = !split && Lc.plus ? "+" : "", k = Lc.contest;
  const G = d ? { tx: 28, ty: 48, ts: 22, hy: 66, dx: 112, dy: 158, r: 50, sw: 13, ss: 26, b0: 220, b1: 470, by: 104, bp: 44, ls: 11, ns: 17, of: 27, px: 498, py: 30, pw: 228, ph: 192, rs: 36, o: [24, 70, 88, 112, 168], c0: 34, c1: 22 }
    : { tx: 16, ty: 38, ts: 20, hy: 53, dx: 78, dy: 124, r: 40, sw: 10, ss: 24, b0: 150, b1: 360, by: 92, bp: 46, ls: 11.5, ns: 18, of: 27, px: 14, py: 230, pw: 344, ph: 146, rs: 36, o: [22, 62, 78, 92, 130], c0: 44, c1: 22 };
  const tt = measure("LeetCode", { font: "display", weight: 800, size: G.ts });
  let o = T("LeetCode", G.tx, G.ty, { size: G.ts, font: "display", weight: 800, fill: "#fff" }) + arrowUp(G.tx + tt + 8, G.ty - 14, 9, K.aqua) + T("@" + P.leetcode.user, G.tx + 1, G.hy, { size: d ? 10 : 9.5, fill: K.mist });
  const Lc2 = 2 * Math.PI * G.r, parts = [["Easy", Lc.easy, Lc.totals?.easy, K.teal], ["Medium", Lc.medium, Lc.totals?.medium, K.blue], ["Hard", Lc.hard, Lc.totals?.hard, K.wine]];
  o += `<circle cx="${G.dx}" cy="${G.dy}" r="${G.r}" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="${G.sw}"/>`;
  if (split) { let acc = 0; parts.forEach(([, v, , c]) => { const len = Math.max(0, v / solved * Lc2 - 3); if (v) o += `<circle cx="${G.dx}" cy="${G.dy}" r="${G.r}" fill="none" stroke="${c}" stroke-width="${G.sw}" stroke-dasharray="${f(len)} ${f(Lc2 - len)}" stroke-dashoffset="${f(-acc - 1.5)}" transform="rotate(-90 ${G.dx} ${G.dy})"/>`; acc += v / solved * Lc2; }); }
  else o += `<circle cx="${G.dx}" cy="${G.dy}" r="${G.r}" fill="none" stroke="${K.teal}" stroke-width="${G.sw}"/>`;
  if (d) o += `<circle cx="${G.dx}" cy="${G.dy}" r="${G.r}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${G.sw - 7}" stroke-linecap="round" stroke-dasharray="16 ${f(Lc2 - 16)}"><animateTransform attributeName="transform" type="rotate" from="0 ${G.dx} ${G.dy}" to="360 ${G.dx} ${G.dy}" dur="9s" repeatCount="indefinite"/></circle>`;
  o += T(fmt(solved) + plus, G.dx, G.dy + G.ss * .24, { size: G.ss, font: "display", weight: 800, fill: "url(#brn)", anchor: "middle" }) + T(d ? "problems solved" : "solved", G.dx, G.dy + G.ss * .24 + (d ? 15 : 13), { size: d ? 8 : 8.5, fill: K.mist, anchor: "middle" });
  parts.forEach(([n, v, t, c], i) => {
    const y = G.by + i * G.bp, bw = G.b1 - G.b0;
    o += `<circle cx="${G.b0 + 4}" cy="${y - 3.5}" r="3.2" fill="${c}"/>` + T(n, G.b0 + 14, y, { size: G.ls, weight: 600 });
    if (split) o += T(String(v), G.b1, y + 1, { size: G.ns, font: "display", weight: 800, fill: "url(#brn)", anchor: "end" }) + `<rect x="${G.b0}" y="${y + 9}" width="${bw}" height="5" rx="2.5" fill="#fff" fill-opacity=".09"/><rect x="${G.b0}" y="${y + 9}" width="${f(Math.max(5, bw * Math.min(1, v / t)))}" height="5" rx="2.5" fill="${c}"/>` + T(`of ${fmt(t)}`, G.b1, y + G.of, { size: d ? 8.5 : 9.5, fill: K.dim, anchor: "end" });
    else o += `<rect x="${G.b0}" y="${y + 9}" width="${bw}" height="5" rx="2.5" fill="none" stroke="${c}" stroke-opacity=".5" stroke-dasharray="4 6"/>`;
  });
  if (!split) o += T("difficulty split appears after the first live sync", G.b0, G.by - 26, { size: 9, fill: K.dim });
  // contest rating panel
  const [o1, o2, o3, o4, o5] = G.o, rt = k ? k.rating : Lc.rating;
  o += `<rect x="${G.px + .5}" y="${G.py + .5}" width="${G.pw}" height="${G.ph}" rx="12" fill="rgba(0,0,0,.3)" stroke="${K.blue}" stroke-opacity=".24"/>` + T("Contest rating", G.px + 16, G.py + o1, { size: 9.5, weight: 600, fill: K.mist })
    + T(ok(rt) ? fmt(rt) + (k ? "" : Lc.plus ? "+" : "") : "–", G.px + 15, G.py + o2, { size: G.rs, font: "display", weight: 800, fill: "url(#brn)" });
  const bits = []; if (k?.top != null) bits.push(`top ${Number(k.top).toFixed(1)}%`); if (k?.attended != null) bits.push(`${k.attended} contests`);
  if (bits.length) o += T(bits.join("   "), G.px + 16, G.py + o3, { size: 9.5, fill: K.mist });
  const hist = k?.history ?? [], c0 = G.px + G.c0, c1 = G.px + G.pw - G.c1, yt = G.py + o4, yb = G.py + o5;
  if (hist.length >= 2) {
    const lo = Math.floor((Math.min(...hist) - 20) / 100) * 100, hi = Math.max(lo + 100, Math.ceil((Math.max(...hist) + 20) / 100) * 100), X = (i) => c0 + i / (hist.length - 1) * (c1 - c0), Y = (v) => yb - (v - lo) / (hi - lo) * (yb - yt), pts = hist.map((v, i) => [X(i), Y(v)]), ln = smooth(pts), e = pts[pts.length - 1];
    o += [lo, hi].map((v) => `<path d="M${c0} ${f(Y(v))}H${c1}" stroke="${K.blue}" stroke-opacity=".16" stroke-dasharray="2 5"/>` + T(fmt(v), c0 - 8, Y(v) + 2.5, { size: 7.5, fill: K.dim, anchor: "end" })).join("");
    o += `<defs><linearGradient id="lcf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.blue}" stop-opacity=".28"/><stop offset="1" stop-color="${K.blue}" stop-opacity="0"/></linearGradient></defs><path d="${ln}L${f(e[0])} ${yb}L${f(pts[0][0])} ${yb}Z" fill="url(#lcf)"/><path d="${ln}" fill="none" stroke="${K.blue}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${f(e[0])}" cy="${f(e[1])}" r="2.8" fill="${K.wine}"/>` + (d ? `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="5.4" fill="none" stroke="${K.wine}" stroke-opacity=".5"><animate attributeName="r" values="3;8;3" dur="2.8s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".6;0;.6" dur="2.8s" repeatCount="indefinite"/></circle>` : "");
  } else o += `<path d="M${c0} ${yb}H${c1}" stroke="${K.blue}" stroke-opacity=".25" stroke-dasharray="2 5"/>` + T("rating history appears after the first live sync", c0, yb - 12, { size: 8, fill: K.dim });
  cv.add(`<g transform="translate(${cx} ${y0})">${o}</g>`, [cx, y0, w, LH], { defs: D.brn });
  if (P.leetcode.user) cv.link(LC.x, LC.w, y0, LB, `https://leetcode.com/${P.leetcode.user}`, `LeetCode profile of ${P.leetcode.user}`);

  // CodeChef and Codeforces
  const cy2 = y0 + LH + gap, pad = d ? 24 : 14;
  const small = (x, nm, rating, sub, subc, seed, url, plusTxt, frac) => {
    const gx = cx + x, ts = d ? 16 : 15, tw = measure(nm, { font: "display", weight: 700, size: ts });
    glass(cv, gx, cy2, half, SH, 14, seed);
    let c = T(nm, pad, d ? 40 : 30, { size: ts, font: "display", weight: 700, fill: "#fff" }) + (url ? arrowUp(pad + tw + 7, (d ? 40 : 30) - 11, 7.5, K.aqua) : "");
    c += sub === "stars" ? [...Array(ok(rating) ? ccStars(rating) : 0)].map((_, i) => `<g>${icon("star", pad + i * (d ? 16 : 14), d ? 49 : 38, d ? 13 : 11, subc).replace('fill="none"', `fill="${subc}"`)}<animate attributeName="opacity" values="1;.5;1" dur="${(2.4 + i * .5).toFixed(1)}s" repeatCount="indefinite"/></g>`).join("") : T(sub, pad, d ? 66 : 54, { size: d ? 11 : 11.5, weight: 700, fill: subc });
    c += T(ok(rating) ? fmt(rating) + (plusTxt ?? "") : "–", half - pad, d ? 86 : 88, { size: d ? 38 : 30, font: "display", weight: 800, fill: "url(#brn)", anchor: "end" });
    cv.add(`<g transform="translate(${gx} ${cy2})">${c}</g>`, [gx, cy2, half, SH], { defs: D.brn });
    if (url) cv.link(frac.x, frac.w, cy2, LB, url, `${nm} profile`);
  };
  const cc = S.cc, cf = S.cf;
  small(0, "CodeChef", cc.rating, "stars", CC_COL[(ok(cc.rating) ? ccStars(cc.rating) : 1) - 1], "CodeChef", P.codechef.user ? `https://www.codechef.com/users/${P.codechef.user}` : "", !cc.live && cc.plus ? "+" : "", CC);
  const rank = cf.rank && cf.rank !== "unrated" ? title(cf.rank) : ok(cf.rating) ? cfRank(cf.rating) : "Unrated";
  small(half + (d ? 12 : 10), "Codeforces", cf.rating, rank, CF_COL[rank.toLowerCase()] ?? K.aqua, "Codeforces", P.codeforces.user ? `https://codeforces.com/profile/${P.codeforces.user}` : "", !cf.live && cf.plus ? "+" : "", CF);
  return cv;
}
