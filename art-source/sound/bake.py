"""Rebuild the mono cue reel from Kenney CC0 originals with ffmpeg."""
import array, json, pathlib, subprocess, tempfile, urllib.request, wave, sys
dest = pathlib.Path(__file__).resolve().parents[2] / 'lab/sound'
clips = [
 ('casinoaudio','dieThrow1',20,175), ('casinoaudio','diceThrow1',145,277),
 ('casinoaudio','cardShove1',106,455), ('rpgaudio','bookFlip3',20,215),
 ('rpgaudio','metalLatch',27,140), ('rpgaudio','metalClick',74,353),
 ('uiaudio','switch6',63,242), ('uiaudio','switch18',121,255),
 ('uiaudio','switch22',65,220), ('interfacesounds','tick_001',0,45),
 ('impactsounds','impactWood_medium_002',0,158)]
with tempfile.TemporaryDirectory() as temp, wave.open(str(dest/'workshop.wav'),'wb') as out:
    out.setparams((1,2,24000,0,'NONE',''))
    index = {}
    for kit, name, start, end in clips:
        file = pathlib.Path(sys.argv[1] if len(sys.argv)>1 else temp)/(name+'.ogg')
        if not file.exists():
            urllib.request.urlretrieve('https://cc0-sounds.exi.software/sounds/kenney_'+kit+'/Audio/'+name+'.ogg',file)
        raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-af','highpass=f=95,lowpass=f=9700','-ar','24000','-ac','1','-f','s16le','-'])
        a = array.array('h',raw)[24*start:24*end]
        gain = 26300/max(map(abs,a))
        for n,v in enumerate(a):
            a[n] = int(v*gain*min(1,n/6,(len(a)-n)/320))
        index[name] = [out.tell()/24000,len(a)/24000]
        out.writeframes(a.tobytes()+bytes(960))
    (dest/'workshop.json').write_text(json.dumps(index,indent=2)+'\n')
