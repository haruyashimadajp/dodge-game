// Difficulty gauge: a player who never moves stands at 5 places on the floor; count the hits (short invulnerability).
//   node tools/idle.cjs <songId> [invuln=0.15]
// Reference averages (invuln 0.15): chain 69, baile 79, sanctus 71-80, tectonic 129 (hard). Higher = denser.
// It cannot see attacks that force you to run (wind, half-floor strikes), so read it as a rough density number.
const { openGame } = require('./pw.cjs');
(async () => {
  const [id, inv = '0.15'] = process.argv.slice(2);
  const { browser, page, errors } = await openGame();
  const out = [];
  for (const px of [100, 250, 390, 550, 700]) {
    out.push(await page.evaluate(([id, px, inv]) => {
      selectSong(SONGS.findIndex(s => s.id === id)); start(); bgm.pause();
      let hits = 0; hitPlayer = () => { hits++; invuln = inv; };
      while (running && songTime < SONG_END - 0.2) { player.x = px; update(1 / 60); }
      return hits;
    }, [id, px, +inv]));
  }
  console.log(id, out.join(' '), 'avg', (out.reduce((a, c) => a + c) / out.length).toFixed(1), errors.slice(0, 3));
  await browser.close();
})();
