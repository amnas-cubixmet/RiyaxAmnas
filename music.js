'use strict';
// Four original, gently arranged instrumental themes. No recordings or external assets.
const SoftScore=(()=>{
  const scores=[
    {bpm:68,chords:[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,59]],melody:[[76,null,72,74],[72,null,69,67],[69,72,null,65],[67,null,71,72]]},
    {bpm:64,chords:[[50,57,62,65],[46,53,58,62],[53,60,65,69],[48,55,60,64]],melody:[[74,77,null,69],[70,null,65,69],[72,null,77,76],[72,67,null,64]]},
    {bpm:72,chords:[[55,62,67,71],[52,59,64,67],[48,55,60,64],[50,57,62,66]],melody:[[79,null,74,71],[76,71,null,67],[72,null,76,74],[69,66,null,74]]},
    {bpm:60,chords:[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,59]],melody:[[69,null,72,76],[72,69,null,65],[67,72,null,76],[74,null,71,67]]}
  ];
  let ctx=null,master=null,bus=null,timer=null,wanted=false,volume=.42,score=0,bar=0,next=0,starting=null;
  const hz=m=>440*Math.pow(2,(m-69)/12);
  function init(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)throw Error('Audio unavailable');
    ctx=new Audio();master=ctx.createGain();master.gain.value=volume;bus=ctx.createGain();bus.gain.value=.72;bus.connect(master);master.connect(ctx.destination);
    // Short, low-level stereo echo for a cinematic room without external samples.
    const delay=ctx.createDelay(.6),wet=ctx.createGain(),feedback=ctx.createGain();
    delay.delayTime.value=.29;wet.gain.value=.12;feedback.gain.value=.18;
    bus.connect(delay);delay.connect(wet);wet.connect(master);delay.connect(feedback);feedback.connect(delay);
    next=ctx.currentTime+.08;
  }
  function voice(m,t,d,amp,type='sine',attack=.04){
    if(m===null)return;
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=hz(m);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+attack);
    g.gain.exponentialRampToValueAtTime(Math.max(.00012,amp*.22),t+d*.72);
    g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+.025);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  function scheduleBar(t){
    const s=scores[score],beat=60/s.bpm,c=s.chords[bar%4],m=s.melody[bar%4];
    const pattern=[0,2,1,3,0,2,1,3],fade=bar===0||bar===15?.72:1;
    // Soft bass, felt-key-like arpeggio, airy pad, sparse melody.
    voice(c[0]-12,t,beat*3.8,.055*fade,'sine',.22);
    for(let i=0;i<8;i++){
      const note=c[pattern[i]]+(i%4===3?12:0),at=t+i*beat*.5;
      voice(note,at,beat*1.45,.038*fade,'triangle',.045);
      voice(note+12,at,beat*.65,.009*fade,'sine',.02);
    }
    for(let i=0;i<4;i++){
      voice(c[i],t,beat*3.9,.014*fade,'sine',.48);
      if(m[i]!==null)voice(m[i],t+beat*i,beat*1.65,.042*fade,'sine',.09);
    }
    next=t+4*beat;bar++;if(bar===16){bar=0;score=(score+1)%scores.length;}
  }
  function pump(){if(!wanted||ctx.state!=='running')return;if(next<ctx.currentTime)next=ctx.currentTime+.05;while(next<ctx.currentTime+.28)scheduleBar(next);}
  async function start(){
    wanted=true;if(timer!==null&&ctx?.state==='running')return;
    if(starting)return starting;
    starting=(async()=>{if(!ctx)init();await ctx.resume();if(!wanted){await ctx.suspend();return;}if(timer===null){pump();timer=setInterval(pump,90);}})();
    try{await starting;}finally{starting=null;}
  }
  function pause(){wanted=false;if(timer!==null){clearInterval(timer);timer=null;}if(ctx?.state==='running')ctx.suspend().catch(()=>{});}
  function level(v){volume=Math.max(0,Math.min(1,v));if(ctx&&master)master.gain.setTargetAtTime(volume,ctx.currentTime,.18);}
  return {start,pause,volume:level};
})();