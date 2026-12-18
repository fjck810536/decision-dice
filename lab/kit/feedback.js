// The host owns audio unlock, volume, and lifetime.
export function feedback(c, destination, skin, finish=false){
  const notes=skin==='a'?(finish?[176,280,175]:[152,111]):(finish?[540,720,1080]:[720,960]);
  for(const [i,hz] of notes.entries()){
    const osc=c.createOscillator(), env=c.createGain();
    const t=c.currentTime+i*(finish ? .075 : .032);
    osc.type=skin==='a'?'triangle':'sine';
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(skin==='a'?hz*.32:hz,t+.033);
    env.gain.setValueAtTime(.0001,t);
    env.gain.exponentialRampToValueAtTime(skin==='a' ? .16 : .064,t+.002);
    env.gain.exponentialRampToValueAtTime(.0001,t+(finish ? .18 : .044));
    osc.connect(env).connect(destination);
    osc.start(t);osc.stop(t+.19);
  }
}
