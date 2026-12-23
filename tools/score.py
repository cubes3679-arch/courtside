"""Render the two original looping courtside scores to the site's music folder."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

RATE = 32000
TAU = 2 * np.pi
DEST = Path(__file__).resolve().parents[1] / "dist" / "music"

def compose(match):
    rng = np.random.default_rng(23 if match else 11)
    beat = 60 / (116 if match else 92)
    size = round(16 * 4 * beat * RATE)
    mix = np.zeros((size, 2))
    def add(start, sound, level, pan=0):
        offset = round(start * beat * RATE) % size
        stereo = sound[:, None] * level * np.sqrt([(1-pan)/2, (1+pan)/2])
        tail = min(len(sound), size-offset)
        mix[offset:offset+tail] += stereo[:tail]
        mix[:len(sound)-tail] += stereo[tail:]
    def note(start, midi, length, voice, amp, pan=0):
        t = np.arange(max(1, round(length * beat * RATE))) / RATE
        phase = TAU * 440 * 2 ** ((midi-69)/12) * t
        env = (1-np.exp(-t/.009)) * np.minimum(1, (t[-1]-t)/.055)
        if voice == 'bass':
            wave = np.sin(phase) + .25*np.sin(2*phase) + .10*np.sin(3*phase)
            env *= np.exp(-t*2.2)
        elif voice == 'keys':
            wave = np.sin(phase + 1.1*np.exp(-t*7)*np.sin(2*phase))
            env *= np.exp(-t*2.8)
        else:
            wave = np.sin(phase)+.23*np.sin(2*phase)+.13*np.sin(3*phase)
            env *= np.exp(-t*4)
        add(start, wave*env, amp, pan)
    def drum(start, kind, level):
        t = np.arange(round(RATE * (.23 if kind=='kick' else .14))) / RATE
        noise = rng.standard_normal(len(t))
        if kind=='kick':
            sound = np.sin(TAU*(49*t+1.8*(1-np.exp(-32*t))))*np.exp(-18*t)
        else:
            high = 6500 if kind=='hat' else 1700
            sound = sosfilt(butter(2,high,fs=RATE,btype='highpass',output='sos'), noise)
            sound *= np.exp(-t*(82 if kind=='hat' else 36)) * (1-np.exp(-t/.001))
            if kind=='snare': sound += .34*np.sin(TAU*183*t)*np.exp(-34*t)
        add(start, sound, level, .18 if kind=='hat' else 0)
    harmony = ([(38,[57,60,64,65]),(34,[53,57,60,62]),(41,[57,60,64,67]),(36,[55,58,62,64])]
               if match else [(41,[57,60,64,67]),(38,[53,57,60,64]),(43,[55,58,62,65]),(36,[55,58,62,69])])
    for bar in range(16):
        base=4*bar
        bass,chord=harmony[bar%4]
        for k in range(8):
            drum(base+k/2+(0.035 if k%2 and not match else 0),'hat',.038 if k%2 else .06)
        for b in ([0,1.5,2.75] if match else [0,2.5]): drum(base+b,'kick',.62)
        for b in (1,3): drum(base+b,'snare',.18 if match else .11)
        for b,step in ((0,0),(1.5,7),(2.5,0),(3.5,12)):
            note(base+b,bass+step,.45 if b else 1.2,'bass',.34)
        for b in ([.5,1.75,3] if match else [0,1.75,3.25]):
            for idx,p in enumerate(chord):
                note(base+b+.015*idx,p,.67 if match else 1.25,'keys',.106, -.36+.24*idx)
        rhythm = ([.75,1.5,2,3.25] if match else [.5,1.5,2.75]) if bar%4!=3 else [0,1.75]
        for idx,b in enumerate(rhythm):
            pitch=chord[(idx+bar//4+bar%3)%4]+12
            note(base+b,pitch,.52 if match else .8,'lead',.115,.17)
            note(base+b+.375,pitch,.48,'lead',.025,-.35)
    audio=np.tanh(mix*1.5)
    pcm=(audio*.86/max(.86,np.max(np.abs(audio)))*32767).astype('<i2')
    dest=DEST/('game.mp3' if match else 'practice.mp3')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','2','-i','-','-b:a','112k',str(dest)],input=pcm.tobytes(),check=True)

if __name__=='__main__':
    DEST.mkdir(parents=True,exist_ok=True)
    for match in (False,True): compose(match)
