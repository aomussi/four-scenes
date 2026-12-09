// 「4曲を通して観る」の制御（DOMに触れない）
//   play(id): Promise<boolean>  再生できたら true（端末に止められたら false）
//   scrollTo(id | "end")        その曲（または「おわりに」）へ移る
//   toast(message)              短いお知らせ
//   offerNext(id)               自動で続けられなかったとき「▶ 次の曲を再生」を出す
export function createPlayAll({ songs, play, scrollTo, toast, offerNext }) {
  let active = false;

  async function go(song) {
    scrollTo(song.id);
    const ok = await play(song.id);
    if (!ok) offerNext(song.id);
  }

  return {
    get active() {
      return active;
    },
    async start() {
      active = true;
      await go(songs[0]);
    },
    async ended(id) {
      if (!active) return;
      const i = songs.findIndex((s) => s.id === id);
      const next = songs[i + 1];
      if (i >= 0 && next) {
        toast(`次は『${next.title}』`);
        await go(next);
      } else {
        active = false;
        scrollTo("end");
      }
    },
    manual() {
      active = false;
    },
  };
}
