import {useWording} from './SiteLayout';
import {useEffect, useRef, useState} from 'react';
import {motion, useReducedMotion} from 'framer-motion';
import {Pause, Play, RotateCw, Volume2, VolumeX} from 'lucide-react';

const plays: Record<string,string[][]> = {
  badminton:[
    ['Serve','M76 162 Q200 23 302 190'],
    ['Clear','M44 96 Q215 -64 410 193'],
    ['Drop','M44 96 Q240 20 256 192'],
    ['Smash','M68 33 L350 195'],
  ],
  football:[
    ['Dribble','M50 130 Q98 34 150 124 T260 125 T360 125'],
    ['Pass','M50 130 L160 48 L287 184 L360 125'],
    ['Shoot','M360 125 L444 96'],
  ],
  cricket:[
    ['Batting','M281 123 Q333 9 400 69'],
    ['Bowling','M166 112 Q222 106 254 145 L281 123'],
    ['Fielding','M376 168 L281 123'],
  ],
  basketball:[
    ['Close range','M294 175 Q299 218 297 141 Q330 22 395 84 L395 149'],
    ['Free throw','M190 180 Q190 231 190 143 Q294 -14 395 84 L395 150'],
    ['Long range','M42 180 Q42 231 42 144 Q235 -56 395 84 L395 154'],
  ],
};
const outlines:Record<string,string>={
  badminton:'M14 194H446L417 225H43ZM230 194V145M223 145H237M100 194L115 225M360 194L345 225M230 194V225',
  football:'M25 18H435V222H25ZM230 18V222M25 61H93V179H25M435 61H367V179H435M435 91H451V149H435M230 83a37 37 0 1 0 .1 0',
  cricket:'M230 12a205 108 0 1 0 .1 0M148 100H312V150H148ZM166 100V150M281 100V150M154 114V136M303 114V136',
  basketball:'M14 205H446M430 205V42M423 38V90M375 85H420M379 87L386 113H405L415 87M190 205L165 233H423M315 205L311 233',
};
function Court({slug,cues}:{slug:string;cues:string[]}){
  const [index,set]=useState(0);
  const [turn,replay]=useState(0);
  const reduce=useReducedMotion();
  const [fallback,path]=plays[slug][index];
  const [title,tip]=cues[index]?.split('|')||[fallback,''];
  const football=slug==='football', badminton=slug==='badminton', hoop=slug==='basketball';
  const points=football?[[50,130],[160,48],[287,184],[360,125],[120,110],[225,145],[315,94],[419,122]]:
    slug==='cricket'?[[166,112],[281,123],[376,168],[79,142],[320,46],[185,198],[100,70],[397,111]]:[];
  return <div className="pg-court">
    <svg viewBox="0 0 460 240" role="img" aria-label={title+'. '+tip}>
      <defs><marker id="pg-head" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#ff3540"/></marker></defs>
      <motion.path d={outlines[slug]} fill="none" stroke="#aaa" strokeWidth="1.5" initial={{pathLength:reduce?1:0}} whileInView={{pathLength:1}} transition={{duration:1}} viewport={{once:true}}/>
      {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="7" stroke="#fff" fill={i<(football?4:2)?'#fff':'#303034'}/>)}
      <g key={turn}>
        {badminton&&<g transform={'translate('+path.split(' ')[0].slice(1)+' '+path.split(' ')[1]+')'}>
          <motion.g initial={{rotate:reduce?15:-50}} whileInView={{rotate:15}} viewport={{once:true}}><ellipse rx="10" ry="14" fill="none" stroke="white" strokeWidth="2"/><path stroke="white" strokeWidth="3" d="M0 14V41"/></motion.g>
        </g>}
        <motion.path d={path} stroke="#ff3540" strokeWidth="3" fill="none" markerEnd="url(#pg-head)"
          initial={{pathLength:reduce?1:0}} whileInView={{pathLength:1}} viewport={{once:true}} transition={{duration:1.6,ease:'linear'}}/>
        <motion.g style={{offsetPath:'path("'+path+'")'}} initial={{offsetDistance:reduce?'100%':'0%'}} whileInView={{offsetDistance:'100%'}} viewport={{once:true}} transition={{duration:1.6,ease:'linear'}}>
          {badminton?<path d="M5 -3Q12 0 5 3L-10 7V-7Z" fill="white"/>:
            <motion.g initial={{rotate:0}} whileInView={{rotate:reduce?0:540}} transition={{duration:1.6}} viewport={{once:true}}>
              <circle r="9" fill={football?'white':'#fa303a'} stroke="white"/>
              <path d={football?'M0 -5L5 -1L3 5H-3L-5 -1Z':hoop?'M-9 0H9M0 -9V9M-6 -6Q0 0 -6 6M6 -6Q0 0 6 6':'M-6 -6L6 6'} stroke={football||hoop?'black':'white'} fill={football?'black':'none'}/>
            </motion.g>}
        </motion.g>
        {(hoop||(football&&index===2))&&<motion.circle cx={hoop?395:440} cy={hoop?85:98} r={18} fill="none" stroke="white" initial={{opacity:0}} whileInView={reduce?{}:{scale:[.6,1.8],opacity:[0,1,0]}} transition={{delay:1.35,duration:.55}}/>}
      </g>
    </svg>
    <div className="pg-options">{plays[slug].map(([name],i)=><button key={name} aria-pressed={i===index} onClick={()=>{set(i);replay(turn+1)}}>{cues[i]?.split('|')[0]||name}{i===index&&<RotateCw size={14}/>}</button>)}</div>
    <p aria-live="polite">{tip}</p>
  </div>
}

function Rhythm({dance,cues}:{dance:boolean;cues:string[]}){
  const wording = useWording("ProgrammeActivities_Rhythm");

  const [running,start]=useState(false);
  const [beat,set]=useState(0);
  const [sound,toggle]=useState(false);
  const [message,feedback]=useState('');
  const audio=useRef<AudioContext|null>(null);
  const origin=useRef(0);
  const period=dance?580:650;
  const count=dance?8:4;
  function hit(){
    const ctx=audio.current;
    if(!ctx)return;
    const oscillator=ctx.createOscillator(),gain=ctx.createGain();
    oscillator.frequency.setValueAtTime(180,ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(55,ctx.currentTime+.1);
    gain.gain.setValueAtTime(.25,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.16);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();oscillator.stop(ctx.currentTime+.17);
  }
  useEffect(()=>()=>{void audio.current?.close()},[]);
  useEffect(()=>{
    if(!running)return;
    let timer:number;
    function tick(){
      const elapsed=performance.now()-origin.current;
      const n=Math.floor(elapsed/period);
      set(n%count);
      if(sound)hit();
      timer=window.setTimeout(tick,period-elapsed%period+1);
    }
    tick();
    return ()=>clearTimeout(timer);
  },[running,sound,period,count]);
  function tap(i:number){
    if(!running||dance){start(false);set(i);return}
    const delta=(performance.now()-origin.current+period/2)%period-period/2;
    feedback(Math.abs(delta)<100?'On the beat!':delta<0?'A little early. Wait for the pulse.':'A little late. Try just before the next pulse.');
  }
  return <div className="pg-rhythm">
    {!dance&&<div className="pg-wave" aria-hidden>{Array.from({length:36},(_,i)=><i key={i} style={{height:(12+Math.abs(Math.sin(i*.36+beat))*70)+'%'}}/>)}</div>}
    <div className="pg-options">{Array.from({length:count},(_,i)=><button key={i} aria-pressed={beat===i} onClick={()=>tap(i)}>{i+1}</button>)}</div>
    <h3 key={beat}>{dance?cues[beat]:'Beat '+(beat+1)}</h3>
    <div className="pg-options"><button onClick={()=>{origin.current=performance.now();start(!running);feedback('')}}>{running?<Pause/>:<Play/>}{running?wording("pause"):dance?wording("play_eight_counts"):wording("start_pulse")}</button>
      {!dance&&<button aria-pressed={sound} onClick={()=>{if(!sound){audio.current??=new AudioContext();void audio.current.resume()}toggle(!sound)}}>{sound?<Volume2/>:<VolumeX/>}{wording("sound")}{sound?wording("on"):wording("off")}</button>}</div>
    <p role="status">{dance?wording("play_the_phrase_or_select_a_count_to_practise_on"):message||cues[0]}</p>
  </div>
}

export function Activity({slug,active,stages,choose,cues,scene}:{cues:string[];scene:string[];slug:string;active:number;stages:string[][];choose:(i:number)=>void}){
  if(plays[slug])return <Court slug={slug} cues={cues}/>;
  if(slug==='music'||slug==='dance')return <Rhythm cues={cues} dance={slug==='dance'}/>;
  const skate=slug==='skating';
  const progress=(active+1)/stages.length;
  return <div className="pg-stage">
    {skate?<svg viewBox="0 0 460 230" aria-label={'Track progress '+Math.round(progress*100)+'%'}>
      {[0,12,24].map(n=><rect key={n} x={20+n} y={20+n} rx={95-n} width={420-2*n} height={190-2*n} fill="none" stroke="#777"/>)}
      <motion.rect x="32" y="32" rx="83" width="396" height="166" fill="none" stroke="#f31d2f" strokeWidth="8" strokeLinecap="round" animate={{pathLength:progress}}/>
      <text x="230" y="130" textAnchor="middle" fontSize="52" fill="white">{Math.round(progress*100)}%</text>
    </svg>:<div className="pg-script" key={active}><small>{scene[0]}</small><h3>{scene[1]}</h3>
      <p>{cues[active]}</p></div>}
    <div className="pg-options">{stages.map(([label],i)=><button key={label} onClick={()=>choose(i)} aria-pressed={active===i}>{label}</button>)}</div>
  </div>
}
