// データ → HTML文字列（DOMに触れない）
import { esc, lyricsHTML, fmt, totalDuration, hasStory, readMinutes, firstLine } from "./text.js";
import { TONES } from "./tone.js";

// 曲を表す色（表紙の帯・収録曲の印・表紙画像で共通）
const keyColor = (id) => (TONES[id] ? TONES[id].accent : "currentColor");

const posterSrc = (mv) => (mv.type === "youtube" ? `https://i.ytimg.com/vi/${encodeURIComponent(mv.id)}/hqdefault.jpg` : mv.poster);

export function renderHero(site, songs) {
  const total = fmt(totalDuration(songs));
  const stops = songs.map((s, i) => `${keyColor(s.id)} ${(i / songs.length) * 100}% ${((i + 1) / songs.length) * 100}%`).join(",");
  return `
    <div class="hero">
      <div>
        <p class="eyebrow">${esc(site.titleEn)}</p>
        <p class="hero-sub">${esc(site.subtitle)}</p>
      </div>
      <div class="hero-title">
        <div class="spectrum" aria-hidden="true" style="background:linear-gradient(180deg,${stops})"></div>
        <p class="band">${esc(site.band)}</p>
        <h1>${esc(site.title)}</h1>
      </div>
      <div class="hero-foot">
        <button class="cta" id="playAll"><span class="tri" aria-hidden="true"></span>4曲を通して観る <small>${total}</small></button>
        <div class="cue" aria-hidden="true"><span>${songs.length} SONGS · ${total}</span><span>SCROLL</span></div>
      </div>
    </div>`;
}

// 挨拶と Note は制作者本人の言葉だけを出す（空なら何も出さない）
export function renderGreeting(site) {
  const paras = site.greeting.filter((p) => p.trim()).map((p) => `<p>${esc(p)}</p>`).join("");
  const note = site.welcome.trim() ? `<aside class="welcome"><p class="label">Note</p><p>${esc(site.welcome)}</p></aside>` : "";
  return paras + note;
}

export function renderIndex(songs) {
  const items = songs
    .map(
      (s) => `<li><a href="#${s.id}">
        <span class="n">${esc(s.no)}</span>
        <span class="t"><span class="sw" style="background:${keyColor(s.id)}"></span>${esc(s.title)}</span>
        <span class="d">${fmt(s.duration)}</span>
        <span class="st">${hasStory(s) ? "物語" : "物語は準備中"}</span></a></li>`
    )
    .join("");
  return `<p class="label">Set list</p><ol>${items}</ol>
    <div class="total"><span>${songs.length} SONGS</span><span>TOTAL ${fmt(totalDuration(songs))}</span></div>`;
}

function storyBlock(s) {
  if (hasStory(s)) {
    return `<div class="story" data-focus><p class="label">Story</p>
      <p class="story-lead">${esc(firstLine(s))}</p>
      <button class="story-btn" data-story="${s.id}"><span>物語を読む</span><span><small>約${readMinutes(s)}分</small><span class="arr" aria-hidden="true"></span></span></button></div>`;
  }
  return `<div class="story" data-focus><p class="label">Story</p>
    <div class="soon-box"><p class="soon-en">Coming Soon</p></div></div>`;
}

export function renderSong(s) {
  const extraHead = s.id === "t01" ? `<div class="thennow" aria-hidden="true"><span data-tn="then">THEN</span><span data-tn="now">NOW</span></div>` : "";
  const neon = s.id === "t02" ? `<div class="neonwords" aria-hidden="true"><span class="w1">DANCING</span><span class="w2">LUCKY</span><span class="w3">FUNKY</span></div>` : "";
  const spark = s.id === "t03" ? `<div class="spark" aria-hidden="true"></div>` : "";
  return `<section class="track" id="${s.id}" data-tone="${s.id}" data-song="${s.id}">
    ${neon}
    <header class="th" data-focus>
      <div>
        <p class="th-no">${esc(s.no)}</p>
        <p class="th-ro">${esc(s.romaji)} · ${fmt(s.duration)}</p>
        <p class="th-scene"><b>${esc(s.scene.temp)}</b></p>
        ${extraHead}
      </div>
      <h2 class="th-title">${esc(s.title)}</h2>
    </header>
    <div class="mv" data-slot="${s.id}" data-focus>
      <button class="poster" data-play="${s.id}" aria-label="${esc(s.title)} のMVを再生">
        <img src="${esc(posterSrc(s.mv))}" alt="" loading="lazy"><span class="play" aria-hidden="true"></span><span class="dur">${fmt(s.duration)}</span>
      </button>
    </div>
    <div class="body">
      <div class="lyrics" data-focus><p class="label">Lyrics</p>${lyricsHTML(s.lyrics)}</div>
      ${storyBlock(s)}
      ${spark}
    </div>
  </section>`;
}

export function renderOutro(site) {
  return `<p class="eyebrow">SEE YOU ON STAGE</p>
    <h2>${esc(site.live.name)}</h2>
    <dl><dt>DATE</dt><dd>${esc(site.live.date)}</dd><dt>VENUE</dt><dd>${esc(site.live.venue)}</dd><dt>TIME</dt><dd>${esc(site.live.time)}</dd></dl>
    <button class="cta" id="again"><span class="tri" aria-hidden="true"></span>もう一度、最初から</button>
    <p class="credit">${esc(site.author)} / ${esc(site.band)}</p>`;
}

export function renderDock(songs) {
  return songs.map((s) => `<button data-go="${s.id}" aria-label="${esc(s.no)} ${esc(s.title)}"><span>${esc(s.no)}</span><i></i></button>`).join("");
}

export function songIdFromHash(hash, songs) {
  const id = (hash || "").replace(/^#/, "");
  return songs.some((s) => s.id === id) ? id : null;
}

