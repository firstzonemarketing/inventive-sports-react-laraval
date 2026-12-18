import {useRef, useState, type ReactNode} from 'react';
import {useQuery} from '@tanstack/react-query';
import {motion, MotionConfig, useMotionValueEvent, useReducedMotion, useScroll, useTransform} from 'framer-motion';
import {ArrowRight, Brain, Crosshair, GitFork, Hourglass, Puzzle, RotateCcw, ScanEye, X, Plus, Expand} from 'lucide-react';
import {get} from './api';
import type {Sport} from './data';
import {MediaImage, useMediaSettings} from './MediaImage';
import {Breadcrumbs} from './PageMetadata';
import './chess.css';

type Photo = {title:string; image_url:string; media_type?:string};
const skills = [
  [Brain,'Strategic Thinking','Build a plan around a weak square and bring your pieces together.'],
  [Crosshair,'Concentration and Focus','Scan the whole board after every move, even when your plan looks certain.'],
  [Puzzle,'Logical Problem-Solving','Break down a puzzle by testing checks, captures and threats.'],
  [GitFork,'Decision-Making','Compare two possible moves and explain why one works better.'],
  [ScanEye,'Tactical Awareness','Spot a fork, pin or discovered attack before the opportunity passes.'],
  [Hourglass,'Patience and Discipline','Pause before a tempting capture and look for the reply.'],
] as const;
const steps = [
  ['Discover','Meet the pieces, explore the board and learn the rules.'],
  ['Learn','Control the centre, develop pieces and recognise simple tactics.'],
  ['Practice','Solve puzzles and try your ideas in practice matches.'],
  ['Strategise','Read the position and plan around your opponent’s best reply.'],
  ['Excel','Apply what you’ve learned and explain your choices with confidence.'],
];
const levels = [
  ['♙','Beginner','Rules and piece movements','Basic checkmate patterns','First steps in strategy'],
  ['♘','Intermediate','Opening principles','Tactical combinations','Positional understanding'],
  ['♕','Advanced','In-depth game analysis','Endgame strategies','Competitive game preparation'],
];

function Journey(){
  const [active,setActive]=useState(0);
  const track=useRef<HTMLDivElement>(null);
  const reduce=useReducedMotion();
  const {scrollYProgress}=useScroll({target:track,offset:['start 80%','end 30%']});
  useMotionValueEvent(scrollYProgress,'change',progress=>{
    if(!reduce) setActive(Math.min(steps.length-1,Math.floor(progress*steps.length)));
  });
  return <div ref={track} className="ch-steps">{steps.map(([name,body],i)=>
    <motion.button key={name} type="button" aria-pressed={active===i} onFocus={()=>setActive(i)}
      onClick={()=>setActive(i)} className={i<=active?'passed':''}>
      <span>0{i+1} {i<4&&<ArrowRight/>}</span><strong>{name}</strong>{body}
    </motion.button>)}</div>;
}

// White Kf6, Qg6 vs Kh8. The king on f6 blocks the queen's westward ray.
const files='abcdefgh';
const squares=Array.from({length:64},(_,i)=>files[i%8]+(8-Math.floor(i/8)));
const targets=squares.filter((_,i)=>{
  const x=i%8-6, y=Math.floor(i/8)-2;
  return (x===0 && y!==0) || (y===0 && x>0) || (x!==0 && Math.abs(x)===Math.abs(y));
});
function MatePuzzle(){
  const [selected,select]=useState(false);
  const [move,play]=useState('');
  const square=move||'g6';
  const pos=squares.indexOf(square);
  const win=move==='g7';
  return <section className="ch-dark"><div className="ch-wrap ch-pair">
    <div><small>White to move · Mate in one</small><h2>Find the<br/>winning <em>move.</em></h2>
      <p>Select the white queen on g6, then choose a highlighted square. Can you put the black king in check with no escape?</p>
      <p className="ch-result" role="status">{win?'Qg7# — Checkmate! Your king protects the queen, and the queen covers both escape squares.':
        move?'Try again. The queen needs to cover g8 and h7 while staying protected by the white king.':
        selected?'Choose a marked square to move the queen.':'Hint: Look for a square your king protects.'}</p>
      <button className="ch-btn" onClick={()=>{select(false);play('')}}><RotateCcw size={17}/> Reset puzzle</button>
    </div>
    <div className="ch-board" role="group" aria-label="Chess puzzle">
      {squares.map((s,i)=>{
        const legal=selected&&targets.includes(s);
        const queen=s===square;
        const piece=s==='f6'?'White king':s==='h8'?'Black king':queen?'White queen':'';
        return <button key={s} aria-label={s+' '+(legal?'Move queen here':piece)}
          disabled={!!move||(!queen&&!legal)} className={(i+Math.floor(i/8))%2?'shade':''}
          onClick={()=>{if(queen)select(!selected);else{play(s);select(false)}}}>
          {i%8===0&&<sup>{s[1]}</sup>}{i>=56&&<sub>{s[0]}</sub>}
          {s==='f6'?<b>♔</b>:s==='h8'?<b className="black">♚</b>:legal?<i/>:null}
        </button>})}
      <b aria-hidden className={selected||win?'marked':''} style={{transform:'translate('+pos%8*100+'%,'+Math.floor(pos/8)*100+'%)'}}>♛</b>
    </div>
  </div></section>
}

function Gallery({photos}:{photos:Photo[]}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [photo,setPhoto]=useState<Photo>();
  if(!photos.length)return null;
  return <section className="ch-wrap"><small>Chess gallery</small><h2>At the <em>academy.</em></h2>
    <div className="ch-gallery">{photos.map(item=><button key={item.image_url} aria-label={'Enlarge '+item.title}
      onClick={()=>{setPhoto(item);dialog.current?.showModal()}}>
      <PhotoReveal image={item}/><Expand/></button>)}</div>
    <dialog ref={dialog} aria-label={photo?.title} onClick={()=>dialog.current?.close()}>
      <button aria-label="Close preview"><X/></button>{photo&&<MediaImage url={photo.image_url} alt={photo.title}/>}
      <p>{photo?.title}</p>
    </dialog>
  </section>
}

function PhotoReveal({image}:{image:Photo}){
  const reduce=useReducedMotion();
  return <motion.div className="ch-photo" initial={reduce?false:{clipPath:'inset(0 0 100% 0)'}}
    whileInView={{clipPath:'inset(0 0 0% 0)'}} transition={{duration:.65}} viewport={{once:true}}>
    <MediaImage loading="lazy" url={image.image_url} alt={image.title}/>
  </motion.div>
}

function Questions({items}:{items:string[][]}){
  const [open,setOpen]=useState(0);
  return <section className="ch-wrap ch-faq"><div><small>FAQs</small><h2>Before<br/>you <em>play.</em></h2></div>
    <div>{items.map(([question,answer],i)=><div key={question}>
      <button aria-expanded={open===i} aria-controls={'ch-answer-'+i} onClick={()=>setOpen(open===i?-1:i)}>{question}<Plus/></button>
      <div id={'ch-answer-'+i} aria-hidden={open!==i}><div><p>{answer}</p></div></div>
    </div>)}</div></section>
}

export default function ChessPage({sport,copy,form,parent}:{sport:Sport;copy:Record<string,string>;form:ReactNode;parent?:{title:string;href:string}}){
  const {data:settings}=useMediaSettings();
  const {data:gallery=[]}=useQuery({queryKey:['gallery'],queryFn:()=>get<Photo[]>('/gallery')});
  const {data:about=[]}=useQuery({queryKey:['about'],queryFn:()=>get<Photo[]>('/about')});
  const photos=gallery.filter(p=>p.media_type!=='video'&&p.image_url&&/chess/i.test(p.title));
  const practice=photos.find(p=>/practis/i.test(p.title));
  const player=photos.find(p=>/board/i.test(p.title));
  const coach=about.find(p=>p.title==='Indoor practice'&&p.image_url);
  const hero=useRef<HTMLElement>(null);
  const {scrollYProgress}=useScroll({target:hero,offset:['start start','end start']});
  const y=useTransform(scrollYProgress,[0,1],['0%','12%']);
  const reduce=useReducedMotion();
  const methodology=copy.programme_chess_methodology||sport.methodology||'';
  const intro=copy.chess_intro||'Develop concentration, strategic thinking and confident decision-making through structured chess training at Inventive Sports & Performing Arts.';
  function jump(id:string){
    const el=document.getElementById(id);
    el?.focus({preventScroll:true});
    el?.scrollIntoView({behavior:reduce?'instant':'smooth'});
  }
  return <MotionConfig reducedMotion="user"><main className="ch-page">
    <section className="ch-hero ch-dark" ref={hero}>
      <motion.div className="ch-back" style={{y:reduce?0:y}}><MediaImage fetchPriority="high" url={practice?.image_url||sport.image_url} alt={practice?.title||'Chess training'}/></motion.div>
      <div className="ch-wrap"><Breadcrumbs title="Chess" parent={parent}/><small>Indoor sports / Chess</small>
        <h1>{['Think Ahead.','Play Smart.','Master the Game.'].map((line,i)=>
          <motion.span key={line} initial={{opacity:0,y:28}} animate={{opacity:1,y:0}} transition={{delay:reduce?0:i*.11}}>{line}</motion.span>)}</h1>
        <p>{intro}</p><div className="ch-actions"><button className="ch-btn" onClick={()=>jump('ch-demo')}>Book a Free Demo <ArrowRight/></button>
        <button className="ch-btn ghost" onClick={()=>jump('ch-overview')}>Explore the Programme</button></div>
      </div><span className="ch-ornament" aria-hidden>♞ ♟</span>
    </section>
    <section id="ch-overview" tabIndex={-1} className="ch-wrap ch-pair">
      <PhotoReveal image={{image_url:sport.image_url||'',title:'A player moving a chess piece'}}/>
      <motion.div initial={{opacity:0,y:26}} whileInView={{opacity:1,y:0}} viewport={{once:true}}>
        <small>Programme overview</small><h2>Every Move Builds a <em>Better Mind.</em></h2>
        <p>{copy.programme_chess_description||sport.description}</p><p>{copy.chess_overview}</p>
      </motion.div>
    </section>
    <section className="ch-dark"><div className="ch-wrap"><small>On the board</small><h2>Skills you will <em>develop.</em></h2>
      <div className="ch-skills">{skills.map(([Icon,title,text],i)=>
        <motion.article key={title} initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:reduce?0:i%3*.09}}>
          <Icon/><h3>{title}</h3><p>{text}</p></motion.article>)}</div>
    </div></section>
    <section className="ch-wrap"><small>From rules to strategy</small><h2>The learning <em>journey.</em></h2><Journey/></section>
    <section className="ch-grey"><div className="ch-wrap"><small>Training levels</small><h2>Find your <em>starting point.</em></h2>
      <p>Use this guide to discuss your goals with the coach. Please confirm available levels and groups with the academy.</p>
      <div className="ch-levels">{levels.map(([icon,name,...topics])=><article key={name}><span aria-hidden>{icon}</span>
        <h3>{name}</h3><ul>{topics.map(topic=><li key={topic}>{topic}</li>)}</ul></article>)}</div>
    </div></section>
    <MatePuzzle/>
    <section className="ch-wrap ch-coach"><small>Our coaching approach</small><h2>Play. Review. <em>Repeat.</em></h2>
      <div className="ch-pair">{coach&&<PhotoReveal image={{...coach,title:'Coach demonstrating a chess position'}}/>}
        <div><h3>Guided learning at the board</h3><p>{methodology}</p><p>{copy.programme_chess_practice}</p></div></div>
      <div className="ch-pair"><div><h3>Individual feedback and game analysis</h3><p>{copy.chess_feedback}</p><p>{copy.programme_chess_benefits||sport.benefits}</p></div>
        {player&&<PhotoReveal image={player}/>}</div>
    </section>
    <section className="ch-dark"><div className="ch-wrap ch-beyond"><small>Beyond the chessboard</small>
      <h2>{['Think Clearly.','Focus Better.','Decide Confidently.'].map(line=>
        <motion.span key={line} initial={{scale:.87,opacity:.38}} whileInView={{scale:1,opacity:1}} viewport={{margin:'0px 0px -18% 0px'}}>{line}</motion.span>)}</h2>
      <p>{copy.chess_beyond}</p></div></section>
    <Gallery photos={photos}/>
    <Questions items={[
      ['Can beginners join the chess programme?',copy.programme_chess_faq?.split('|')[1]||'Ask the coach about starting with the rules and piece movements.'],
      ['What age groups can participate?',sport.age_groups||copy.chess_age||'Contact the academy to confirm a suitable age group.'],
      ['Is previous chess experience required?','The programme starts with how the pieces move. Tell the coach what you already know and confirm entry requirements before joining.'],
      ['How are training sessions conducted?',methodology],
      ['How can I book a free demo?','Complete the form below with Chess selected and submit your request. Keep your booking reference for follow-up.'],
      ['Where is the academy located?',settings?.address||'Kammanahalli, Bengaluru'],
    ]}/>
    <section className="ch-dark" id="ch-demo" tabIndex={-1}><div className="ch-wrap ch-pair">
      <div><small>Chess / Free demo</small><h2>Make your<br/><em>first move.</em></h2><p>{settings?.address}</p></div>{form}
    </div></section>
  </main></MotionConfig>
}
