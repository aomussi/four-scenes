// 上部の計器に出す文字列（p は区間内の進み具合 0〜1）

const clamp01 = (v) => Math.min(1, Math.max(0, v));

// 01 ローパス・サマー: 18.0 kHz → 1.4 kHz（対数的に下がっていく）
export const lpfLabel = (p) => `LPF ${(18 * (1.4 / 18) ** clamp01(p)).toFixed(1)} kHz`;

// 04 夕焼けと平熱: PM 4:48 → PM 6:36
export function clockLabel(p) {
  const min = Math.round(16 * 60 + 48 + (18 * 60 + 36 - (16 * 60 + 48)) * clamp01(p));
  return `PM ${Math.floor(min / 60) - 12}:${String(min % 60).padStart(2, "0")}`;
}

// 03 地底より: 0.3 m → ∞
export function focusLabel(p) {
  p = clamp01(p);
  if (p >= 0.9) return "FOCUS ∞";
  const m = 0.3 * 100 ** (p / 0.9);
  return `FOCUS ${m < 10 ? m.toFixed(1) : Math.round(m)} m`;
}
