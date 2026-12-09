// 共有プレイヤー
//   ページ全体で <video> を1つだけ使い、再生する曲のMV枠（slot）へ移し替える。
//   1回タップした後は、iPhone・LINE内ブラウザでも次の曲を続けて再生しやすくするため。
//   slot には position:relative を付けておく（video は absolute で重なる）。
export class Player {
  constructor(handlers = {}) {
    this.h = handlers;
    this._song = null;
    this.slot = null;
    this.frame = null; // YouTube の iframe（限定公開に切り替えた曲用）
    const v = (this.video = document.createElement("video"));
    v.className = "mv-video";
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.setAttribute("controls", "");
    v.setAttribute("preload", "metadata");
    v.setAttribute("controlslist", "nodownload");
    const call = (name, ...args) => this.h[name] && this.h[name](this._song, ...args);
    v.addEventListener("ended", () => call("onEnded"));
    v.addEventListener("play", () => call("onPlay"));
    v.addEventListener("pause", () => call("onPause"));
    v.addEventListener("timeupdate", () => call("onTime", v.currentTime));
    v.addEventListener("error", () => call("onError"));
  }

  get song() {
    return this._song;
  }

  get playing() {
    return !!this._song && !this.video.paused && !this.video.ended;
  }

  _attach(slot) {
    if (this.slot && this.slot !== slot) this.slot.classList.remove("is-mounted");
    slot.classList.add("is-mounted");
    this.slot = slot;
  }

  _dropFrame() {
    if (this.frame) {
      this.frame.remove();
      this.frame = null;
    }
  }

  async _play() {
    try {
      await this.video.play();
      return true;
    } catch {
      return false;
    }
  }

  // 曲をslotに載せる。play が true なら再生し、端末に止められたら false を返す
  async mount(slot, song, { play = false } = {}) {
    if (song.mv.type === "youtube") {
      this.video.pause();
      this.video.remove();
      this._dropFrame();
      const f = document.createElement("iframe");
      f.className = "mv-video mv-yt";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.title = song.title;
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(song.mv.id)}?autoplay=1&playsinline=1&rel=0`;
      slot.appendChild(f);
      this.frame = f;
      this._attach(slot);
      this._song = song;
      return true;
    }
    this._dropFrame();
    if (this._song !== song || !this.video.getAttribute("src")) {
      this.video.src = song.mv.src;
      this.video.poster = song.mv.poster;
      this._song = song;
    }
    if (this.video.parentNode !== slot) slot.appendChild(this.video);
    this._attach(slot);
    return play ? this._play() : true;
  }

  // 読み込みに失敗したときの「もう一度」
  async reload() {
    this.video.load();
    return this._play();
  }

  pause() {
    this.video.pause();
  }
}
