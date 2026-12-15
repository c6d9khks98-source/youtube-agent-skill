import re, json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
md = open(sys.argv[1]).read()
secs = re.split(r'\n### ', md)[1:]
SAY = {'1954':'nineteen fifty-four','750 million':'seven hundred and fifty million'}
k = Kokoro("kokoro/kokoro-v1.0.onnx", "kokoro/voices-v1.0.bin")
SR = 24000; audio = []; t = 0.6; audio.append(np.zeros(int(0.6*SR))); out = []
for si, s in enumerate(secs):
    title = s.split('\n')[0]; body = [l for l in s.split('\n')[1:] if l.strip() and not l.startswith('*') and not l.startswith('---')]
    text = ' '.join(body).strip()
    sents = re.findall(r'[^.!?]+[.!?]+', text)
    for j, sent in enumerate(sents):
        sent = sent.strip(); say = sent
        for a, b in SAY.items(): say = say.replace(a, b)
        x, sr = k.create(say, voice='bm_george', speed=0.95, lang='en-gb')
        nz = np.where(np.abs(x) > 0.01)[0]; x = x[max(0, nz[0]-240): nz[-1]+480]
        out.append({'sec': si, 'title': title, 'text': sent, 'start': round(t, 3), 'end': round(t + len(x)/SR, 3)})
        audio.append(x); t += len(x)/SR
        gap = 1.1 if j == len(sents)-1 else 0.32
        audio.append(np.zeros(int(gap*SR))); t += gap
    print(si, title, round(t, 1), flush=True)
sf.write('full/voice.wav', np.concatenate(audio), SR)
json.dump(out, open('full/timing.json', 'w'), indent=0)
