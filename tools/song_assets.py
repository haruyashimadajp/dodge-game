"""Turn a rendered song into the game's files: <File>.mp3, songs/<id>-env.js and songs/<id>-score.js.

    python3 tools/song_assets.py --wav /path/song.wav --score /path/score.json --id chain --const CHAIN \
        --title "CHAIN REACTION" --mp3 ChainReaction.mp3

needs: pip install numpy scipy lameenc librosa   (there is no ffmpeg; lameenc encodes the mp3)
- the mp3 is 192 kbps
- the env file (ENV_<CONST>) is the song's loudness in 8 frequency bands, 20 frames a second, for the visuals (songEnv(band, t))
- the score file (SCORE_<CONST>) is score.json as one line, with a short header; edit the header lines by hand afterwards
  to say what each key means (see the other songs/*-score.js files)
"""
import argparse, json, os
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def write_env(wav, path, const, title):
    import librosa
    y, sr = librosa.load(wav, sr=22050)
    fps = 20; hop = sr // fps
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop)) ** 2
    f = librosa.fft_frequencies(sr=sr, n_fft=2048)
    edges = [20, 80, 160, 320, 640, 1280, 2560, 5120, 11000]
    A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    bands = []
    for i in range(8):
        e = np.sqrt(S[(f >= edges[i]) & (f < edges[i + 1])].mean(0))
        e = np.log1p(e * 50); e = e / max(np.percentile(e, 99.5), 1e-9); e = np.clip(e, 0, 1)
        lo = np.percentile(e, 5); e = np.nan_to_num(np.clip((e - lo) / max(1 - lo, 1e-9), 0, 1))   # (a silent band stays 0)
        bands.append(''.join(A[int(round(v * 63))] for v in e))
    js = f"// 「{title}」の周波数ごとの音量（見た目の演出用に自動生成）。1秒に20コマ、8つの帯域（低音→高音）。\n"
    js += "// 各文字 = 0〜63 の強さ。手で編集する必要はありません。\n"
    js += f"const ENV_{const} = {{\n  fps: {fps},\n  frames: {len(bands[0])},\n  bands: [\n" + ''.join(f"    '{b}',\n" for b in bands) + "  ],\n};\n"
    open(path, 'w').write(js)

def write_mp3(wav, path):
    import lameenc
    from scipy.io import wavfile
    sr, x = wavfile.read(wav)
    enc = lameenc.Encoder(); enc.set_bit_rate(192); enc.set_in_sample_rate(sr); enc.set_channels(x.shape[1] if x.ndim > 1 else 1); enc.set_quality(2)
    open(path, 'wb').write(enc.encode(x.tobytes()) + enc.flush())

def write_score(score, path, const, title, compose):
    s = json.load(open(score))
    hdr = f"// 「{title}」の譜面のもと（songs/{compose} が書き出した score.json）。拍の番号で書いてある。\n"
    open(path, 'w').write(hdr + f'const SCORE_{const} = ' + json.dumps(s, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--wav', required=True); ap.add_argument('--score'); ap.add_argument('--id', required=True)
    ap.add_argument('--const', required=True); ap.add_argument('--title', required=True); ap.add_argument('--mp3', required=True)
    a = ap.parse_args()
    write_mp3(a.wav, os.path.join(ROOT, a.mp3))
    write_env(a.wav, os.path.join(ROOT, 'songs', f'{a.id}-env.js'), a.const, a.title)
    if a.score: write_score(a.score, os.path.join(ROOT, 'songs', f'{a.id}-score.js'), a.const, a.title, f'{a.id}-compose.py')
    print('wrote', a.mp3, f'songs/{a.id}-env.js', f'songs/{a.id}-score.js' if a.score else '')
