import numpy as np, json, wave, soundfile as sf
def ma(x,w):
    c=np.cumsum(np.concatenate([[0],x])); y=(c[w:]-c[:-w])/w; p=(len(x)-len(y)); return np.concatenate([np.full(p//2,y[0]),y,np.full(p-p//2,y[-1])])
SR=48000; D=357.9; N=int(SR*D); rng=np.random.default_rng(7)
v,vsr=sf.read('voice.wav'); v=np.interp(np.arange(int(len(v)*SR/vsr))/SR, np.arange(len(v))/vsr, v)
v=v/np.max(np.abs(v))*0.9; voice=np.zeros(N); voice[:min(N,len(v))]=v[:N]
fx=np.zeros(N)
def add(buf,sig,t,g=1.0):
    i=int(t*SR); j=min(N,i+len(sig))
    if i<N: buf[i:j]+=sig[:j-i]*g
def click(s=1.0):
    n=int(0.06*SR); tt=np.arange(n)/SR; z=np.diff(np.concatenate([[0],rng.standard_normal(n)]))
    return (0.35*z*np.exp(-tt*300)+0.5*(np.sin(2*np.pi*2900*tt)*np.exp(-tt*160)+0.6*np.sin(2*np.pi*1700*tt)*np.exp(-tt*120)))*s
def thump():
    n=int(0.25*SR); tt=np.arange(n)/SR; return np.sin(2*np.pi*(90-40*tt)*tt)*np.exp(-tt*18)*0.9
def whoosh(d=0.9):
    n=int(d*SR); tt=np.arange(n)/SR; x=ma(rng.standard_normal(n),40)*6
    return x*np.sin(np.pi*tt/d)**2*0.25
for t,k,g in json.load(open('sfx.json')):
    add(fx,{'click':click,'thump':thump,'whoosh':whoosh}[k](),t,g*0.55)
# music: slow pad + bass + soft pluck arpeggio, 92 bpm
f=lambda m:440*2**((m-69)/12); t=np.arange(N)/SR; mus=np.zeros(N)
prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62],[57,60,64],[53,57,60],[50,53,57],[52,56,59]]
bar=60/92*4
for ci in range(int(D/bar)+1):
    a=ci*bar; b=a+bar+0.3; i,j=int(a*SR),min(N,int(b*SR))
    if i>=N: break
    tt=t[i:j]-a; env=np.minimum(1,tt/0.9)*np.minimum(1,(b-a-tt)/0.9); ch=prog[ci%8]
    for m in ch: mus[i:j]+=env*(np.sin(2*np.pi*f(m)*tt)+0.25*np.sin(2*np.pi*f(m+12)*tt+0.4))*0.045
    mus[i:j]+=env*np.sin(2*np.pi*f(ch[0]-12)*tt)*0.07
    for s in range(8):
        ts=a+s*bar/8; n=int(0.5*SR); k=int(ts*SR)
        if k+n>N: break
        tp=np.arange(n)/SR; m=ch[s%3]+12+(12 if s in (3,7) else 0)
        mus[k:k+n]+=np.sin(2*np.pi*f(m)*tp)*np.exp(-tp*7)*0.03
# duck under voice (envelope follower)
env=np.abs(voice); w=int(0.25*SR); env=ma(ma(env,w),w)
duck=np.where(env>0.01,0.42,1.0); duck=ma(duck,int(0.4*SR))
fade=np.minimum(1,t/2)*np.minimum(1,(D-t)/2.5)
out=voice+fx+mus*duck*fade*0.85
out=out/np.max(np.abs(out))*0.95
with wave.open('mix.wav','wb') as wf:
    wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes((out*32767).astype('<i2').tobytes())
print('ok', len(json.load(open('sfx.json'))), 'sfx')
