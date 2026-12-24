import {usePicture, useWording, SiteLayout} from './SiteLayout';
import {useEffect,useRef, useState, type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {motion,MotionConfig,useReducedMotion,useScroll,useTransform,useMotionValueEvent} from 'framer-motion';
import {ArrowDown,ArrowUpRight,Expand,Plus,X} from 'lucide-react';
import {Breadcrumbs} from './PageMetadata';
import {MediaImage} from './MediaImage';
import type {Sport} from './data';
import {Activity} from './ProgrammeActivities';
import './programmes.css';

const layouts:Record<string,string>={
  badminton:'split', football:'wide', cricket:'score', basketball:'split', skating:'wide',
  dance:'light', music:'split', theatre:'stage'
};
type Photo={title:string;image_url:string;display_order?:number;photo_credit?:string;photo_source?:string;photo_license?:string};
const licences:Record<string,string>={
  'CC BY 2.0':'https://creativecommons.org/licenses/by/2.0/',
  'CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/',
  CC0:'https://creativecommons.org/publicdomain/zero/1.0/'
};
function Credit({photo}:{photo:Photo}){
  const wording = useWording("ProgrammePage_Credit");

  if(!photo.photo_credit)return null;
  return <figcaption>{wording("illustrative_photo")}<a href={photo.photo_source?.startsWith('https://')?photo.photo_source:undefined} target="_blank" rel="noreferrer">{photo.photo_credit}</a> · <a href={licences[photo.photo_license||'']} target="_blank" rel="noreferrer">{photo.photo_license}</a>{/football-study|basketball-study|dance-study/.test(photo.image_url)&&<span>{wording("_resized")}</span>}</figcaption>
}
function Gallery({photos}:{photos:Photo[]}){
  const wording = useWording("ProgrammePage_Gallery");

  const dialog=useRef<HTMLDialogElement>(null);
  const [selected,set]=useState(photos[0]);
  if(!photos.length)return null;
  return <section className="pg-wrap pg-gallery">
    <span className="pg-label">{wording("photo_gallery")}</span>
    <div>{photos.map(photo=><figure key={photo.image_url}>
      <button aria-label={'View '+photo.title} onClick={()=>{set(photo);dialog.current?.showModal()}}>
        <MediaImage loading="lazy" url={photo.image_url} alt={photo.title} useFallback={false}/><Expand/>
      </button><Credit photo={photo}/></figure>)}</div>
    <dialog ref={dialog} aria-label={selected?.title} onClick={()=>dialog.current?.close()}>
      <button aria-label={wording("close_photo")}><X/></button><MediaImage url={selected?.image_url} alt={selected?.title||''}/>
    </dialog>
  </section>
}
function Heading({children}:{children:string}){
  const reduce=useReducedMotion();
  return <h2>{children.split(' ').map((word,i)=><motion.span key={i} initial={reduce?false:{y:16,opacity:.35}}
    whileInView={{y:0,opacity:1}} transition={{delay:i*.035}} viewport={{once:true}}>{word} </motion.span>)}</h2>
}
type Props={sport:Sport&{photos?:Photo[]};copy:Record<string,string>;related:Sport[];parent?:{title:string;href:string};form:ReactNode};
export function ProgrammePage({sport,copy,related,parent,form}:Props){
  const wording = useWording("ProgrammePage_ProgrammePage");

  const {slug,name}=sport;
  const read=(key:string)=>copy['programme_'+slug+'_'+key]?.trim()||'';
  const stages=read('journey').split('\n').filter(Boolean).map(s=>s.split('|'));
  const skills=read('objectives').split('\n').filter(Boolean);
  const photos:Photo[]=[...(sport.photos||[])];
  if(sport.image_url&&!photos.some(p=>p.image_url===sport.image_url))photos.push({image_url:sport.image_url,title:name});
  const separateGallery=slug==='basketball'||slug==='football';
  const feature=photos.find(p=>p.display_order===0);
  const original=photos.find(p=>p.image_url===sport.image_url);
  const picture=usePicture();
  const first:Photo|undefined=picture(slug+'_hero') || (separateGallery ? (slug==='football'?feature:original)
    :slug==='skating' ? photos.find(photo=>/speed skat/i.test(photo.title))||photos.at(-1)
    :slug==='music'?(photos[1]||photos[0]):['football','badminton','cricket'].includes(slug)?photos[0]:photos.at(-1));
  const secondary:Photo|undefined=picture(slug+'_secondary') || (separateGallery ? (slug==='football'?photos.find(p=>p.display_order===1):feature) : photos.find(p=>p!==first));
  const gallery=separateGallery ? photos.filter((p,i)=>p.image_url!==first?.image_url &&
    p.image_url!==secondary?.image_url && photos.findIndex(other=>other.image_url===p.image_url)===i) : photos;
  const [index,setIndex]=useState(0);
  const hero=useRef<HTMLElement>(null);
  const journey=useRef<HTMLDivElement>(null);
  const strip=useRef<HTMLDivElement>(null);
  const reduce=useReducedMotion();
  const {scrollYProgress}=useScroll({target:hero,offset:['start start','end start']});
  const y=useTransform(scrollYProgress,[0,1],['0%','10%']);
  const linked=slug==='skating'||slug==='theatre';
  const {scrollYProgress:progress}=useScroll({target:linked?strip:journey,offset:linked?['start 52%','end 52%']:['start 75%','end 55%']});
  useEffect(()=>{
    const row=strip.current;
    if(!row||row.scrollWidth<=row.clientWidth)return;
    const step=row.children[index];
    if(step)row.scrollBy({left:step.getBoundingClientRect().left-row.getBoundingClientRect().left,behavior:reduce?'instant':'smooth'});
  },[index,reduce]);
  useMotionValueEvent(progress,'change',value=>{
    if(!reduce&&stages.length)setIndex(Math.min(stages.length-1,Math.floor(value*stages.length)));
  });
  function jump(id:string){
    const section=document.getElementById(id);
    section?.focus({preventScroll:true});
    section?.scrollIntoView({behavior:reduce?'instant':'smooth'});
  }
  const art=['music','dance','theatre'].includes(slug);
  const activity=<div className="pg-play"><span className="pg-label">{name}{wording("_interactive_practice")}</span>
    <Heading>{read('activity')||name}</Heading>
    <Activity cues={read('cues').split('\n')} scene={read('scene').split('|')} slug={slug} active={index} stages={stages} choose={setIndex}/>
  </div>;
  return <MotionConfig reducedMotion="user"><main className={'pg pg-'+slug+' pg-'+layouts[slug]}><SiteLayout name="ProgrammePage">
    <section ref={hero} className="pg-cover">
      {first&&<motion.figure style={{y:reduce?0:y}}><MediaImage fetchPriority="high" url={first.image_url} alt={first.title} useFallback={false}/></motion.figure>}
      <div className="pg-wrap">
        <Breadcrumbs title={name} parent={parent}/>
        <div className="pg-intro"><span className="pg-label">{name}{wording("programme")}</span>
          <h1>{(read('headline')||name).split(/(?<=\.)\s+/).map((line,i)=>
            <motion.span key={i} initial={reduce?false:{x:-24,opacity:.25}} animate={{x:0,opacity:1}} transition={{duration:.42,delay:i*.1}}>
              {line.split(' ').map((word,j)=><span key={j}>{Array.from(word).map((letter,k)=><i key={k} style={{animationDelay:(k+j*4+i*5)*.018+'s'}}>{letter}</i>)} </span>)}
            </motion.span>)}</h1>
          <p>{read('intro')}</p><div className="pg-actions"><button onClick={()=>jump('pg-book')}>{wording("book_a_free_demo")}<ArrowUpRight/></button>
          <button onClick={()=>jump('pg-lab')}>{wording("try_the_activity")}<ArrowDown/></button></div>
        </div>
      </div>
      {first?.photo_credit&&<figure className="pg-attribution"><Credit photo={first}/></figure>}
    </section>
    <section className="pg-wrap pg-about">
      <div><span className="pg-label">{wording("programme_overview")}</span><Heading>{read('title')}</Heading>
        <p>{read('description')||sport.description}</p><p>{sport.age_groups}</p></div>
      {secondary&&<figure><motion.div initial={reduce?false:{clipPath:'inset(0 95% 0 0)'}} whileInView={{clipPath:'inset(0 0% 0 0)'}} transition={{duration:.55}} viewport={{once:true}}>
        <MediaImage loading="lazy" url={secondary.image_url} alt={secondary.title} useFallback={false}/></motion.div><Credit photo={secondary}/></figure>}
    </section>
    <section className="pg-dark pg-skills"><div className="pg-wrap">
      <span className="pg-label">{name}{wording("_training_objectives")}</span>
      <Heading>{slug==='cricket'?wording("training_areas"):wording("skills_you_will_develop")}</Heading>
      <ol>{skills.map((skill,i)=><motion.li key={i} initial={reduce?false:{x:-12,opacity:.45}} whileInView={{x:0,opacity:1}} viewport={{once:true}} transition={{delay:i*.04}}>
        <small>0{i+1}</small><div>{skill.split(': ')[0]}{skill.includes(': ')&&<p>{skill.split(': ')[1]}</p>}</div></motion.li>)}</ol>
    </div></section>
    <section className={'pg-wrap pg-journey '+(linked?'pg-linked':'')}>
      <div ref={journey}><span className="pg-label">{wording("training_stages")}</span><Heading>{wording("the_learning_journey")}</Heading>
        {linked&&<div className="pg-progress" aria-hidden>
          {slug==='skating'&&<svg viewBox="0 0 120 55"><rect x="4" y="4" width="112" height="47" rx="23" fill="none" stroke="#777" strokeWidth="5"/>
            <motion.rect x="4" y="4" width="112" height="47" rx="23" fill="none" stroke="#ff3541" strokeWidth="5" animate={{pathLength:(index+1)/(stages.length||1)}}/></svg>}
          <span>{slug==='theatre'?read('cues').split('\n')[index]:stages[index]?.[0]}</span>
        </div>}
        <div className="pg-path" ref={strip}>{stages.map(([label,tip],i)=><button aria-pressed={index===i} key={i} onClick={()=>setIndex(i)}>
          <span>0{i+1} <ArrowUpRight/></span><strong>{label}</strong><p>{tip}</p></button>)}</div>
      </div>
      {linked&&<div className="pg-dark" id="pg-lab" tabIndex={-1}>{activity}</div>}
    </section>
    {!linked&&<section className="pg-dark" id="pg-lab" tabIndex={-1}><div className="pg-wrap">{activity}</div></section>}
    <section className="pg-wrap pg-session">
      <div><span className="pg-label">{wording("coaching_approach")}</span><Heading>{art?wording("inside_rehearsal"):wording("inside_training")}</Heading><p>{read('methodology')||sport.methodology}</p></div>
      <div><span className="pg-label">{wording("example_session")}</span><p>{read('practice')}</p></div>
    </section>
    <section className="pg-dark pg-beyond"><div className="pg-wrap"><span className="pg-label">{wording("beyond")}{name}</span>
      <motion.h2 initial={reduce?false:{scale:.86}} whileInView={{scale:1}} transition={{duration:.65}}>{read('beyond')}</motion.h2>
      <p>{read('benefits')||sport.benefits}</p></div></section>
    <Gallery photos={slug==='football' && original && gallery.includes(original)
      ? [original,...gallery.filter(photo=>photo!==original)] : gallery}/>
    <section className="pg-wrap pg-faq"><Heading>{wording("frequently_asked_questions")}</Heading>
      <div>{[read('faq'),read('question'),read('demo')].filter(Boolean).map((row,i)=>{
        const [q,a]=row.split('|');
        return a&&<details key={i}><summary>{q}<Plus/></summary><p>{a}</p></details>
      })}</div>
    </section>
    <section className="pg-dark" id="pg-book" tabIndex={-1}><div className="pg-wrap pg-booking">
      <div><span className="pg-label">{wording("free_demo")}</span><Heading>{'Try '+name+'.'}</Heading><p>{read('intro')}</p></div>{form}
    </div></section>
    <section className="pg-wrap pg-related"><span className="pg-label">{wording("related_programmes")}</span>
      <div>{related.map(s=><Link key={s.slug} to={'/sports/'+s.slug}>{s.name}<ArrowUpRight/></Link>)}</div>
    </section>
  </SiteLayout></main></MotionConfig>
}
