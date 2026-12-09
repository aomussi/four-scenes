// 色の定義と計算（DOMに触れない）
//   Palette = { bg, ink, sub, accent }（すべて #rrggbb）

export const TONES = {
  paper: { bg: "#f4f3ef", ink: "#1b1b1d", sub: "#6e6c66", accent: "#1b1b1d" },
  t01: { bg: "#dcecfb", ink: "#0d2846", sub: "#3d6690", accent: "#1a64b5" },
  t02: { bg: "#08090f", ink: "#f4effb", sub: "#a79fc4", accent: "#ff5eb6" },
  t03: { bg: "#0e110d", ink: "#e6e3d3", sub: "#93977f", accent: "#e3d59a" },
  t04: { bg: "#1f1c35", ink: "#fbf1ec", sub: "#dbc2cb", accent: "#ffa071" },
};

// ページを上から下へ進んだときのトーンの並び（最後は紙＝平熱に戻る）
export const TONE_ORDER = ["paper", "t01", "t02", "t03", "t04", "paper"];

// 物語リーダー: 読み進めるにつれて from → to へ（01: 昼の空 → 夕暮れ、04: 夕暮れ → 夜）
export const READER_TONES = {
  t01: { from: TONES.t01, to: { bg: "#f6dcc6", ink: "#3b2417", sub: "#7c5440", accent: "#c8622c" } },
  t04: {
    from: { bg: "#5b3a55", ink: "#fbf1ec", sub: "#e2c7cf", accent: "#ffa071" },
    to: { bg: "#141729", ink: "#eef0fa", sub: "#a9aecb", accent: "#ffb38a" },
  },
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const toHex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");

export function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return toHex(A.map((v, i) => Math.round(v + (B[i] - v) * t)));
}

// WCAG 2 の相対輝度とコントラスト比
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const smoothstep = (t) => {
  t = clamp01(t);
  return t * t * (3 - 2 * t);
};

// bg・sub・accent は線形に混ぜ、ink は混ぜた背景に対して読みやすい方を選ぶ
// （明→暗の途中で、背景も文字も灰色になって読めなくなるのを防ぐ）。
// sub・accent も、混ぜた色が背景に対して3:1を下回る間だけ ink に置き換える。
export function blend(a, b, t) {
  const bg = mixHex(a.bg, b.bg, t);
  const ink = contrast(bg, a.ink) >= contrast(bg, b.ink) ? a.ink : b.ink;
  const legible = (c) => (contrast(bg, c) >= 3 ? c : ink);
  return { bg, ink, sub: legible(mixHex(a.sub, b.sub, t)), accent: legible(mixHex(a.accent, b.accent, t)) };
}

// Band = { tone, start, gapEnd, end }（文書上のy座標。gapEnd は区間先頭の、文字のない余白の終わり）
// 色が変わるのは y が [start, gapEnd) にあるときだけ。
export function toneState(y, bands) {
  let index = 0;
  for (let i = 0; i < bands.length; i++) if (y >= bands[i].start) index = i;
  const band = bands[index];
  if (index >= 1 && y < band.gapEnd && band.gapEnd > band.start) {
    return { from: bands[index - 1].tone, to: band.tone, t: smoothstep((y - band.start) / (band.gapEnd - band.start)), index };
  }
  return { from: band.tone, to: band.tone, t: 0, index };
}

export const sectionProgress = (y, band) => clamp01((y - band.start) / (band.end - band.start));
