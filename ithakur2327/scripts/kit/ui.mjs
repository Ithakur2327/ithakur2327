// Small helpers shared by the sections.
import * as si from "simple-icons";
import { f, K } from "./core.mjs";
import { icon } from "../lib/svg.mjs";

export const fdate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const ago = (iso) => {
  if (!iso) return "";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
  if (d < 1) return "today";
  if (d === 1) return "yesterday";
  if (d < 14) return `${d} days ago`;
  if (d < 60) return `${Math.floor(d / 7)} weeks ago`;
  if (d < 365) return `${Math.floor(d / 30)} months ago`;
  return `${Math.floor(d / 365)} years ago`;
};
export const arrowUp = (x, y, s, c) => `<path d="M${f(x)} ${f(y + s)}L${f(x + s)} ${f(y)}M${f(x + 1)} ${f(y)}H${f(x + s)}V${f(y + s - 1)}" stroke="${c}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const lcSolved = (L) => (L.live && L.easy != null ? L.easy + L.medium + L.hard : L.solved);

// real brand logos (LinkedIn is not in simple-icons any more, so its path is here)
const brand = (d, x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s / 24})" d="${d}" fill="${c}"/>`;
const LI = "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";
export const LOGO = { portfolio: (x, y) => icon("globe", x, y, 13, K.aqua), linkedin: (x, y) => brand(LI, x, y, 13, "#4C9BE8"), x: (x, y) => brand(si.siX.path, x + .5, y + .5, 12, "#FFFFFF"), leetcode: (x, y) => brand(si.siLeetcode.path, x, y, 13, "#FFA116"), email: (x, y) => brand(si.siGmail.path, x, y, 13, "#F0574B") };

// logos for the solid link buttons: white on brand colours, dark on LeetCode orange
export const LOGO_ON = { portfolio: (x, y) => icon("globe", x, y, 13, "#FFFFFF"), linkedin: (x, y) => brand(LI, x, y, 13, "#FFFFFF"), x: (x, y) => brand(si.siX.path, x + .5, y + .5, 12, "#FFFFFF"), leetcode: (x, y) => brand(si.siLeetcode.path, x, y, 13, "#1A1A1A"), email: (x, y) => brand(si.siGmail.path, x, y, 13, "#FFFFFF") };
