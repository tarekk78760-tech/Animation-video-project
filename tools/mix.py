"""Mix voice + ducked music + SFX: python3 tools/mix.py <name> -> build/<name>_mix.wav"""
import json, wave, subprocess, sys, numpy as np
NAME=sys.argv[1]
SR=44100
def load(p):
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).reshape(-1,2).astype(np.float64)
voice=load('assets/voiceover.mp3'); n=len(voice)+int(1.5*SR)
music=load('build/audio/music.wav')
out=np.zeros((n,2))
out[:len(voice)]+=voice*1.0
# voice envelope for ducking
mono=np.abs(voice).mean(1); win=int(.05*SR)
env=np.sqrt(np.convolve(mono**2,np.ones(win)/win,'same'))
act=(env>0.01).astype(float)
# smooth: fast attack (80ms), slow release (600ms)
g=np.zeros_like(act);s=0
a_att=np.exp(-1/(0.08*SR)); a_rel=np.exp(-1/(0.6*SR))
for i in range(0,len(act),64):
    v=act[i]; a=a_att if v>s else a_rel
    s=v+(s-v)*a**64; g[i:i+64]=s
duck=10**((-23*g + -15*(1-g))/20)   # -23 dB under speech, -15 dB in gaps
m=music[:n]; m=np.pad(m,((0,n-len(m)),(0,0)))
dk=np.pad(duck,(0,n-len(duck)),constant_values=duck[-1])
out+=m*dk[:,None]
for t,name,gain in json.load(open(f'build/{NAME}_sfx.json')):
    x=load(f'build/audio/sfx_{name}.wav')*10**(-15/20)*gain
    i=int(t*SR); j=min(n,i+len(x)); out[i:j]+=x[:j-i]
pk=np.abs(out).max(); out=out/pk*0.95 if pk>0.95 else out
with wave.open(f'build/{NAME}_mix.wav','wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype(np.int16).tobytes())
print('mix ok', n/SR, 'peak', pk)
