#!/usr/bin/env python3
"""Render an original 32-bar lobby composition. Requires numpy, scipy and ffmpeg.
This composition and its synthesized instruments are independent of the former live loop.
"""
from pathlib import Path
import subprocess
import tempfile
import wave
import numpy as np
from scipy.signal import butter, sosfilt

RATE=44100
BPM=126
BEAT=60/BPM
BARS=32
FRAMES=round(BARS*4*BEAT*RATE)
RNG=np.random.default_rng(731205)
mix=np.zeros((FRAMES,2),dtype=np.float64)
echo=np.zeros_like(mix)

def hz(note): return 440*2**((note-69)/12)
def lowpass(signal,cutoff): return sosfilt(butter(2,cutoff,fs=RATE,output='sos'),signal)
def envelope(t,attack,decay): return np.minimum(t/attack,1)*np.exp(-t/decay)
def put(signal,beat,volume,pan=0,send=0):
    signal=np.asarray(signal)*volume
    release=min(len(signal),round(.012*RATE))
    signal[-release:]*=np.linspace(1,0,release)
    stereo=signal[:,None]*np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)])
    start=round(beat*BEAT*RATE)%FRAMES
    n=min(len(signal),FRAMES-start)
    mix[start:start+n]+=stereo[:n]
    if send: echo[start:start+n]+=stereo[:n]*send
    if n<len(signal):
        mix[:len(signal)-n]+=stereo[n:]
        if send: echo[:len(signal)-n]+=stereo[n:]*send

def bass(note,duration=.32):
    t=np.arange(round(duration*RATE))/RATE
    f=hz(note)
    sound=.7*np.sin(2*np.pi*f*t)+.18*np.sin(4*np.pi*f*t)+.10*np.sin(6*np.pi*f*t)
    return lowpass(sound,1800)*envelope(t,.004,.16)*(1-np.minimum(t/duration,1))
def keys(note,duration=.6):
    t=np.arange(round(duration*RATE))/RATE
    f=hz(note)
    tine=np.sin(2*np.pi*f*t+2.1*np.exp(-t*13)*np.sin(2*np.pi*f*3*t))
    return (.78*tine+.18*np.sin(2*np.pi*f*2*t))*envelope(t,.006,.24)
def lead(note,duration=.38):
    t=np.arange(round(duration*RATE))/RATE
    f=hz(note)
    phase=2*np.pi*f*t+.035*np.sin(2*np.pi*5*t)
    sound=np.sin(phase+1.2*np.exp(-t*7)*np.sin(phase*2))+.16*np.sin(phase*2)
    return lowpass(sound,4800)*envelope(t,.012,duration*.47)
def stab(note,duration=.24):
    t=np.arange(round(duration*RATE))/RATE
    f=hz(note)
    sound=sum(np.sin(2*np.pi*f*k*t)/k for k in range(1,7))
    return lowpass(sound,3500)*envelope(t,.009,.07)
def kick():
    t=np.arange(round(.23*RATE))/RATE
    phase=2*np.pi*(45*t+70*.024*(1-np.exp(-t/.024)))
    return np.sin(phase)*np.exp(-t*24)+.045*RNG.normal(size=len(t))*np.exp(-t*200)
def clap():
    t=np.arange(round(.16*RATE))/RATE
    sound=sosfilt(butter(2,[1000,6500],btype='bandpass',fs=RATE,output='sos'),RNG.normal(size=len(t)))
    env=np.exp(-t*36)+.55*np.exp(-np.maximum(t-.014,0)*60)*(t>=.014)+.4*np.exp(-np.maximum(t-.027,0)*60)*(t>=.027)
    return sound*env+.12*np.sin(2*np.pi*180*t)*np.exp(-t*55)
def hat(opened=False):
    duration=.17 if opened else .045
    t=np.arange(round(duration*RATE))/RATE
    return sosfilt(butter(2,7200,btype='highpass',fs=RATE,output='sos'),RNG.normal(size=len(t)))*np.exp(-t*(23 if opened else 95))

# Emaj9 / C#m9 / F#m9 / B13 / G#m7 / Amaj9 / F#9 / Bsus9.
# Each eight-bar phrase has a distinct lead and rhythm arrangement.
harmony=[(40,[56,59,63,66]),(37,[52,56,59,63]),(42,[57,61,64,68]),(35,[57,61,63,68]),(44,[54,59,63,66]),(45,[56,61,64,71]),(42,[58,61,64,68]),(35,[57,59,64,66])]
melodies=[
 [(0,76,.5),(.75,80,.5),(1.5,78,.4),(2.25,83,.6),(3.25,80,.5)],
 [(0,75,.5),(.75,76,.4),(1.5,80,.5),(2.5,78,.6),(3.25,75,.4)],
 [(.25,73,.5),(1,76,.5),(1.75,80,.5),(2.5,78,.6),(3.5,76,.3)],
 [(0,75,.6),(1,78,.4),(1.75,80,.4),(2.5,78,.5),(3.25,75,.5)],
 [(0,75,.5),(.75,78,.4),(1.5,83,.7),(2.75,80,.4),(3.5,78,.3)],
 [(.25,76,.5),(1,73,.5),(1.75,71,.5),(2.5,76,.6),(3.5,80,.3)],
 [(0,78,.5),(.75,82,.5),(1.5,80,.5),(2.25,78,.5),(3,76,.5)],
 [(0,78,.5),(.75,76,.5),(1.5,75,.5),(2.25,73,.4),(3,71,.5)]
]
for bar in range(BARS):
    root,chord=harmony[bar%8]
    start=bar*4
    section=bar//8
    # A broken-beat pickup in the intro; a confident backbeat in the main phrases.
    kicks=[0,1.75,2.5] if bar%2==0 else [0,1.5,2.75,3.5]
    if section==2 and bar%8<2: kicks=[0,2.5]
    for beat in kicks: put(kick(),start+beat,.34)
    for beat in [1,3]: put(clap(),start+beat,.18)
    for i in range(8):
        beat=i*.5+(0.025 if i%2 else 0)
        put(hat(opened=i in [3,7] and section!=0),start+beat,.038 if i%2 else .024,(-.35 if i%2 else .35))
    if bar%8==7:
        for beat in [3.25,3.75]: put(clap(),start+beat,.065,.2)
    for beat,interval in [(0,0),(.75,12),(1.5,0),(2.25,7),(2.75,12),(3.5,0)]:
        put(bass(root+interval),start+beat,.24)
    for j,note in enumerate(chord):
        for beat in [.25,1.75,2.5]: put(keys(note),start+beat,.032,(j-1.5)*.27,.14)
        if section in [1,3]:
            for beat in [.75,2.75]: put(stab(note+12),start+beat,.022,(j-1.5)*.22,.2)
    # The introduction establishes the groove before the new lead enters.
    if section==0 and bar<4:
        for i,note in enumerate(chord): put(keys(note+12),start+i*.75,.048,.2,.2)
    else:
        for beat,note,length in melodies[bar%8]:
            # B section answers the main hook with a lower, displaced phrase.
            if section==2:
                beat=(beat+.25)%4
                note-=12 if bar%2==0 else 0
            put(lead(note,length*BEAT+.13),start+beat,.105 if section in [1,3] else .080,-.08,.34)
    if section==3 and bar%2==1:
        for beat,note in [(2.25,chord[1]+12),(3.25,chord[2]+12)]: put(keys(note),start+beat,.045,.55,.27)

# Circular delay preserves the tail across the exact 32-bar loop boundary.
for repeat in range(1,5):
    delay=round(BEAT*.75*repeat*RATE)
    delayed=np.roll(echo,delay,axis=0)*(.38**repeat)
    mix+=delayed[:,::-1] if repeat%2 else delayed
for delay,level in [(.043,.07),(.087,.05),(.137,.035)]:
    mix+=np.roll(mix.copy(),round(delay*RATE),axis=0)[:,::-1]*level
mix=np.tanh(mix*1.3)
mix*=.84/max(np.max(np.abs(mix)),1e-9)
pcm=(np.clip(mix,-1,1)*32767).astype('<i2')
output=Path('assets/audio/wado-lobby-reset.mp3')
output.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as temporary:
    wav=Path(temporary)/'lobby.wav'
    with wave.open(str(wav),'wb') as writer:
        writer.setnchannels(2);writer.setsampwidth(2);writer.setframerate(RATE);writer.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(wav),'-codec:a','libmp3lame','-b:a','160k','-metadata','title=Wado Lobby - New Composition','-metadata','comment=Original composition and synthesized instruments; 126 BPM; 32 bars',str(output)],check=True)
output.chmod(0o644)
print(f'{output}: {FRAMES/RATE:.3f}s, {output.stat().st_size} bytes, peak {np.max(np.abs(mix)):.3f}, RMS {np.sqrt(np.mean(mix**2)):.3f}')
