"""Prepara os efeitos: corta o silêncio, iguala o volume, tira agudo áspero, limita o pico."""
import subprocess, sys, numpy as np
RAW, OUT = sys.argv[1], sys.argv[2]
PICK = {
 'clique':[1,2,3],'abrir':[1,2],'arar':[1,2,3],'plantar':[1],'regar':[1,2,3],'colher':[2,3],
 'moeda':[1],'comprar':[1,3],'colocar':[1],'remover':[1,3],'erro':[2,3],'trator':[1,2,3],
 'foice':[1,2,3],'galinha':[1,2],'vaca':[1,2],'porco':[1,2],'ovelha':[1,2],'cavalo':[1,2],
 'cachorro':[1,2],'gato':[1,2],'abelhas':[1,2],'pato':[1,2],'corvo':[1,2],
 'nivel':[1,3],'missao':[1,2],'dourada':[1],
}
BRIGHT = {'moeda':8000,'comprar':8000,'dourada':8000}  # corta mais agudo nos metálicos
TARGET = -20.0  # máximo de 300 ms (dB RMS)
PEAK = -3.0
def load(p):
    r = subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout
    return np.frombuffer(r, np.float32).copy()
def st_max(x):
    w = int(0.3*44100)
    if len(x) <= w: return 20*np.log10(np.sqrt(np.mean(x**2))+1e-12)
    c = np.cumsum(np.concatenate([[0],x**2]))
    return 10*np.log10(((c[w:]-c[:-w])/w).max()+1e-24)
for name, takes in PICK.items():
    for i,t in enumerate(takes):
        x = load(f'{RAW}/{name}-{t}.mp3')
        w = 441
        env = np.array([np.sqrt(np.mean(x[j:j+w]**2)) for j in range(0,len(x)-w,w)]) + 1e-12
        db = 20*np.log10(env); mx = db.max()
        on = np.nonzero(db > mx-35)[0]
        a = max(0, on[0]*w - int(0.01*44100)); b = min(len(x), (on[-1]+1)*w + int(0.08*44100))
        x = x[a:b]
        lp = BRIGHT.get(name, 12000)
        filt = f'highpass=f=90,equalizer=f=4500:t=q:w=1.2:g=-2,treble=g=-3:f=7000,lowpass=f={lp}'
        tmp = f'/tmp/el-work-{name}.wav'
        import wave
        with wave.open(tmp,'wb') as wv:
            wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(44100)
            wv.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes())
        y = load_f = None
        r = subprocess.run(['ffmpeg','-v','error','-i',tmp,'-af',filt,'-f','f32le','-'],capture_output=True).stdout
        y = np.frombuffer(r,np.float32).copy()
        g = TARGET - st_max(y)
        y *= 10**(g/20)
        pk = np.abs(y).max()
        lim = 10**(PEAK/20)
        if pk > lim:  # limitador suave
            y = np.tanh(y/lim*0.9)/np.tanh(0.9)*lim*0.98 if pk/lim < 3 else y*(lim/pk)
        f = min(len(y), int(0.03*44100)); y[-f:] *= np.linspace(1,0,f)
        with wave.open(tmp,'wb') as wv:
            wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(44100)
            wv.writeframes((np.clip(y,-1,1)*32767).astype(np.int16).tobytes())
        out = f'{OUT}/{name}-{i+1}.mp3'
        subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-ac','1','-c:a','libmp3lame','-b:a','64k',out],check=True)
        print(f'{name}-{i+1} (take {t}) dur {len(y)/44100:.2f}s gain {g:+.1f} dB st {st_max(y):.1f} peak {20*np.log10(np.abs(y).max()):.1f}')
