"""Viola caipira sintetizada para o Sítio Pé de Vento.

Corda pinçada (Karplus-Strong) em pares, como os 5 pares de cordas da viola: os dois pares
graves em oitava, os agudos em uníssono com um leve desafino, que dá o brilho de viola.
Afinação cebolão em Mi. Melodias compostas aqui (originais), em terças, como na moda de viola.
Nada gravado de terceiros: não há direito autoral de outra pessoa.

Uso: python3 -I scripts/viola/viola.py PASTA_DE_SAIDA   (gera WAVs; o mp3 sai com ffmpeg)
"""

import sys
import wave

import numpy as np
from scipy.signal import fftconvolve, lfilter

FS = 44100
RNG = np.random.default_rng(1927)

# ---------- a corda ----------


def midi_hz(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


def string(freq: float, dur: float, t60: float, bright: float, pick: float, amp: float) -> np.ndarray:
    """Uma corda pinçada. bright 0..1 (1 = mais metálica), pick = ponto do toque (fração da corda)."""
    s = 0.5 - 0.42 * bright  # peso do filtro de perda: menor = agudos duram mais
    n = int(FS / freq - s)
    n = max(n, 8)
    total = int(dur * FS) + n * 2
    # Excitação: ruído com um passa-baixa leve (unha na corda) e o pente do ponto de toque.
    e = RNG.uniform(-1, 1, n)
    soft = 0.55 - 0.4 * bright
    e = lfilter([1 - soft], [1, -soft], e)
    k = max(1, int(pick * n))
    e = e - np.roll(e, k)
    e -= e.mean()
    e /= np.max(np.abs(e)) + 1e-9
    g = 10 ** (-3 / (t60 * freq))
    y = np.zeros(total)
    y[:n] = e
    blocks = total // n
    for b in range(1, blocks):
        a = b * n
        prev = y[a - n : a]
        prev1 = y[a - n - 1 : a - 1] if a - n - 1 >= 0 else np.concatenate(([0.0], y[: n - 1]))
        y[a : a + n] = g * ((1 - s) * prev + s * prev1)
    # Corrige a afinação: o laço toca em FS/(n+s); reamostra para a frequência certa.
    played = FS / (n + s)
    ratio = freq / played
    out_len = int(len(y) / ratio)
    x = np.arange(out_len) * ratio
    y = np.interp(x, np.arange(len(y)), y)
    y = y[: int(dur * FS)]
    # Ataque: estalinho da unha.
    click = RNG.uniform(-1, 1, int(0.004 * FS)) * np.linspace(1, 0, int(0.004 * FS)) ** 2
    click = lfilter([0.35], [1, -0.65], click)
    y[: len(click)] += click * 0.25 * bright
    # Fim suave (para não estalar ao cortar).
    fade = min(len(y), int(0.05 * FS))
    y[-fade:] *= np.linspace(1, 0, fade)
    return y * amp


# Afinação cebolão em Mi, do 5º par (grave) ao 1º: (nota, tem oitava?)
COURSES = [(47, True), (52, True), (56, False), (59, False), (64, False)]


def course_for(m: int) -> int:
    """Par de cordas mais alto cuja corda solta fica abaixo ou igual à nota (como o violeiro escolhe)."""
    best = 0
    for i, (open_m, _) in enumerate(COURSES):
        if m >= open_m:
            best = i
    return best


def pluck(m: int, dur: float, vel: float = 0.8, t60: float = 2.2, bright: float = 0.7) -> np.ndarray:
    """Um par de cordas da viola tocado junto (nota m)."""
    c = course_for(m)
    octave = COURSES[c][1] and m < 57
    f = midi_hz(m)
    cents = RNG.uniform(1.5, 3.5)
    pick = RNG.uniform(0.09, 0.16)
    a = string(f * 2 ** (-cents / 2400), dur, t60, bright, pick, vel)
    if octave:
        b = string(f * 2 * 2 ** (cents / 2400), dur, t60 * 0.8, bright, pick * 1.6, vel * 0.55)
    else:
        b = string(f * 2 ** (cents / 2400), dur, t60, bright, pick * 1.1, vel * 0.85)
    lag = int(RNG.uniform(0.0008, 0.003) * FS)  # as duas cordas do par não saem juntas
    out = a.copy()
    out[lag:] += b[: len(out) - lag]
    return out


# ---------- o corpo e a sala ----------


def peak_eq(x: np.ndarray, f0: float, gain_db: float, q: float) -> np.ndarray:
    a_ = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / FS
    al = np.sin(w) / (2 * q)
    b = [1 + al * a_, -2 * np.cos(w), 1 - al * a_]
    a = [1 + al / a_, -2 * np.cos(w), 1 - al / a_]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)


def body(x: np.ndarray) -> np.ndarray:
    """Caixa de madeira da viola: ressonâncias graves e um pouco de presença."""
    x = peak_eq(x, 105, 5, 2.5)
    x = peak_eq(x, 215, 4, 2.0)
    x = peak_eq(x, 470, 2.5, 1.6)
    x = peak_eq(x, 2600, 2.0, 1.2)
    x = peak_eq(x, 7500, -4, 0.8)
    return x


def room(x: np.ndarray, wet: float, t60: float = 1.3) -> np.ndarray:
    """Reverberação de uma varanda de madeira (ruído que decai)."""
    n = int(t60 * FS)
    t = np.arange(n) / FS
    ir = RNG.normal(0, 1, n) * np.exp(-6.9 * t / t60)
    ir = lfilter([0.25], [1, -0.75], ir)  # madeira: agudos somem rápido
    ir[: int(0.012 * FS)] = 0  # pré-atraso
    ir /= np.sqrt(np.sum(ir**2)) + 1e-9
    wetsig = np.zeros(len(x) + n)
    conv = fftconvolve(x, ir)[: len(x) + n]
    wetsig[: len(conv)] = conv
    dry = np.concatenate([x, np.zeros(n)])
    return dry * (1 - wet) + wetsig * wet * 1.6


# ---------- partitura ----------

E_MAJOR = [4, 6, 8, 9, 11, 1, 3]  # Mi maior: classes de nota


def third_below(m: int) -> int:
    """Terça abaixo, dentro de Mi maior (a segunda voz da moda de viola)."""
    pc = m % 12
    if pc not in E_MAJOR:
        return m - 3
    i = E_MAJOR.index(pc)
    target = E_MAJOR[(i - 2) % 7]
    d = (pc - target) % 12
    return m - d


class Score:
    def __init__(self, bpm: float):
        self.spb = 60.0 / bpm
        self.events: list[tuple[float, int, float, float, float, float]] = []

    def note(self, beat, m, vel=0.75, ring=2.0, t60=2.0, bright=0.7):
        self.events.append((beat * self.spb, m, vel, ring, t60, bright))

    def duo(self, beat, m, vel=0.75, ring=2.0):
        """Melodia com a segunda voz uma terça abaixo."""
        jit = RNG.uniform(0.0, 0.012)
        self.note(beat, m, vel, ring)
        self.events.append((beat * self.spb + jit, third_below(m), vel * 0.8, ring, 2.0, 0.65))

    def strum(self, beat, notes, vel=0.5, down=True, spread=0.014, ring=2.4):
        order = notes if down else list(reversed(notes))
        for i, m in enumerate(order):
            self.events.append((beat * self.spb + i * spread, m, vel * (0.85 + 0.15 * (i == len(order) - 1)), ring, 2.4, 0.6))

    def render(self, tail: float = 2.5) -> np.ndarray:
        end = max(t + ring for t, _, _, ring, _, _ in self.events) + tail
        out = np.zeros(int(end * FS))
        for t, m, vel, ring, t60, bright in self.events:
            v = vel * RNG.uniform(0.9, 1.05)
            s = pluck(m, ring, v, t60, bright)
            i = int(t * FS)
            out[i : i + len(s)] += s[: len(out) - i]
        return out


CHORDS = {
    "E": [47, 52, 56, 59, 64],
    "A": [52, 57, 61, 64, 69],
    "B7": [47, 54, 57, 59, 63],
    "C#m": [49, 56, 61, 64, 68],
}
BASS = {"E": (52, 47), "A": (57, 52), "B7": (47, 54), "C#m": (49, 56)}


def finish(x: np.ndarray, wet: float, peak_db: float) -> np.ndarray:
    x = body(x)
    x = room(x, wet)
    # Corta o silêncio do fim.
    env = np.abs(x)
    last = np.nonzero(env > env.max() * 10 ** (-60 / 20))[0][-1]
    x = x[: last + int(0.05 * FS)]
    f = min(len(x), int(0.08 * FS))
    x[-f:] *= np.linspace(1, 0, f)
    x *= 10 ** (peak_db / 20) / np.max(np.abs(x))
    return x


# ---------- as peças ----------


def nivel() -> np.ndarray:
    """Subiu de nível: subida rápida em terças e o acorde de Mi batido."""
    s = Score(150)
    for i, m in enumerate([64, 66, 68, 69, 71, 73]):
        s.duo(i * 0.5, m, 0.8, 1.2)
    s.duo(3.0, 76, 0.9, 3.0)
    s.strum(3.0, CHORDS["E"], 0.55, ring=3.0)
    s.note(3.0, 40 + 12, 0.6, 3.0)
    return finish(s.render(0.6), 0.16, -8)


def missao() -> np.ndarray:
    """Missão cumprida: um ponteado curto que responde e repousa."""
    s = Score(120)
    s.duo(0.0, 71, 0.75, 1.0)
    s.duo(0.5, 73, 0.75, 1.0)
    s.duo(1.0, 71, 0.75, 1.0)
    s.duo(1.5, 68, 0.7, 1.0)
    s.strum(2.0, CHORDS["E"], 0.45, ring=2.2)
    s.duo(2.0, 71, 0.75, 2.2)
    return finish(s.render(0.5), 0.16, -10)


def dourada() -> np.ndarray:
    """Achado dourado: arpejo agudo que brilha, cordas soltas ressoando."""
    s = Score(170)
    for i, m in enumerate([64, 68, 71, 76, 80, 83]):
        s.note(i * 0.5, m, 0.6 + 0.05 * i, 2.2, 2.6, 0.85)
    s.note(3.0, 88, 0.55, 2.2, 2.8, 0.9)
    s.note(3.0, 76, 0.5, 2.2, 2.8, 0.9)
    return finish(s.render(0.5), 0.2, -10)


def ponteio(variant: int) -> np.ndarray:
    """Ponteio de viola para tocar de vez em quando no silêncio entre as músicas (como de longe)."""
    s = Score(76)
    progs = [["E", "A", "B7", "E"], ["E", "C#m", "A", "B7", "E"], ["A", "E", "B7", "E"]]
    prog = progs[variant]
    beat = 0.0
    for ch in prog:
        notes = CHORDS[ch]
        b1, b2 = BASS[ch]
        s.note(beat, b1, 0.7, 3.0, 2.6, 0.55)
        pattern = [notes[2], notes[3], notes[4], notes[3]] if variant != 1 else [notes[4], notes[3], notes[2], notes[3]]
        for k, m in enumerate(pattern):
            s.note(beat + 0.5 + k * 0.5, m, 0.55, 2.2, 2.2, 0.65)
        s.note(beat + 2.0, b2, 0.6, 2.5, 2.4, 0.55)
        for k, m in enumerate(pattern[::-1]):
            s.note(beat + 2.5 + k * 0.5, m, 0.5, 2.2, 2.2, 0.65)
        beat += 4
    s.strum(beat, CHORDS[prog[-1]], 0.45, ring=4.0)
    s.duo(beat, 76 if variant != 2 else 71, 0.6, 4.0)
    return finish(s.render(1.0), 0.3, -12)


def toada() -> np.ndarray:
    """Música de fundo: toada de viola original em Mi maior (introdução, A, B, A e final)."""
    bpm = 84
    s = Score(bpm)
    bar = 0

    def accomp(b, ch, busy=True, vel=0.5):
        notes = CHORDS[ch]
        b1, b2 = BASS[ch]
        base = b * 4
        s.note(base, b1, 0.68, 2.6, 2.6, 0.55)
        s.note(base + 2, b2, 0.6, 2.6, 2.6, 0.55)
        if busy:
            for k, m in enumerate([notes[2], notes[3], notes[2], notes[3]]):
                s.note(base + 0.5 + k, m, vel * 0.75, 1.6, 1.8, 0.6)
        else:
            s.strum(base + 1, notes[2:], vel * 0.8, spread=0.018, ring=1.6)
            s.strum(base + 3, notes[2:], vel * 0.7, down=False, spread=0.018, ring=1.6)

    # Introdução: ponteio em arpejo.
    for ch in ["E", "A", "B7", "E"]:
        notes = CHORDS[ch]
        base = bar * 4
        b1, b2 = BASS[ch]
        s.note(base, b1, 0.7, 3.0, 2.6, 0.55)
        for k, m in enumerate([notes[2], notes[3], notes[4], notes[3], notes[2], notes[3], notes[4]]):
            s.note(base + 0.5 + k * 0.5, m, 0.5, 2.0, 2.2, 0.65)
        s.note(base + 2, b2, 0.55, 2.6, 2.6, 0.55)
        bar += 1

    # Tema A (melodia em terças). Cada compasso: acorde e (tempo, nota).
    theme_a = [
        ("E", [(0, 68), (1.5, 69), (2, 71)]),
        ("E", [(0, 71), (1, 73), (2, 71)]),
        ("A", [(0, 69), (1.5, 73), (2, 71), (3, 69)]),
        ("E", [(0, 68)]),
        ("B7", [(0, 66), (1, 68), (2, 69)]),
        ("B7", [(0, 69), (1, 68), (2, 66), (3, 63)]),
        ("B7", [(0, 66), (1.5, 64), (2, 66)]),
        ("E", [(0, 64)]),
    ]
    theme_b = [
        ("A", [(0, 73), (1.5, 76), (2, 73)]),
        ("E", [(0, 71), (1.5, 68), (2, 71)]),
        ("A", [(0, 69), (1, 73), (2, 76)]),
        ("E", [(0, 76), (2, 73), (3, 71)]),
        ("B7", [(0, 69), (1, 71), (2, 73), (3, 69)]),
        ("E", [(0, 68), (1, 71), (2, 76)]),
        ("B7", [(0, 75), (1, 73), (2, 71), (3, 69)]),
        ("E", [(0, 68)]),
    ]
    ending_a = theme_a[:6] + [("B7", [(0, 66), (1.5, 68), (2, 66), (3, 63)]), ("E", [(0, 64)])]

    def play(theme, busy, vel):
        nonlocal bar
        for ch, mel in theme:
            accomp(bar, ch, busy)
            for i, (t, m) in enumerate(mel):
                nxt = mel[i + 1][0] if i + 1 < len(mel) else 4
                s.duo(bar * 4 + t, m, vel, max(1.2, (nxt - t) * s.spb + 0.8))
            bar += 1

    play(theme_a, True, 0.78)
    play(theme_b, False, 0.82)
    play(ending_a, True, 0.74)

    # Final: arpejo que desce e o acorde de Mi batido devagar.
    base = bar * 4
    s.note(base, 52, 0.7, 4.0, 3.0, 0.55)
    for k, m in enumerate([76, 71, 68, 64, 59, 56]):
        s.note(base + 0.5 + k * 0.5, m, 0.55, 3.0, 2.6, 0.65)
    s.strum(base + 4, CHORDS["E"], 0.5, spread=0.03, ring=5.0)
    s.duo(base + 4, 76, 0.6, 5.0)
    return finish(s.render(1.5), 0.22, -3)


def write_wav(path: str, x: np.ndarray) -> None:
    pcm = np.clip(x, -1, 1)
    pcm = (pcm * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(FS)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    out = sys.argv[1]
    write_wav(f"{out}/viola-nivel.wav", nivel())
    write_wav(f"{out}/viola-missao.wav", missao())
    write_wav(f"{out}/viola-dourada.wav", dourada())
    for v in range(3):
        write_wav(f"{out}/viola-ponteio-{v + 1}.wav", ponteio(v))
    write_wav(f"{out}/viola-toada.wav", toada())
