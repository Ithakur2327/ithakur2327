// Contributions: an isometric city, one block per day. Height and colour both follow that day's contribution count
// (cool tones only: teal > cyan > sky > violet > lilac). The city builds itself, holds, fades and starts over.
// Desktop adds the realism (lit windows, antennas, soft shadows, edge light); phones get a lighter city so they never lag.
import { K, D, f, g3, fmt, T, MO, measure, wrap, glass, boxed } from "./core.mjs";
import { mix } from "../lib/color.mjs";
import { fdate } from "./ui.mjs";

const RAMP = [[0, "#0E7C86"], [.2, "#14A3A8"], [.4, "#2CC6D3"], [.58, "#4FD0F0"], [.72, "#6CC3FF"], [.82, "#A57BFF"], [.92, "#C7A4FF"], [1, "#F0E6FF"]];
const ramp = (t) => { for (let i = 1; i < RAMP.length; i++) if (t <= RAMP[i][0]) { const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i]; return mix(ca, cb, (t - a) / (b - a)); } return RAMP[RAMP.length - 1][1]; };
const hz = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const DUR = 14, RISE = 1.6; // seconds

// lit and dark windows on both faces of a tall building (isometric parallelograms)
function windows(x, yy, a2, b2, h, key) {
  let lit = "", dark = "";
  const rows = Math.min(11, Math.floor((h - 6) / 4.6));
  for (let r = 0; r < rows; r++) for (const face of [0, 1]) for (let c = 0; c < 2; c++) {
    const u0 = .17 + c * .42, u1 = u0 + .25, v0 = 4 + r * 4.6, v1 = v0 + 2.2, xs = face ? x : x - a2, yb = (u) => (face ? yy + b2 * (1 - u) : yy + b2 * u);
    const p = `M${f(xs + u0 * a2)} ${f(yb(u0) - v0)}L${f(xs + u1 * a2)} ${f(yb(u1) - v0)}L${f(xs + u1 * a2)} ${f(yb(u1) - v1)}L${f(xs + u0 * a2)} ${f(yb(u0) - v1)}Z`;
    lit += p; // every window is lit
  }
  return `<path d="${lit}" fill="#EEFBFF" fill-opacity=".95"/>`;
}

export function contrib(P, s, L) {
  const d = L.k === "d", H = d ? 372 : 372, w = L.w - 2 * L.inset, cx = L.inset, { cv, y0 } = boxed("contrib", "Contributions", "Live from GitHub, refreshed daily", H, L);
  glass(cv, cx, y0, w, H, 14, "GitHub activity");
  const days = s.days, first = new Date(days[0].date + "T00:00:00Z"), sun = new Date(first);
  sun.setUTCDate(sun.getUTCDate() - sun.getUTCDay());
  let g = days.map((q) => { const t = new Date(q.date + "T00:00:00Z"); return { ...q, dow: t.getUTCDay(), wk: Math.floor((t - sun) / (7 * 864e5)) }; });
  const act0 = g.filter((q) => q.n), w0 = act0.length ? Math.max(0, Math.min(...act0.map((q) => q.wk)) - 4) : 0; // a young account would be a long empty slab: start a month before the first active week
  g = g.filter((q) => q.wk >= w0).map((q) => ({ ...q, wk: q.wk - w0 }));
  const WK = Math.max(...g.map((q) => q.wk)) + 1, a = d ? Math.min(8.4, 500 / (WK + 7)) : Math.min(5.6, 330 / (WK + 7)), b = a * .64, ox = d ? 484 : 190, top = d ? 58 : 102, TH = d ? 8 : 5, hs = d ? 66 : 56, mid = (WK - 7) / 2, cap = Math.max(20, s.best.n);
  const Pt = (i, j) => [ox + (i - j - mid) * a, top + (i + j) * b], pl = (p) => p.map((q) => f(q[0]) + "," + f(q[1])).join(" ");
  const ncol = (n) => ramp(Math.pow(Math.min(1, n / cap), .72)), PEAK = ncol(cap), used = new Set(g.filter((q) => q.n).map((q) => Math.min(q.n, cap)));
  let defs = D.blu + `<radialGradient id="gw" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${PEAK}" stop-opacity=".4"/><stop offset="1" stop-color="${PEAK}" stop-opacity="0"/></radialGradient><radialGradient id="hz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5B7CFF" stop-opacity=".2"/><stop offset="1" stop-color="#5B7CFF" stop-opacity="0"/></radialGradient>`;
  for (const l of used) defs += `<linearGradient id="bl${l}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(ncol(l), "#000000", .14)}"/><stop offset="1" stop-color="${mix(ncol(l), "#000000", .5)}"/></linearGradient><linearGradient id="br${l}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(ncol(l), "#000000", .4)}"/><stop offset="1" stop-color="${mix(ncol(l), "#000000", .7)}"/></linearGradient>`;
  // ground slab and tiles (static)
  const [A0, A1, A2, A3] = [Pt(0, 0), Pt(WK, 0), Pt(WK, 7), Pt(0, 7)], dn = (p) => [p[0], p[1] + TH];
  let ground = d ? `<ellipse cx="${f(ox + WK * a * .15)}" cy="${f(top + WK * b * 1.05)}" rx="${f(WK * a * .7)}" ry="${f(WK * b * 1.3)}" fill="url(#hz)"/>` : "";
  ground += `<polygon points="${pl([A3, A2, dn(A2), dn(A3)])}" fill="#161c28"/><polygon points="${pl([A2, A1, dn(A1), dn(A2)])}" fill="#0c1018"/><polygon points="${pl([A0, A1, A2, A3])}" fill="#fff" fill-opacity=".03" stroke="#fff" stroke-opacity=".12" stroke-width=".6"/>`;
  const sorted = [...g].sort((p, q) => p.wk + p.dow - (q.wk + q.dow) || p.wk - q.wk);
  sorted.forEach((q) => { const [x, y] = Pt(q.wk, q.dow); ground += `<polygon points="${pl([[x, y], [x + a, y + b], [x, y + 2 * b], [x - a, y + b]])}" fill="#fff" fill-opacity="${q.n ? .02 : .045}" stroke="#fff" stroke-opacity=".05" stroke-width=".4"/>`; });
  // buildings: each one is a single group that rises from its base with one smooth scale animation; faces, windows and roof move together
  const act = sorted.filter((q) => q.n), tall = new Set([...act].sort((p, q) => q.n - p.n).slice(0, 3).map((q) => q.date));
  let city = "", mk = "", best = null;
  act.forEach((q) => {
    const [x, y] = Pt(q.wk, q.dow), yy = y + b, v = Math.min(1, q.n / cap), h = 3 + v * hs, a2 = a * .86, b2 = b * .86, l = Math.min(q.n, cap), col = ncol(q.n);
    const dl = q.wk / WK * 3.2 + q.dow * .04, t0 = dl / DUR, t1 = (dl + RISE) / DUR;
    let inner = "";
    if (d) {
      const Ls = h * .5, sx = Ls * .9, sy = Ls * .42;
      inner += `<polygon points="${pl([[0, b2], [a2, 0], [a2 + sx, sy], [sx, b2 + sy]])}" fill="#000" fill-opacity=".3"/>`;
      if (v > .6) inner += `<ellipse cx="0" cy="${f(b2)}" rx="${f(a * 2.4)}" ry="${f(b * 2.8)}" fill="url(#gw)"/>`;
    }
    inner += `<polygon points="${pl([[-a2, -h], [0, b2 - h], [0, b2], [-a2, 0]])}" fill="url(#bl${l})"/><polygon points="${pl([[a2, -h], [0, b2 - h], [0, b2], [a2, 0]])}" fill="url(#br${l})"/>`;
    if (v > .3 && h > 12) inner += windows(0, 0, a2, b2, h, q.date);
    else if (h > 12) { let st = ""; for (let r = 5.5; r < h - 2; r += 5.5) st += `M${f(-a2)} ${f(-h + r)}L0 ${f(b2 - h + r)}M${f(a2)} ${f(-h + r)}L0 ${f(b2 - h + r)}`; inner += `<path d="${st}" stroke="#000" stroke-opacity=".17" stroke-width=".5"/>`; }
    if (d) inner += `<line x1="0" y1="${f(b2)}" x2="0" y2="${f(b2 - h)}" stroke="#fff" stroke-opacity=".26" stroke-width=".6"/>`;
    if (d && tall.has(q.date)) inner += `<path d="M0 ${f(-h)}V${f(-h - 11)}" stroke="#E6EEFF" stroke-opacity=".6" stroke-width=".7"/><circle cx="0" cy="${f(-h - 11.5)}" r="1.2" fill="${PEAK}"/>`;
    inner += `<polygon points="${pl([[0, -b2 - h], [a2, -h], [0, b2 - h], [-a2, -h]])}" fill="${mix(col, "#ffffff", .12)}" stroke="#fff" stroke-opacity=".32" stroke-width=".5"/>`;
    city += `<g transform="translate(${f(x)} ${f(yy)})"><g><animateTransform attributeName="transform" type="scale" values="1 0;1 0;1 1;1 1" keyTimes="0;${g3(t0)};${g3(t1)};1" calcMode="spline" keySplines="0 0 1 1;.22 1 .36 1;0 0 1 1" dur="${DUR}s" repeatCount="indefinite"/>${inner}</g></g>`;
    if (q.date === s.best.date) best = { x, y: yy - h, t1 };
  });
  if (best) {
    const tag = `${s.best.n} · ${fdate(s.best.date)}`, fs = d ? 8.5 : 8, tw = 16 + measure(tag, { font: "mono", size: fs, weight: 500 }), ly = best.y - (d ? 46 : 36), bx = best.x, lh = d ? 18 : 16;
    mk = `<g><animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${g3(best.t1)};${g3(best.t1 + .03)};1" dur="${DUR}s" repeatCount="indefinite"/><path d="M${f(bx)} ${f(best.y - 3)}V${f(ly + lh)}" stroke="${PEAK}" stroke-width="1" stroke-opacity=".9"/><circle cx="${f(bx)}" cy="${f(best.y)}" r="4.6" fill="none" stroke="${PEAK}" stroke-opacity=".8"><animate attributeName="r" values="4.6;9;4.6" dur="2.4s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".8;0;.8" dur="2.4s" repeatCount="indefinite"/></circle><circle cx="${f(bx)}" cy="${f(best.y)}" r="1.9" fill="#fff"/><rect x="${f(bx - tw / 2)}" y="${f(ly)}" width="${f(tw)}" height="${lh}" rx="${lh / 2}" fill="rgba(6,10,14,.92)" stroke="${PEAK}" stroke-opacity=".85"/>${T(tag, f(bx), f(ly + lh / 2 + fs * .36), { size: fs, font: "mono", weight: 500, fill: "#F6EEFF", anchor: "middle" })}</g>`;
  }
  let o = ground + `<g><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.87;.95;1" dur="${DUR}s" repeatCount="indefinite"/>${city}</g>${mk}`;
  const cs = s.currentStreak ?? 0, stats = [[fmt(s.total), "contributions in 12 months"], [fmt(s.active), "days with a contribution"], [String(s.longestStreak), "days, longest streak"]];
  const box = (x, yy, bw, dot, k, v) => `<rect x="${x + .5}" y="${yy + .5}" width="${bw}" height="34" rx="9" fill="rgba(0,0,0,.3)" stroke="${K.blue}" stroke-opacity=".28"/><circle cx="${x + 13}" cy="${yy + 12}" r="2.7" fill="${dot}"/>` + MO(k, x + 21, yy + 15, { size: d ? 7.5 : 8.5 }) + T(v, x + 13, yy + 28, { size: d ? 10.5 : 11.5, font: "mono", weight: 500, fill: K.pearl });
  if (d) {
    stats.forEach(([v, l], i) => { const yy = 66 + i * 58; o += T(v, 28, yy, { size: 30, font: "display", weight: 800, fill: "url(#blu)" }) + T(l, 29, yy + 18, { size: 9.5, fill: K.mist }) + (i ? `<path d="M28 ${yy - 32}H184" stroke="${K.blue}" stroke-opacity=".16"/>` : ""); });
    o += box(28, 218, 164, PEAK, "busiest day", `${fdate(s.best.date)}, ${s.best.n}`) + box(28, 260, 164, ramp(.45), "current streak", `${cs} ${cs === 1 ? "day" : "days"}`);
    o += MO("one block per day, last 12 months", 28, H - 22, { size: 7.5, fill: K.dim }) + MO(s.cached ? `numbers from ${fdate(s.syncedAt)}` : `refreshed ${fdate(s.syncedAt)}`, w - 26, H - 18, { anchor: "end", size: 7.5, fill: K.dim });
  } else {
    stats.forEach(([v, l], i) => { const x = 16 + i * 122; o += T(v, x, 48, { size: 27, font: "display", weight: 800, fill: "url(#blu)" }); wrap(l, 108, { size: 9.5 }).forEach((t, k) => (o += T(t, x + 1, 64 + k * 12, { size: 9.5, fill: K.mist }))); });
    o += box(14, H - 92, 171, PEAK, "busiest day", `${fdate(s.best.date)}, ${s.best.n}`) + box(195, H - 92, 171, ramp(.45), "current streak", `${cs} ${cs === 1 ? "day" : "days"}`);
    o += MO("one block per day, last 12 months", 16, H - 24, { size: 8.5, fill: K.dim }) + MO(s.cached ? `numbers from ${fdate(s.syncedAt)}` : `refreshed ${fdate(s.syncedAt)}`, w - 16, H - 24, { anchor: "end", size: 8.5, fill: K.dim });
  }
  cv.add(`<g transform="translate(${cx} ${y0})">${o}</g>`, [cx, y0, w, H], { defs });
  return cv;
}
