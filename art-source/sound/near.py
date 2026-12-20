"""Rebuild the lab-only recording bank. Usage: python3 art-source/sound/near.py [mp3-cache]"""
from pathlib import Path
from tempfile import TemporaryDirectory
from array import array
import json
import hashlib
import subprocess
import sys
import wave

root = Path(__file__).resolve().parents[2] / 'lab/sound/near'
recordings = json.loads((root/'sources.json').read_text())
# Continuous excerpts, ms from start of the public HQ mp3. Keep the input
# timeline, so all edit decisions in score.js read like source time codes.
limits = dict(lx=(100,5160), bill=(0,1560), label=(290,4250), zebra=(110,4320),
              olympia=(640,7610), arm=(0,5530), reel=(2220,6440), press=(230,975),
              mini=(0,445), dial=(1610,7230), switch=(2270,4840), rustle=(0,1040),
              lxFeed=(53910,55550), armClean=(71550,72450),
              push=(100,5780), toggle=(40,1200), radial=(620,6350),
              leaf=(0,571), pad=(220,5400), book=(80,7650),
              six=(850,4990), eight=(205,4430), board=(480,3520), facet=(250,1080), duet=(30980,33260))
rate = 32000
index = {}
with TemporaryDirectory() as tmp, wave.open(str(root/'tape.wav'),'wb') as tape:
    tape.setparams((1,2,rate,0,'NONE',''))
    for row in recordings:
        key = row['id']
        src = Path(sys.argv[1] if len(sys.argv)>1 else tmp)/(row.get('recording',key)+'.mp3')
        if not src.exists():
            src.parent.mkdir(exist_ok=True,parents=True)
            subprocess.run(['curl','--fail','--retry','2','-LsS',row['url'],'-o',str(src)],check=True)
        start, end = limits[key]
        raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(src),'-af','highpass=f=40',
                                       '-ac','1','-ar',str(rate),'-f','s16le','-'])
        audio = array('h',raw)[32*start:32*end]
        assert len(audio) == (end-start)*32, key
        gain = 29400/max(map(abs,audio))
        for n,value in enumerate(audio):
            audio[n] = int(value*gain*min(1,n/12,(len(audio)-1-n)/480))
        index[key] = dict(start=start, end=end, offset=tape.tell()/rate,
                          gain=round(gain,5), sha256=hashlib.sha256(src.read_bytes()).hexdigest())
        tape.writeframes(audio.tobytes()+bytes(2048))
(root/'cuts.json').write_text(json.dumps(index,indent=2)+'\n')
