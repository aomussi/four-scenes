// 演出のレベル
//   full    : すべての演出
//   lite    : ぼかし・すりガラスを使わない（低性能そうな端末）
//   minimal : 色の移り変わりだけ（「動きを減らす」設定）
const LEVELS = ["full", "lite", "minimal"];

export function motionLevel({ reduce = false, cores, memory, override } = {}) {
  if (LEVELS.includes(override)) return override;
  if (reduce) return "minimal";
  if ((memory != null && memory <= 2) || (cores != null && cores <= 2)) return "lite";
  return "full";
}
