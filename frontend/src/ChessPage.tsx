import {usePicture, useWording, SiteLayout} from './SiteLayout';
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




function Journey(){
  const wording = useWording("ChessPage_Journey");

  const steps = [
  [wording("discover"),wording("meet_the_pieces_explore_the_board_and_learn_the")],
  [wording("learn"),wording("control_the_centre_develop_pieces_and_recognise")],
  [wording("practice"),wording("solve_puzzles_and_try_your_ideas_in_practice_mat")],
  [wording("strategise"),wording("read_the_position_and_plan_around_your_opponent")],
  [wording("excel"),wording("apply_what_you_ve_learned_and_explain_your_choic")],
];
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
  const wording = useWording("ChessPage_MatePuzzle");

  const [selected,select]=useState(false);
  const [move,play]=useState('');
  const square=move||'g6';
  const pos=squares.indexOf(square);
  const win=move==='g7';
  return <section className="ch-dark"><div className="ch-wrap ch-pair">
    <div><small>{wording("white_to_move_mate_in_one")}</small><h2>{wording("find_the")}<br/>{wording("winning")}<em>{wording("move")}</em></h2>
      <p>{wording("select_the_white_queen_on_g6_then_choose_a_highl")}</p>
      <p className="ch-result" role="status">{win?wording("qg7_checkmate_your_king_protects_the_queen_and_t"):
        move?wording("try_again_the_queen_needs_to_cover_g8_and_h7_whi"):
        selected?wording("choose_a_marked_square_to_move_the_queen"):wording("hint_look_for_a_square_your_king_protects")}</p>
      <button className="ch-btn" onClick={()=>{select(false);play('')}}><RotateCcw size={17}/>{wording("reset_puzzle")}</button>
    </div>
    <div className="ch-board" role="group" aria-label={wording("chess_puzzle")}>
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
  const wording = useWording("ChessPage_Gallery");

  const dialog=useRef<HTMLDialogElement>(null);
  const [photo,setPhoto]=useState<Photo>();
  if(!photos.length)return null;
  return <section className="ch-wrap"><small>{wording("chess_gallery")}</small><h2>{wording("at_the")}<em>{wording("academy")}</em></h2>
    <div className="ch-gallery">{photos.map(item=><button key={item.image_url} aria-label={'Enlarge '+item.title}
      onClick={()=>{setPhoto(item);dialog.current?.showModal()}}>
      <PhotoReveal image={item}/><Expand/></button>)}</div>
    <dialog ref={dialog} aria-label={photo?.title} onClick={()=>dialog.current?.close()}>
      <button aria-label={wording("close_preview")}><X/></button>{photo&&<MediaImage url={photo.image_url} alt={photo.title}/>}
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
  const wording = useWording("ChessPage_Questions");

  const [open,setOpen]=useState(0);
  return <section className="ch-wrap ch-faq"><div><small>{wording("faqs")}</small><h2>{wording("before")}<br/>{wording("you")}<em>{wording("play")}</em></h2></div>
    <div>{items.map(([question,answer],i)=><div key={question}>
      <button aria-expanded={open===i} aria-controls={'ch-answer-'+i} onClick={()=>setOpen(open===i?-1:i)}>{question}<Plus/></button>
      <div id={'ch-answer-'+i} aria-hidden={open!==i}><div><p>{answer}</p></div></div>
    </div>)}</div></section>
}

export default function ChessPage({sport,copy,form,parent}:{sport:Sport;copy:Record<string,string>;form:ReactNode;parent?:{title:string;href:string}}){
  const wording = useWording("ChessPage_ChessPage");

  const levels = [
  ['♙',wording("beginner"),wording("rules_and_piece_movements"),wording("basic_checkmate_patterns"),wording("first_steps_in_strategy")],
  ['♘',wording("intermediate"),wording("opening_principles"),wording("tactical_combinations"),wording("positional_understanding")],
  ['♕',wording("advanced"),wording("in_depth_game_analysis"),wording("endgame_strategies"),wording("competitive_game_preparation")],
];
  const skills = [
  [Brain,wording("strategic_thinking"),wording("build_a_plan_around_a_weak_square_and_bring_your")],
  [Crosshair,wording("concentration_and_focus"),wording("scan_the_whole_board_after_every_move_even_when")],
  [Puzzle,wording("logical_problem_solving"),wording("break_down_a_puzzle_by_testing_checks_captures_a")],
  [GitFork,wording("decision_making"),wording("compare_two_possible_moves_and_explain_why_one_w")],
  [ScanEye,wording("tactical_awareness"),wording("spot_a_fork_pin_or_discovered_attack_before_the")],
  [Hourglass,wording("patience_and_discipline"),wording("pause_before_a_tempting_capture_and_look_for_the")],
] as const;
  const {data:settings}=useMediaSettings();
  const {data:gallery=[]}=useQuery({queryKey:['gallery'],queryFn:()=>get<Photo[]>('/gallery')});
  const {data:about=[]}=useQuery({queryKey:['about'],queryFn:()=>get<Photo[]>('/about')});
  const photos=gallery.filter(p=>p.media_type!=='video'&&p.image_url&&/chess/i.test(p.title));
  const picture=usePicture();
  const practice=picture('Chess_hero') || photos.find(p=>/practis/i.test(p.title));
  const player=picture('Chess_player') || photos.find(p=>/board/i.test(p.title));
  const coach=picture('Chess_coach') || about.find(p=>p.title==='Indoor practice'&&p.image_url);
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
  return <MotionConfig reducedMotion="user"><main className="ch-page"><SiteLayout name="ChessPage">
    <section className="ch-hero ch-dark" ref={hero}>
      <motion.div className="ch-back" style={{y:reduce?0:y}}><MediaImage fetchPriority="high" url={practice?.image_url||sport.image_url} alt={practice?.title||'Chess training'}/></motion.div>
      <div className="ch-wrap"><Breadcrumbs title={wording("chess")} parent={parent}/><small>{wording("indoor_sports_chess")}</small>
        <h1>{[wording("think_ahead_"),wording("play_smart_"),wording("master_the_game_")].map((line,i)=>
          <motion.span key={line} initial={{opacity:0,y:28}} animate={{opacity:1,y:0}} transition={{delay:reduce?0:i*.11}}>{line}</motion.span>)}</h1>
        <p>{intro}</p><div className="ch-actions"><button className="ch-btn" onClick={()=>jump('ch-demo')}>{wording("book_a_free_demo")}<ArrowRight/></button>
        <button className="ch-btn ghost" onClick={()=>jump('ch-overview')}>{wording("explore_the_programme")}</button></div>
      </div><span className="ch-ornament" aria-hidden>♞ ♟</span>
    </section>
    <section id="ch-overview" tabIndex={-1} className="ch-wrap ch-pair">
      <PhotoReveal image={{image_url:sport.image_url||'',title:wording("a_player_moving_a_chess_piece")}}/>
      <motion.div initial={{opacity:0,y:26}} whileInView={{opacity:1,y:0}} viewport={{once:true}}>
        <small>{wording("programme_overview")}</small><h2>{wording("every_move_builds_a")}<em>{wording("better_mind")}</em></h2>
        <p>{copy.programme_chess_description||sport.description}</p><p>{copy.chess_overview}</p>
      </motion.div>
    </section>
    <section className="ch-dark"><div className="ch-wrap"><small>{wording("on_the_board")}</small><h2>{wording("skills_you_will")}<em>{wording("develop")}</em></h2>
      <div className="ch-skills">{skills.map(([Icon,title,text],i)=>
        <motion.article key={title} initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:reduce?0:i%3*.09}}>
          <Icon/><h3>{title}</h3><p>{text}</p></motion.article>)}</div>
    </div></section>
    <section className="ch-wrap"><small>{wording("from_rules_to_strategy")}</small><h2>{wording("the_learning")}<em>{wording("journey")}</em></h2><Journey/></section>
    <section className="ch-grey"><div className="ch-wrap"><small>{wording("training_levels")}</small><h2>{wording("find_your")}<em>{wording("starting_point")}</em></h2>
      <p>{wording("use_this_guide_to_discuss_your_goals_with_the_co")}</p>
      <div className="ch-levels">{levels.map(([icon,name,...topics])=><article key={name}><span aria-hidden>{icon}</span>
        <h3>{name}</h3><ul>{topics.map(topic=><li key={topic}>{topic}</li>)}</ul></article>)}</div>
    </div></section>
    <MatePuzzle/>
    <section className="ch-wrap ch-coach"><small>{wording("our_coaching_approach")}</small><h2>{wording("play_review")}<em>{wording("repeat")}</em></h2>
      <div className="ch-pair">{coach&&<PhotoReveal image={{...coach,title:wording("coach_demonstrating_a_chess_position")}}/>}
        <div><h3>{wording("guided_learning_at_the_board")}</h3><p>{methodology}</p><p>{copy.programme_chess_practice}</p></div></div>
      <div className="ch-pair"><div><h3>{wording("individual_feedback_and_game_analysis")}</h3><p>{copy.chess_feedback}</p><p>{copy.programme_chess_benefits||sport.benefits}</p></div>
        {player&&<PhotoReveal image={player}/>}</div>
    </section>
    <section className="ch-dark"><div className="ch-wrap ch-beyond"><small>{wording("beyond_the_chessboard")}</small>
      <h2>{[wording("think_clearly_"),wording("focus_better_"),wording("decide_confidently_")].map(line=>
        <motion.span key={line} initial={{scale:.87,opacity:.38}} whileInView={{scale:1,opacity:1}} viewport={{margin:'0px 0px -18% 0px'}}>{line}</motion.span>)}</h2>
      <p>{copy.chess_beyond}</p></div></section>
    <Gallery photos={photos}/>
    <Questions items={[
      [wording("can_beginners_join_the_chess_programme"),copy.programme_chess_faq?.split('|')[1]||'Ask the coach about starting with the rules and piece movements.'],
      [wording("what_age_groups_can_participate"),sport.age_groups||copy.chess_age||'Contact the academy to confirm a suitable age group.'],
      [wording("is_previous_chess_experience_required"),wording("the_programme_starts_with_how_the_pieces_move_te")],
      [wording("how_are_training_sessions_conducted"),methodology],
      [wording("how_can_i_book_a_free_demo"),wording("complete_the_form_below_with_chess_selected_and")],
      [wording("where_is_the_academy_located"),settings?.address||'Kammanahalli, Bengaluru'],
    ]}/>
    <section className="ch-dark" id="ch-demo" tabIndex={-1}><div className="ch-wrap ch-pair">
      <div><small>{wording("chess_free_demo")}</small><h2>{wording("make_your")}<br/><em>{wording("first_move")}</em></h2><p>{settings?.address}</p></div>{form}
    </div></section>
  </SiteLayout></main></MotionConfig>
}
