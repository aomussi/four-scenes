// 物語リーダー
//   ページの上に重ねて開く。URLは変えずに履歴を1つ積むので、端末の「戻る」でも閉じられる。
//   再生中の動画は止めない（物語を読みながら聴ける）。
import { TONES, READER_TONES, blend } from "./tone.js";
import { storyHTML, hasStory } from "./text.js";

// 読み進めるにつれて移る色（専用の色がない曲は、曲の色のまま）
export const readerTones = (id) => READER_TONES[id] || { from: TONES[id] || TONES.paper, to: TONES[id] || TONES.paper };

export const readerNextLabel = (songs, id) => (songs.findIndex((s) => s.id === id) === songs.length - 1 ? "おわりへ" : "次の曲へ");

// level は受け取るだけ（動きの抑え方は html[data-motion] を見る CSS 側で決まる）
export function createReader({ songs, level, onNext }) {
  const $ = (s) => document.querySelector(s);
  const el = $("#reader");
  const scroller = el.querySelector(".reader-scroll");
  const label = $("#readerLabel");
  const title = $("#readerTitle");
  const body = $("#readerBody");
  const closeX = $("#readerX");
  const nextBtn = $("#readerNext");
  let current = null; // 開いている曲の id
  let afterClose = null; // 閉じ終わったあとにすること（「次の曲へ」）
  let returnFocus = null;
  let restoreMode = null; // 開く前の history.scrollRestoration

  function paint() {
    const max = scroller.scrollHeight - scroller.clientHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / max)) : 0;
    const { from, to } = readerTones(current);
    const pal = blend(from, to, p);
    for (const k of ["bg", "ink", "sub", "accent"]) el.style.setProperty(`--r-${k}`, pal[k]);
    el.style.setProperty("--rp", p.toFixed(4));
  }

  let ticking = false;
  scroller.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (current) paint();
      });
    },
    { passive: true }
  );

  function open(id) {
    const song = songs.find((s) => s.id === id);
    if (!song || !hasStory(song)) return;
    const wasOpen = !!current;
    if (!wasOpen) returnFocus = document.activeElement;
    current = id;
    el.dataset.song = id;
    label.textContent = `${song.no}  ${song.romaji}`;
    title.textContent = song.title;
    body.innerHTML = storyHTML(song.story.body);
    nextBtn.textContent = readerNextLabel(songs, id);
    el.hidden = false;
    el.classList.add("open");
    document.documentElement.style.overflow = "hidden";
    scroller.scrollTop = 0;
    paint();
    if (!wasOpen) {
      // 戻るで閉じたとき、ブラウザがスクロール位置を復元して「次の曲へ」の移動を打ち消さないようにする
      restoreMode = history.scrollRestoration;
      history.scrollRestoration = "manual";
      history.pushState({ reader: id }, "");
    }
    closeX.focus({ preventScroll: true });
  }

  // 実際に閉じる（popstate から、または積んだ履歴がないとき直接）
  function hide() {
    if (!current) return;
    const id = current;
    current = null;
    el.classList.remove("open");
    el.hidden = true;
    document.documentElement.style.overflow = "";
    if (restoreMode) history.scrollRestoration = restoreMode;
    restoreMode = null;
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
    const then = afterClose;
    afterClose = null;
    if (then) then(id);
  }

  // 閉じる操作は履歴を1つ戻す（積んだ分を消費して、ページの履歴を汚さない）
  function close(then = null) {
    if (!current) return;
    afterClose = then;
    if (history.state && history.state.reader) history.back();
    else hide();
  }

  addEventListener("popstate", () => {
    if (current) hide();
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && current) close();
  });
  closeX.addEventListener("click", () => close());
  $("#readerClose").addEventListener("click", () => close());
  nextBtn.addEventListener("click", () => close((id) => onNext(id)));

  return {
    open,
    close: () => close(),
    get isOpen() {
      return !!current;
    },
  };
}
