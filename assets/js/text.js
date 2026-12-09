// 文字の整形（DOMに触れない）
//   ルビ: {漢字|よみ}
//   物語: 行頭の全角/半角スペースは字下げ、空行は段落の区切り

const RUBY = /\{([^|{}]+)\|([^{}]+)\}/g;

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const ruby = (s) => esc(s).replace(RUBY, "<ruby>$1<rt>$2</rt></ruby>");

export const plain = (s) => String(s).replace(RUBY, "$1");

// 歌詞 → 連（.stanza）ごとの行（.ly）。行番号 --i は通しで振る（順に現れる演出用）
export function lyricsHTML(text) {
  let n = 0;
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((st) => {
      const lines = st.split("\n").map((l) => l.trim()).filter(Boolean);
      return `<div class="stanza">${lines.map((l) => `<span class="ly" style="--i:${n++}">${ruby(l)}</span>`).join("")}</div>`;
    })
    .join("");
}

export function storyHTML(body) {
  const out = [];
  let gap = false;
  for (const raw of body.replace(/^\n+|\n+$/g, "").split("\n")) {
    if (!raw.trim()) {
      gap = true;
      continue;
    }
    const cls = [/^[ 　]/.test(raw) ? "in" : "", gap && out.length ? "gap" : ""].filter(Boolean).join(" ");
    out.push(`<p${cls ? ` class="${cls}"` : ""}>${ruby(raw.replace(/^[ 　]+/, ""))}</p>`);
    gap = false;
  }
  return out.join("");
}

export const fmt = (sec) => {
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export const totalDuration = (songs) => songs.reduce((a, s) => a + s.duration, 0);

export const hasStory = (song) => !!(song.story && song.story.status === "published" && song.story.body.trim());

export const readMinutes = (song) => Math.max(1, Math.round(plain(song.story.body).replace(/\s/g, "").length / 450));

export const firstLine = (song) =>
  plain(song.story.body.split("\n").find((l) => l.trim()) || "").replace(/^[ 　]+/, "").trim();
