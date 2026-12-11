// Screenshots of a song at given times (seconds). The game is paused after drawing so the frame matches the time.
//   node tools/shots.cjs <songId> <outDir> <t1> [t2 ...]      (also saves <outDir>/title.png)
const fs = require('fs'), path = require('path');
const { openGame } = require('./pw.cjs');
(async () => {
  const [id, outDir, ...ts] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const { browser, page, errors } = await openGame({ viewport: { width: 900, height: 850 } });
  for (const t of ts.map(Number)) {
    await page.evaluate(([id, t]) => {
      setGfx('2'); selectSong(SONGS.findIndex(s => s.id === id)); start(); bgm.pause(); hitPlayer = () => { invuln = 1; };
      while (running && songTime < t) { update(1 / 60); updateFx(1 / 60); }
      for (let i = 0; i < 6; i++) { update(1 / 60); updateFx(1 / 60); drawScene(); }
      paused = true;
    }, [id, t]);
    await page.locator('canvas').first().screenshot({ path: path.join(outDir, `${id}_${t}.png`) });
  }
  await page.evaluate(() => { paused = false; running = false; showTitle(); for (let i = 0; i < 30; i++) { updateFx(1 / 60); drawScene(); } });
  await page.locator('canvas').first().screenshot({ path: path.join(outDir, 'title.png') });
  console.log('saved to', outDir, errors.slice(0, 3));
  await browser.close();
})();
