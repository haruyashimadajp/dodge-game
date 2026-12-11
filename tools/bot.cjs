// Lookahead bot: plays a song headless and reports every hit it could not avoid.
//   node tools/bot.cjs <songId> [t0=0] [t1=end] [seed=12345] [difficulty=normal]
// Every 6 frames it simulates ~1 s ahead for 30 move/jump plans (incl. delayed jumps) and picks the safest.
// "noSafe" in a hit = no plan avoided it (likely an unfair spot); "predictedSafe" = the bot misjudged.
// Before shipping a chart, run normal / hard / impossible / easy with different seeds: all should report 0 hits.
const { openGame } = require('./pw.cjs');
(async () => {
  const [ID = 'extremeex', T0s = '0', T1s = '1e9', SEEDs = '12345', DIFF = 'normal'] = process.argv.slice(2);
  const T0 = +T0s, T1 = +T1s;
  const { browser, page: pg, errors } = await openGame();
  await pg.evaluate(([s, d]) => { window.__SEED = s; window.__DIFF = d; }, [+SEEDs, DIFF]);
  await pg.evaluate(([ID]) => {
    window.__rs = +(window.__SEED || 12345); Math.random = () => { __rs = (Math.imul(__rs, 1664525) + 1013904223) >>> 0; return __rs / 4294967296; };
    selectSong(SONGS.findIndex(s => s.id === ID)); setDifficulty(window.__DIFF || 'normal'); start(); bgm.pause();
    const isPlain = v => v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
    const c1 = v => Array.isArray(v) ? v.map(x => isPlain(x) ? { ...x } : Array.isArray(x) ? x.slice() : x) : isPlain(v) ? { ...v } : v;
    const cloneB = q => { const c = { ...q }; for (const k in c) if (k !== 'move' && typeof c[k] === 'object') c[k] = c1(c[k]); return c; };
    window.__snap = () => ({ rs: __rs, elapsed, songTime, freezeUntil, invuln, chartIndex, player: { ...player }, bullets: bullets.map(cloneB),
      stage: { ...stage, holes: c1(stage.holes), drops: c1(stage.drops), pings: c1(stage.pings), hint: stage.hint && { ...stage.hint } },
      tweens: stageTweens.map(o => ({ ...o })), echo: { ...echo, hist: echo.hist.map(h => ({ ...h })) },
      mal: { tiles: c1(malware.tiles), loop: malware.loop && { ...malware.loop } }, plats: platforms.map(p => ({ ...p })) });
    window.__restore = s => { __rs = s.rs; elapsed = s.elapsed; songTime = s.songTime; freezeUntil = s.freezeUntil; invuln = s.invuln; chartIndex = s.chartIndex;
      Object.assign(player, s.player); bullets = s.bullets.map(cloneB);
      for (const k of Object.keys(stage)) if (!(k in s.stage)) delete stage[k];
      Object.assign(stage, s.stage, { holes: c1(s.stage.holes), drops: c1(s.stage.drops), pings: c1(s.stage.pings) });
      stageTweens = s.tweens.map(o => ({ ...o })); Object.assign(echo, s.echo, { hist: s.echo.hist.map(h => ({ ...h })) });
      malware.tiles = c1(s.mal.tiles); malware.loop = s.mal.loop && { ...s.mal.loop };
      s.plats.forEach((p, i) => Object.assign(platforms[i], p)); };
    window.__real = []; window.__simHit = -1; window.__sim = false; window.__pred = 1e9;
    hitPlayer = () => {
      if (__sim) { if (__simHit < 0) __simHit = songTime; invuln = 0; return; }
      const who = bullets.filter(q => q.delay <= 0 && !q.safe && (q.hits ? q.hits(q) : circleHitsPlayer(q.x, q.y, q.r)))
        .map(q => (q.kind || 'b') + ':' + (q.style || '') + '@' + Math.round(q.x) + ',' + Math.round(q.y) + ' age' + (q.age || 0).toFixed(2));
      __real.push(songTime.toFixed(2) + (__pred < 1e9 ? ' noSafe' : ' predictedSafe') + ' P@' + Math.round(player.x) + ',' + Math.round(player.y) + ' [' + who.join(' | ') + ']');
      invuln = 1.6;
    };
    sfxHit = () => {}; if (typeof fxJump === 'function') fxJump = () => {};
    const setKeys = (dx, jump) => { keys.ArrowLeft = dx < 0; keys.ArrowRight = dx > 0; if (jump) player.bufferT = 0.12; };
    const PLANS = [];
    for (const [a, j] of [[0, -1], [-1, -1], [1, -1], [0, 0], [-1, 0], [1, 0], [0, 12], [0, 24], [-1, 12], [1, 12]]) for (const bb of [0, -1, 1]) PLANS.push({ a, j, b: bb });
    let cur = PLANS[0], hold = 0;
    window.__step = n => {
      for (let f = 0; f < n && running; f++) {
        if (hold <= 0 && songTime >= 0) {
          const s = __snap(), inv = invuln;
          let best = null, bestT = -1;
          for (const p of [cur, ...PLANS.filter(p => p !== cur)]) {
            __restore(s); invuln = 0; __sim = true; __simHit = -1;
            let clear = 1e9;
            for (let i = 0; i < 60 && running; i++) {
              setKeys(i < 15 ? p.a : p.b, p.j === i); update(1 / 60);
              if (__simHit >= 0) break;
              const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
              for (const q of bullets) { if (q.delay > 0 || q.safe || q.kind) continue; const d = Math.hypot(q.x - cx, q.y - cy) - q.r; if (d < clear) clear = d; }
              const wall = Math.min(cx - stage.wl, stage.wr - cx); if (wall < clear * 2) clear = Math.min(clear, wall / 2);
            }
            __sim = false;
            const t = __simHit < 0 ? 1e6 + Math.min(clear, 300) : __simHit;
            if (t > bestT) { bestT = t; best = p; }
          }
          __restore(s); invuln = inv; cur = best; hold = 6; __pred = bestT >= 1e6 ? 1e9 : bestT;
        }
        const i = 6 - hold; setKeys(i < 15 ? cur.a : cur.b, cur.j === 0 && i === 0 && hold === 6);
        update(1 / 60); hold--;
      }
      return running;
    };
  }, [ID]);
  await pg.evaluate(T0 => { const h = hitPlayer; hitPlayer = () => { invuln = 1.6; }; while (songTime < T0 && running) update(1 / 60); hitPlayer = h; }, T0);
  const t0 = Date.now();
  for (;;) { const r = await pg.evaluate(T1 => ({ ok: __step(120) && songTime < T1 }), T1); if (!r.ok) break; }
  console.log(await pg.evaluate(() => JSON.stringify({ t: songTime.toFixed(1), hits: __real.length, at: __real })), 'secs', ((Date.now() - t0) / 1000).toFixed(0), errors.slice(0, 5));
  await browser.close();
})();
