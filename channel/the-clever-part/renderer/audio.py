import numpy as np, wave
SR=48000; D=55.0; N=int(SR*D); out=np.zeros(N)
rng=np.random.default_rng(7)
def add(sig,t,g=1.0):
    i=int(t*SR); j=min(N,i+len(sig)); out[i:j]+=sig[:j-i]*g
def click(strong=1.0):
    n=int(0.06*SR); tt=np.arange(n)/SR
    noise=rng.standard_normal(n); noise=np.diff(np.concatenate([[0],noise]))  # crude high-pass
    body=np.sin(2*np.pi*2900*tt)*np.exp(-tt*160)+0.6*np.sin(2*np.pi*1700*tt)*np.exp(-tt*120)
    return (0.35*noise*np.exp(-tt*300)+0.5*body)*strong
def thump():
    n=int(0.25*SR); tt=np.arange(n)/SR
    return np.sin(2*np.pi*(90-40*tt)*tt)*np.exp(-tt*18)*0.9
def whoosh(dur=0.9):
    n=int(dur*SR); tt=np.arange(n)/SR; x=rng.standard_normal(n)
    k=np.ones(40)/40; x=np.convolve(x,k,'same')*6  # lowpassed noise
    env=np.sin(np.pi*tt/dur)**2
    return x*env*0.25
# music bed: Am F C G pad + soft ticks, 96 bpm
chords=[[57,60,64],[53,57,60],[48,55,64],[55,59,62]]
f=lambda m:440*2**((m-69)/12)
t=np.arange(N)/SR; pad=np.zeros(N)
for ci in range(int(D/4)+1):
    a,b=ci*4.0,ci*4.0+4.2; i,j=int(a*SR),min(N,int(b*SR))
    if i>=N: break
    tt=t[i:j]-a; env=np.minimum(1,tt/0.8)*np.minimum(1,(b-a-tt)/0.8)
    for m in chords[ci%4]:
        pad[i:j]+=env*(np.sin(2*np.pi*f(m)*tt)+0.3*np.sin(2*np.pi*f(m)*2*tt+0.3))*0.05
    # bass
    pad[i:j]+=env*np.sin(2*np.pi*f(chords[ci%4][0]-12)*tt)*0.06
beat=60/96
for k in range(int(D/beat*2)):
    n=int(0.03*SR); tt=np.arange(n)/SR
    tick=rng.standard_normal(n)*np.exp(-tt*250)*(0.05 if k%2 else 0.08)
    add(np.diff(np.concatenate([[0],tick])),k*beat/2)
lfo=0.85+0.15*np.sin(2*np.pi*t/8)
music=pad*lfo
# duck music under start and fade out end
fade=np.minimum(1,t/1.5)*np.minimum(1,(D-t)/2.0)
out+=music*fade
for c in [2.4,4.4,8.4,11.4,50.0]:
    add(click(1.0),c+0.17); add(click(0.7),c+0.45)
seg=24.2/13; T0=22.2
for k,kind in [(2,'c'),(3,'c'),(5,'lock'),(7,'c'),(8,'c'),(11,'c'),(12,'thump')]:
    tk=T0+k*seg
    if kind=='c': add(click(0.6),tk)
    elif kind=='lock': add(click(1.2),tk); add(thump(),tk,0.5)
    else: add(thump(),tk,0.9); add(click(0.8),tk)
for w in [5.9,14.9,20.5,46.7]: add(whoosh(),w)
out=out/np.max(np.abs(out))*0.85
with wave.open('audio.wav','wb') as wf:
    wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes((out*32767).astype('<i2').tobytes())
print('ok')
