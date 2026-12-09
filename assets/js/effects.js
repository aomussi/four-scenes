// 曲ごとの小さな仕掛け（DOM）
//   level: "full" | "lite" | "minimal"（minimal では何もしない＝色の移り変わりだけ残る）
//   frame({ y, vh, playingId }): y はスクロール位置（画面上端）、vh は画面の高さ
const clamp01 = (v) => Math.min(1, Math.max(0, v));

const box = (el) => {
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY };
};

// watch が見えたら target に cls を付ける（一度だけ）
function once(watch, target, cls, threshold) {
  if (!watch || !target || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      target.classList.add(cls);
      io.disconnect();
    }
  }, { threshold });
  io.observe(watch);
}

export function createEffects({ level }) {
  const off = level === "minimal";
  const sec1 = document.querySelector('[data-song="t01"]');
  const sec3 = document.querySelector('[data-song="t03"]');
  let t01 = null;
  let t03 = null;

  if (!off) {
    // 02: 見出しが見えたら題名を点灯 / 04: 歌詞が見えたら1行ずつ灯す
    once(document.querySelector('[data-song="t02"] .th'), document.querySelector('[data-song="t02"]'), "inview", 0.4);
    const ly4 = document.querySelector('[data-song="t04"] .lyrics');
    once(ly4, ly4, "in", 0.12);
  }

  return {
    measure() {
      if (off) return;
      const title = sec1?.querySelector(".th-title");
      if (title) {
        const b = box(title);
        t01 = { title, c: (b.top + b.bottom) / 2, sec: box(sec1), tn: [...sec1.querySelectorAll("[data-tn]")] };
      }
      if (sec3) {
        t03 = { sec: box(sec3), spark: sec3.querySelector(".spark"), els: [...sec3.querySelectorAll("[data-focus]")].map((el) => ({ el, ...box(el) })) };
      }
    },

    frame({ y, vh, playingId }) {
      if (off) return;
      const center = y + vh / 2;

      // 01: 題名は画面中央でだけくっきり。区間の後半で THEN → NOW
      if (t01) {
        const d = Math.abs(t01.c - center) / vh;
        if (level === "full") t01.title.style.setProperty("--lpf", `${Math.min(6, d * 12).toFixed(2)}px`);
        else t01.title.style.setProperty("--lpo", (1 - Math.min(0.6, d)).toFixed(3));
        const p = clamp01((center - t01.sec.top) / (t01.sec.bottom - t01.sec.top));
        t01.tn.forEach((el) => el.classList.toggle("on", (el.dataset.tn === "now") === (p >= 0.5)));
      }

      // 03: 画面中央の線に重なる要素だけピントが合う（再生中のMVにはかけない）
      if (t03) {
        for (const o of t03.els) {
          const d = Math.max(0, o.top - center, center - o.bottom);
          const t = clamp01((d - vh * 0.05) / (vh * 0.4));
          const skip = playingId === "t03" && o.el.classList.contains("mv");
          o.el.style.setProperty("--fo", skip ? "1" : (1 - t * 0.65).toFixed(3));
          if (level === "full") o.el.style.setProperty("--fb", skip ? "0px" : `${(t * 4).toFixed(2)}px`);
        }
        // 区間の終わりで小さな十字の光
        if (t03.spark && center > t03.sec.top + (t03.sec.bottom - t03.sec.top) * 0.85) t03.spark.classList.add("on");
      }
    },
  };
}
