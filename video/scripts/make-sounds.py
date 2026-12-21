# Makes the music bed and UI sounds for the video. Run: python3 scripts/make-sounds.py /tmp/out, then encode to mp3 with ffmpeg.
import numpy as np, wave, sys
SR = 48000
out = sys.argv[1]

def save(name, x):
    x = np.clip(x, -1, 1)
    s = np.column_stack([x, x]) if x.ndim == 1 else x
    with wave.open(f"{out}/{name}.wav", "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((s * 32767).astype(np.int16).tobytes())

def t(d): return np.arange(int(SR * d)) / SR
rng = np.random.default_rng(7)

def lowpass(x, a):  # one-pole
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y

# tap: soft click
tt = t(0.12)
tap = 0.5 * np.sin(2 * np.pi * 1400 * tt) * np.exp(-tt * 70) + 0.25 * rng.standard_normal(len(tt)) * np.exp(-tt * 260)
save("tap", tap * 0.8)

# chime: two rising notes
def bell(f, d, amp=0.4):
    x = t(d)
    return amp * (np.sin(2*np.pi*f*x) + 0.3*np.sin(2*np.pi*2*f*x)*np.exp(-x*8)) * np.exp(-x*4.5) * np.minimum(1, x*400)
c = np.zeros(int(SR * 1.3))
a = bell(1318.5, 1.0); c[:len(a)] += a
b = bell(1760.0, 1.1); o = int(SR*0.12); c[o:o+len(b)] += b[:len(c)-o]
save("chime", c * 0.8)

# whoosh: noise swept through a moving lowpass
d = 0.7; x = rng.standard_normal(int(SR*d)); env = np.sin(np.pi * np.linspace(0,1,len(x)))**2
y = np.empty_like(x); acc = 0.0
coef = 0.02 + 0.25 * np.sin(np.pi*np.linspace(0,1,len(x)))
for i, v in enumerate(x):
    acc += coef[i]*(v-acc); y[i] = acc
save("whoosh", y * env * 1.6)

# typing: short clicks
typ = np.zeros(int(SR*1.3)); pos = 0.02
for k in range(11):
    cl = t(0.04); s = (rng.standard_normal(len(cl))*np.exp(-cl*180)*0.35 + np.sin(2*np.pi*(2200+rng.integers(-300,300))*cl)*np.exp(-cl*220)*0.2)
    i = int(SR*pos); typ[i:i+len(cl)] += s[:len(typ)-i]; pos += 0.07 + rng.random()*0.05
save("typing", typ)

# music: 100 BPM, C - G - Am - F, soft pad + plucked arpeggio + gentle kick after 8s
bpm = 100; beat = 60/bpm; dur = 48.0
n = int(SR*dur); mus = np.zeros((n, 2))
def note(m): return 440 * 2 ** ((m - 69) / 12)
chords = [[48,55,60,64,67],[43,55,59,62,67],[45,57,60,64,69],[41,53,57,60,65]]
bar = 4*beat
x_all = np.arange(n)/SR
for bi in range(int(dur/bar)+1):
    ch = chords[bi % 4]; st = bi*bar; i0 = int(st*SR); L = int(bar*SR*1.15)
    if i0 >= n: break
    L = min(L, n-i0); x = np.arange(L)/SR
    env = np.minimum(1, x/0.8) * np.minimum(1, (bar*1.15 - x)/0.6)
    pad = sum(np.sin(2*np.pi*note(m)*x + 0.3*np.sin(2*np.pi*0.3*x)) for m in ch[1:]) / 4
    mus[i0:i0+L, 0] += 0.10 * pad * env
    mus[i0:i0+L, 1] += 0.10 * pad * env
    bass = np.sin(2*np.pi*note(ch[0]-12+12)*x) * np.exp(-x*1.2) * 0.12
    mus[i0:i0+L, :] += bass[:, None]
    # arpeggio in eighths, panned
    arp = [ch[2]+12, ch[3]+12, ch[4]+12, ch[3]+12]
    for k in range(8):
        s0 = st + k*beat/2; j0 = int(s0*SR)
        if j0 >= n: break
        pl = t(0.6); f = note(arp[k % 4])
        p = (np.sin(2*np.pi*f*pl) + 0.4*np.sin(2*np.pi*2*f*pl)*np.exp(-pl*12)) * np.exp(-pl*7) * np.minimum(1, pl*300) * 0.09
        if st > 30: p *= 1.25
        m = min(len(p), n-j0); pan = 0.5 + 0.3*np.sin(k)
        mus[j0:j0+m, 0] += p[:m]*(1-pan); mus[j0:j0+m, 1] += p[:m]*pan
    # soft kick on beats 1 and 3 after 8s
    if st >= 8 and st < 44:
        for k in (0, 2):
            j0 = int((st+k*beat)*SR); kk = t(0.35)
            kick = np.sin(2*np.pi*(50 + 70*np.exp(-kk*30))*kk) * np.exp(-kk*9) * 0.22
            m = min(len(kick), n-j0); mus[j0:j0+m, :] += kick[:m, None]
# fade in/out
fade = np.minimum(1, x_all/1.5) * np.minimum(1, (dur - x_all)/3.0)
mus *= fade[:, None]
mus /= np.max(np.abs(mus)) * 1.12
save("music", mus)
print("ok")
