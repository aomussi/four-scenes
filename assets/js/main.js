// 組み立てと結線
import { renderHero, renderGreeting, renderIndex, renderSong, renderOutro, renderDock, songIdFromHash } from "./render.js";
import { motionLevel } from "./motion.js";
import { TONES, blend, toneState, sectionProgress } from "./tone.js";
import { lpfLabel, clockLabel, focusLabel } from "./readouts.js";
import { createEffects } from "./effects.js";
import { Player } from "./player.js";
import { createPlayAll } from "./playall.js";
import { createReader } from "./reader.js";

const SITE = window.SITE;
const SONGS = window.SONGS;
const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;

// ---------- 演出レベル（?motion=full|lite|minimal で上書きできる。確認用） ----------
const level = motionLevel({
  reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
  cores: navigator.hardwareConcurrency,
  memory: navigator.deviceMemory,
  override: new URLSearchParams(location.search).get("motion"),
});
root.dataset.motion = level;

// ---------- 描画 ----------
$("#hero").innerHTML = renderHero(SITE, SONGS);
$("#greet").innerHTML = renderGreeting(SITE);
$("#index").innerHTML = renderIndex(SONGS);
$("#end").insertAdjacentHTML("beforebegin", SONGS.map(renderSong).join(""));
$("#end").innerHTML = renderOutro(SITE);
$("#dock").innerHTML = renderDock(SONGS);

// ---------- 移動 ----------
const scrollBehavior = () => (level === "minimal" ? "auto" : "smooth");

// 曲の見出し（または「おわりに」）へ移る
function goTo(id, behavior = scrollBehavior()) {
  const el = id === "end" ? $("#end .eyebrow") : $(`#${id} .th`);
  if (el) el.scrollIntoView({ behavior, block: "start" });
}

$("#index").addEventListener("click", (e) => {
  const a = e.target.closest("a[href^='#']");
  const id = a && songIdFromHash(a.getAttribute("href"), SONGS);
  if (!id) return;
  e.preventDefault();
  history.replaceState(history.state, "", `#${id}`);
  goTo(id);
});

$("#again").addEventListener("click", () => {
  history.replaceState(history.state, "", location.pathname + location.search);
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
});

// ---------- 背景レイヤー ----------
const atmos = $(".atmos");
const layers = {};
for (const tone of ["paper", ...SONGS.map((s) => s.id)]) {
  const L = document.createElement("div");
  L.className = `L L-${tone}`;
  if (tone === "t04") L.innerHTML = `<div class="sky"></div>`;
  atmos.appendChild(L);
  layers[tone] = L;
}

// ---------- ドック ----------
const dock = $("#dock");
const dockBtns = Object.fromEntries([...dock.querySelectorAll("[data-go]")].map((b) => [b.dataset.go, b]));
dock.addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]");
  if (!b) return;
  history.replaceState(history.state, "", `#${b.dataset.go}`);
  goTo(b.dataset.go);
});

// ---------- 再生 ----------
const songById = Object.fromEntries(SONGS.map((s) => [s.id, s]));
const slotOf = (id) => $(`[data-slot="${id}"]`);

const toastEl = $("#toast");
let toastTimer = 0;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("on"), 2600);
}

// MV枠に重ねる案内（続きの再生・読み込みの失敗）
const clearOverlay = (slot) => slot.querySelector(".mv-over")?.remove();
function overlay(slot, html, onClick) {
  clearOverlay(slot);
  slot.insertAdjacentHTML("beforeend", `<div class="mv-over">${html}</div>`);
  slot.querySelector(".mv-over button").addEventListener("click", () => {
    clearOverlay(slot);
    onClick();
  });
}

const player = new Player({
  onEnded: (song) => playAll.ended(song.id),
  onPlay: () => requestFrame(),
  onPause: () => requestFrame(),
  onTime: (song, t) => {
    const d = player.video.duration;
    if (dockBtns[song.id] && d) dockBtns[song.id].style.setProperty("--pp", Math.min(1, t / d).toFixed(4));
  },
  onError: (song) => {
    if (song) overlay(slotOf(song.id), `<p>読み込めませんでした</p><button class="mv-retry">もう一度</button>`, () => player.reload());
  },
});

function playSong(id) {
  const slot = slotOf(id);
  clearOverlay(slot);
  return player.mount(slot, songById[id], { play: true });
}

// 端末に自動再生を止められたら、MV枠に「▶ 次の曲を再生」を出す（押せば通し再生を続ける）
function offerNext(id) {
  overlay(slotOf(id), `<button class="mv-next">▶ 次の曲を再生</button>`, async () => {
    if (!(await playSong(id))) offerNext(id);
  });
}

const playAll = createPlayAll({ songs: SONGS, play: playSong, scrollTo: (id) => goTo(id), toast, offerNext });

$("#playAll").addEventListener("click", () => playAll.start());

// ---------- 物語リーダー ----------
const reader = createReader({
  songs: SONGS,
  level,
  onNext: (id) => {
    const next = SONGS[SONGS.findIndex((s) => s.id === id) + 1];
    if (next) history.replaceState(history.state, "", `#${next.id}`);
    goTo(next ? next.id : "end");
  },
});

$("#main").addEventListener("click", (e) => {
  const play = e.target.closest("[data-play]");
  if (play) {
    playAll.manual();
    playSong(play.dataset.play);
    return;
  }
  const story = e.target.closest("[data-story]");
  if (story) reader.open(story.dataset.story);
});

// ---------- スクロールに合わせた色・計器・演出 ----------
const sections = [...document.querySelectorAll("[data-tone]")];
const songIndex = Object.fromEntries(SONGS.map((s, i) => [s.id, i]));
const themeMeta = $('meta[name="theme-color"]');
const hud = $("#hud");
const hudTrack = $("#hudTrack");
const hudRead = $("#hudRead");
const effects = createEffects({ level });
let bands = [];

function measure() {
  bands = sections.map((el) => {
    const start = el.getBoundingClientRect().top + scrollY;
    let gapEnd = start;
    if (el.classList.contains("track")) gapEnd = el.querySelector(".th").getBoundingClientRect().top + scrollY;
    else if (el.classList.contains("outro")) gapEnd = start + parseFloat(getComputedStyle(el).paddingTop);
    return { tone: el.dataset.tone, el, start, gapEnd, end: start + el.offsetHeight };
  });
  effects.measure();
}

const readout = (id, p) =>
  id === "t01" ? lpfLabel(p) : id === "t02" ? "AM 1<b>:</b>00" : id === "t03" ? focusLabel(p) : clockLabel(p);

let lastKey = "";
let lastHud = "";

function frame() {
  ticking = false;
  const vh = innerHeight;
  const y = scrollY + vh * 0.5;
  const st = toneState(y, bands);
  const key = `${st.from}:${st.to}:${st.t.toFixed(3)}`;
  if (key !== lastKey) {
    lastKey = key;
    const pal = blend(TONES[st.from], TONES[st.to], st.t);
    for (const k of ["bg", "ink", "sub", "accent"]) root.style.setProperty(`--${k}`, pal[k]);
    themeMeta.content = pal.bg;
    for (const [tone, L] of Object.entries(layers)) {
      const o = tone === st.to ? (st.from === st.to ? 1 : st.t) : tone === st.from ? 1 - st.t : 0;
      L.style.opacity = o;
    }
  }
  for (const b of bands) b.el.style.setProperty("--p", sectionProgress(y, b).toFixed(4));
  const b4 = bands.find((b) => b.tone === "t04");
  if (b4) root.style.setProperty("--p4", sectionProgress(y, b4).toFixed(4));

  // 計器とドック（曲の区間にいるときだけ）
  const cur = bands[st.index];
  const song = cur && cur.tone in songIndex ? SONGS[songIndex[cur.tone]] : null;
  hud.classList.toggle("on", !!song);
  dock.classList.toggle("on", !!song);
  if (song) {
    const hudKey = `${song.no} / ${String(SONGS.length).padStart(2, "0")}`;
    if (hudKey !== lastHud) {
      lastHud = hudKey;
      hudTrack.textContent = hudKey;
      for (const [id, btn] of Object.entries(dockBtns)) btn.classList.toggle("on", id === song.id);
    }
    hudRead.innerHTML = readout(song.id, sectionProgress(y, cur));
  } else lastHud = "";

  effects.frame({ y: scrollY, vh, playingId: player.playing ? player.song.id : null });
}

let ticking = false;
const requestFrame = () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(frame);
  }
};
const remeasure = () => {
  measure();
  lastKey = "";
  requestFrame();
};
addEventListener("scroll", requestFrame, { passive: true });
addEventListener("resize", remeasure);
new ResizeObserver(remeasure).observe($("#main"));
document.fonts.ready.then(remeasure);
remeasure();

// 曲を指定したURL（…/#t02）で開いたとき
const startId = songIdFromHash(location.hash, SONGS);
if (startId) document.fonts.ready.then(() => goTo(startId, "auto"));

