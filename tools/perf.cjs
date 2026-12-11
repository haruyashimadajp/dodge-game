// Draw-time check at the highest quality: average and 95th percentile of drawScene() over the whole song.
//   node tools/perf.cjs <songId>
// Headless Chromium shows a 100-600 ms spike about every 48 frames in every song (an artifact of the headless setup);
// judge by p95. Recent songs: p95 1-4 ms.
const { openGame } = require('./pw.cjs');
(async () => {
  const [id] = process.argv.slice(2);
  const { browser, page, errors } = await openGame({ viewport: { width: 900, height: 850 } });
  const r = await page.evaluate(id => {
    setGfx('2'); selectSong(SONGS.findIndex(s => s.id === id)); start(); bgm.pause(); hitPlayer = () => { invuln = 1; };
    const per = [];
    while (running && songTime < SONG_END - 0.3) { update(1 / 60); updateFx(1 / 60); const t0 = performance.now(); drawScene(); per.push(performance.now() - t0); }
    per.sort((a, b) => a - b);
    return { avg: (per.reduce((a, b) => a + b) / per.length).toFixed(2), p95: per[Math.floor(per.length * 0.95)].toFixed(2), worst: per[per.length - 1].toFixed(1) };
  }, id);
  console.log(id, JSON.stringify(r), errors.slice(0, 3));
  await browser.close();
})();
