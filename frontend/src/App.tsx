import {useWording, SiteLayout, useDestination} from './SiteLayout';
import {SiteMenu, PageLayout} from './SiteLayout';
import {ProgrammePage} from './ProgrammePage';
import ChessPage from './ChessPage';
import {MediaImage} from './MediaImage';
import {useEffect,useRef,useState,type ReactNode} from 'react';import {Link,NavLink,Navigate,Route,Routes,useLocation,useParams} from 'react-router-dom';import {useQuery} from '@tanstack/react-query';import {motion,useReducedMotion} from 'framer-motion';import {gsap} from 'gsap';import {ArrowUpRight,ArrowRight,ArrowDown,ChevronDown,ChevronRight,Menu,X,Play,Pause,MapPin,Phone,Mail,Instagram,Facebook,CheckCircle2} from 'lucide-react';import {useForm} from 'react-hook-form';import {z} from 'zod';import {zodResolver} from '@hookform/resolvers/zod';import {api,get,message,asset,csrf,isPreview,useShopEnabled,useSchoolProgrammesEnabled} from './api';import {categoryPath,defaultSettings,contentDefaults,type Category,type Sport,type Settings} from './data';import Admin from './Admin';
import {Cart, ListingDetail, Listings} from './Marketplace';
import {AcademyAbout} from './Academy';
import {AcademyAchievements} from './Achievements';
import {SportsMosaic} from './SportsMosaic';
import {ProgrammeImage} from './ProgrammeImage';
import {ScrollChrome} from './ScrollMotion';
import {HomepageStory} from './HomepageStory';
import {Breadcrumbs, PageMetadata} from './PageMetadata';
import {EventsPage} from './EventInvitations';
export function useCategories(){return useQuery({queryKey:['categories'],queryFn:()=>get<Category[]>('/sports/categories')});}
function useSettings(){return useQuery({queryKey:['settings'],queryFn:()=>get<Settings>('/settings')}).data||defaultSettings;}
function useContent(){const q=useQuery({queryKey:['content'],queryFn:()=>get<Record<string,string>>('/content/all')});const content = {...contentDefaults,...q.data};
  return content;}
function Brand(){
  const destination = useDestination();
  const wording = useWording("App_Brand");
const s=useSettings();return <Link to={destination("Brand_home")} className="brand" aria-label={wording("inventive_sports_home")}>{s.logo_url ? <MediaImage url={s.logo_url} useFallback={false} alt={wording("inventive_sports")}/> : <span>{wording("inventive_sports")}</span>}</Link>}
const programmeOrder = ['chess','badminton','football','cricket','basketball','skating','swimming','dance','music','theatre'];
function Navbar() {
  const destination = useDestination();
  const wording = useWording("App_Navbar");


  const {data} = useCategories();
  const categories = data || [];
  const [open, setOpen] = useState(false);
  const [nested, setNested] = useState<number | null>(null);
  const [mobile, setMobile] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const lastTrigger = useRef<HTMLButtonElement>(null);
  const loc = useLocation();
  const close = () => { setOpen(false); setNested(null); setMobile(false); };
  useEffect(close, [loc.pathname, loc.hash]);
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && ref.current?.contains(document.activeElement)) {
        close();
        lastTrigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', key);
    };
  }, []);

  const sportsActive = /^\/(sports|category)(\/|$)/.test(loc.pathname);
  return <header ref={ref} className="nav solid">
    <div className="nav-inner">
      <Brand/>
      <button className="mobile-toggle icon-btn" aria-label={mobile ? wording("close_navigation") : wording("open_navigation")}
        aria-controls="site-nav" aria-expanded={mobile} onClick={e => {
          lastTrigger.current = e.currentTarget;
          if (mobile) close(); else setMobile(true);
        }}>{mobile ? <X/> : <Menu/>}</button>
      <nav id="site-nav" aria-label={wording("main_navigation")} className={mobile ? 'links mobile-open' : 'links'}
        onBlur={e => { if (!ref.current?.contains(e.relatedTarget as Node)) close(); }}>
        <SiteMenu name="Navigation" sports={menuLabel => <div className="sport-menu">
          <button type="button" className={sportsActive ? 'active' : ''} aria-expanded={open}
            onClick={e => {
              if (!mobile) lastTrigger.current = e.currentTarget;
              setOpen(!open);
              setNested(null);
            }}>{menuLabel} <ChevronDown size={14}/></button>
          {open && <div className="dropdown">{categories.map(c => <div key={c.id} className="category-menu">
            <button type="button" aria-expanded={nested === c.id} onClick={() => setNested(nested === c.id ? null : c.id)}>
              {c.name}<ChevronRight size={16}/>
            </button>
            {nested === c.id && <div className="submenu">
              <NavLink to={categoryPath(c.slug)}>{wording("explore")}{c.name}</NavLink>
              {c.sports.map(s => <NavLink key={s.id} to={`/sports/${s.slug}`}>{s.name}</NavLink>)}
            </div>}
          </div>)}</div>}
        </div>}/>
        <Link className="button nav-mobile-cta" to={destination("Navbar_book_demo")}>{wording("book_a_demo")}<ArrowUpRight size={15}/></Link>
      </nav>
      <Link className="button nav-cta" to={destination("Navbar_book_demo")}>{wording("book_a_demo")}<ArrowUpRight size={15}/></Link>
    </div>
  </header>;
}
const schema=z.object({full_name:z.string().trim().min(2,'Enter your name').max(100),school_name:z.string().trim().max(150),contact_number:z.string().trim().regex(/^\+?[0-9\s()-]{7,20}$/,'Enter a valid phone number'),email:z.string().email('Enter a valid email address').max(150),sport_id:z.string(),message:z.string().trim().max(2000),enquiry_topic:z.string().trim().max(100).optional(),year_groups:z.string().trim().max(100).optional(),participants:z.string().trim().max(30).optional(),consent:z.boolean().refine(v=>v,'Consent is required')});type FormValues=z.infer<typeof schema>;
function EnquiryForm({kind='demo-bookings',sport='',compact=false}:{kind?:string;sport?:string;compact?:boolean}){
  const destination = useDestination();
  const wording = useWording("App_EnquiryForm");
const schoolEnabled=useSchoolProgrammesEnabled();const cats=useCategories();const options=cats.data;const demo=kind==='demo-bookings',school=kind==='school-enquiries';const [success,setSuccess]=useState(''),[failure,setFailure]=useState('');const lock=useRef(false);const {register,handleSubmit,formState:{errors,isSubmitting},reset,setError,setValue}=useForm<FormValues>({resolver:zodResolver(schema),defaultValues:{full_name:'',school_name:'',email:'',contact_number:'',sport_id:sport,message:'',consent:false}});useEffect(()=>{if(sport)setValue('sport_id',sport)},[sport,setValue,cats.data]);const submit=handleSubmit(async v=>{if(lock.current)return;if((demo||school)&&!v.school_name.trim()){setError('school_name',{message:'Enter school name'});return}if(demo&&!v.sport_id){setError('sport_id',{message:'Select a programme'});return}if(!demo&&!v.message.trim()){setError('message',{message:'Enter your enquiry'});return}const {enquiry_topic,year_groups,participants,...fields}=v;
const details=[enquiry_topic&&`Enquiry type: ${enquiry_topic}`,year_groups&&`Year groups: ${year_groups}`,
  participants&&`Estimated participants: ${participants}`,fields.message].filter(Boolean).join('\n');
if(details.length>2000){setError('message',{message:'Please shorten your message including the enquiry details.'});return;}
lock.current=true;setFailure('');setSuccess('');try{await csrf();const {data}=await api.post(`/${kind}`,{...fields,message:details,sport_id:v.sport_id?Number(v.sport_id):null});setSuccess(data.data?.booking_reference?`Request received. Reference: ${data.data.booking_reference}`:'Your enquiry has been received.');reset();}catch(e){setFailure(message(e))}finally{lock.current=false}});return <form className={`enquiry ${compact?'glass':''}`} onSubmit={submit} noValidate><div className="form-kicker" hidden={compact}><span className="live-dot"/> {demo?wording("take_the_first_step"):wording("let_s_connect")}</div><h2>{demo?wording("book_a_free_demo"):school?wording("school_enquiry"):wording("send_an_enquiry")}</h2><p className="muted" hidden={compact}>{demo?wording("find_the_right_programme_for_you"):wording("tell_us_how_we_can_help")}</p><div className={compact?'form-row':'form-stack'}><label><span className="booking-label">{wording("full_name")}</span><input aria-invalid={!!errors.full_name} autoComplete="name" placeholder={wording("your_name")} {...register('full_name')}/><small>{errors.full_name?.message}</small></label>{(demo||school)&&<label><span className="booking-label">{wording("school_name")}</span><input aria-invalid={!!errors.school_name} autoComplete="organization" placeholder={wording("school_institution")} {...register('school_name')}/><small>{errors.school_name?.message}</small></label>}</div><div className="form-row"><label><span className="booking-label">{wording("contact_number")}</span><input aria-invalid={!!errors.contact_number} type="tel" autoComplete="tel" placeholder="+91" {...register('contact_number')}/><small>{errors.contact_number?.message}</small></label><label><span className="booking-label">{wording("email_id")}</span><input aria-invalid={!!errors.email} type="email" autoComplete="email" placeholder={wording("you_example_com")} {...register('email')}/><small>{errors.email?.message}</small></label></div>{demo?<label><span className="booking-label">{wording("sports_programme")}</span><select aria-invalid={!!errors.sport_id} {...register('sport_id')} disabled={!options}><option value="">{options?wording("choose_your_programme"):cats.isPending?wording("loading_programmes"):wording("programmes_unavailable")}</option>{options?.map(c=><optgroup key={c.id} label={c.name}>{c.sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}</select><small>{errors.sport_id?.message}</small></label>: <>
<label>{school?wording("partnership_focus"):wording("enquiry_type")}<select {...register('enquiry_topic')} defaultValue="">
<option value="">{wording("select_an_option")}</option>{(school?[wording("sports_and_physical_education"),wording("performing_arts"),wording("mixed_programme")]:[wording("programme_enquiry"),...(schoolEnabled?[wording("school_partnership")]:[]),wording("recruitment"),wording("general_enquiry")]).map(topic=><option key={topic}>{topic}</option>)}
</select></label>
{school&&<div className="form-row"><label>{wording("year_groups")}<input maxLength={100} {...register('year_groups')}/></label><label>{wording("estimated_participants")}<input inputMode="numeric" maxLength={30} {...register('participants')}/></label></div>}
<label>{school?wording("goals_facilities_and_preferred_schedule"):wording("message")}<textarea rows={4} {...register('message')}/><small>{errors.message?.message}</small></label>
</>}<label className="check"><input type="checkbox" {...register('consent')}/><span>{wording("i_agree_to_be_contacted_about_my_request_and_hav")}<Link to={destination("EnquiryForm_privacy_policy")}>{wording("privacy_notice")}</Link>.</span></label><small className="error">{errors.consent?.message}</small><button className="button full" type="submit" disabled={isPreview||isSubmitting||(demo&&!options)}>{isSubmitting?wording("submitting"):demo?wording("book_my_demo"):wording("send_enquiry")}<ArrowRight size={18}/></button>{isPreview&&<p className="muted">{wording("submissions_require_the_connected_website")}</p>}{success&&<div role="status" className="success"><CheckCircle2 size={18}/>{success}</div>}{failure&&<div role="alert" className="error">{failure}</div>}</form>}
function scrollToSection(event: React.MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  target.focus({preventScroll: true});
  target.scrollIntoView({block: 'start'});
}
const heroSportScenes = [
  {end: 6, name: 'Football'},
  {end: 11, name: 'Skating'},
  {end: 16.5, name: 'Basketball'},
  {end: 22, name: 'Chess'},
  {end: 28, name: 'Swimming'},
  {end: 33.25, name: 'Cricket'},
];

function Hero() {
  const destination = useDestination();
  const wording = useWording("App_Hero");

  const video = useRef<HTMLVideoElement>(null);
  const hero = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const [sportName, setSportName] = useState(heroSportScenes[0].name);
  const settings = useSettings();
  const content = useContent();
  const showReviewVideo = import.meta.env.DEV
    && (!settings.hero_video || /\/videos\/hero\.mp4$/.test(settings.hero_video));
  const reviewVideo = '/videos/inventive-sports-hero-review';
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(min-width: 901px) and (prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
      if (!hero.current || navigator.hardwareConcurrency < 6) return;
      const scrollTrigger = {trigger: hero.current, start: 'top top', end: 'bottom top', scrub: true};
      gsap.to(video.current, {yPercent: 14, scale: 1.08, ease: 'none', scrollTrigger});
      gsap.to('.hero-scroll-content', {y: 30, opacity: .2, ease: 'none', scrollTrigger});
    }, hero);
    return () => media.revert();
  }, []);
  useEffect(() => {
    if (reduce) {
      video.current?.pause();
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo('.hero-line', {opacity: 0, y: 24}, {opacity: 1, y: 0, duration: .7, stagger: .12, ease: 'power2.out'});
    }, hero);
    return () => ctx.revert();
  }, [reduce]);
  return <section className="hero" ref={hero}>
    <div className="hero-grid container">
      <div className="hero-stage">
        <video key={showReviewVideo ? reviewVideo : settings.hero_video} ref={video} autoPlay={!reduce} muted loop playsInline
          poster={showReviewVideo ? reviewVideo + '.jpg' : asset(settings.hero_poster || settings.fallback_image)}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onTimeUpdate={showReviewVideo ? event => {
            const time = event.currentTarget.currentTime;
            const scene = heroSportScenes.find(scene => time < scene.end);
            if (scene) setSportName(scene.name);
          } : undefined}
          src={showReviewVideo ? undefined : asset(settings.hero_video)}>
          {showReviewVideo && <>
            <source src={reviewVideo + '.webm'} type="video/webm"/>
            <source src={reviewVideo + '.mp4'} type="video/mp4"/>
          </>}
        </video>
        <div className="hero-shade"/>
        {showReviewVideo && <span className="hero-sport-name">{wording("scene_"+sportName)}</span>}
        <div className="hero-copy hero-scroll-content">
          <div className="eyebrow hero-line"><span/>{content.hero_eyebrow || 'TRAIN. PERFORM. EXCEL.'}</div>
          <h1>{content.hero_title.split('\n').map((line, index) =>
            <span key={index} className={`hero-line ${index === 1 ? 'accent' : ''}`}>{line}</span>
          )}</h1>
          <p className="hero-line">{content.hero_description}</p>
          <div className="actions hero-line">
            <Link to={destination("Hero_sports_indoor")} className="button">{content.hero_programmes_cta || 'Explore Our Programmes'} <ArrowUpRight size={18}/></Link>
            <a href="#demo-booking" className="button outline" onClick={scrollToSection}>{content.hero_demo_cta || 'Book a Free Demo'}</a>
          </div>
        </div>
        <button className="video-control icon-btn" aria-label={playing ? wording("pause_background_video") : wording("play_background_video")}
          onClick={async () => {
            if (!video.current) return;
            if (playing) video.current.pause();
            else await video.current.play().catch(() => setPlaying(false));
          }}>{playing ? <Pause size={18}/> : <Play size={18}/>}</button>
      </div>
      <div id="demo-booking" tabIndex={-1}><div className="hero-booking-float"><EnquiryForm compact/></div></div>
    </div>
    <a href="#academy-achievements" onClick={scrollToSection} className="hero-scroll-indicator">{wording("scroll_to_explore")}<ArrowDown size={17} aria-hidden="true"/>
    </a>
  </section>;
}
function CTA(){
  const destination = useDestination();
  const wording = useWording("App_CTA");
return <div className="cta"><div><div className="eyebrow">{wording("your_next_move")}</div><h2>{wording("ready_to_get_in_the_game")}</h2></div><Link className="button white" to={destination("CTA_book_demo")}>{wording("book_a_free_demo")}<ArrowUpRight/></Link></div>}
type GalleryImage={id:number;title:string;image_url:string;category:string;media_type?:'image'|'video';show_on_about?:boolean};function useGallery(){return useQuery({queryKey:['gallery'],queryFn:()=>get<GalleryImage[]>('/gallery')});}
function Gallery() {
  const wording = useWording("App_Gallery");

  const {data, isPending, isError, error} = useGallery();
  const images: GalleryImage[] = data || [];
  const [filter, setFilter] = useState('All');
  const [active, setActive] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const thumbnail = useRef<HTMLButtonElement>(null);
  const shown = images.filter(item => filter === 'All' || item.category === filter);
  const current = active === null ? undefined : shown[active];

  function close() {
    setActive(null);
    setZoom(false);
    thumbnail.current?.focus();
  }

  function step(direction: number) {
    setActive(index => index === null || !shown.length ? index : (index + direction + shown.length) % shown.length);
    setZoom(false);
  }

  useEffect(() => {
    if (!current) return;
    closeButton.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.target instanceof HTMLVideoElement) return;
      if (event.key === 'ArrowRight') step(1);
      if (event.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [current, shown.length]);

  return <>
    <div className="filters">{['All','Indoor Games','Outdoor Games','Performing Arts','Training Sessions','Tournaments',
      'School Activities','Academy Events','Student Achievements',...(images.some(item => item.category === 'Events') ? ['Events'] : [])].map(category =>
      <button key={category} aria-pressed={filter === category} className={filter === category ? 'selected' : ''}
        onClick={() => {setFilter(category);setActive(null);}}>{wording("filter_"+category.replaceAll(" ","_"))}</button>)}</div>
    <div className="gallery-grid">{shown.map((item, index) =>
      <button key={item.id} onClick={event => {thumbnail.current = event.currentTarget;setActive(index);setZoom(false);}}>
        {item.media_type === 'video' ? <div className="gallery-video-thumb"><Play aria-hidden="true"/>{wording("play_video")}</div>
          : <MediaImage loading="lazy" url={item.image_url} alt={item.title}/>}
        <span>{item.title} <ArrowUpRight size={17}/></span>
      </button>)}</div>
    {isPending && <p className="muted" role="status">{wording("loading_gallery_media")}</p>}
    {isError && <p className="error" role="alert">{message(error)}</p>}
    {data && !shown.length && <p className="muted">{wording("no_published_media_in_this_category")}</p>}
    {current && <div className="lightbox" role="dialog" aria-modal="true" aria-label={current.title} onClick={close}>
      <button ref={closeButton} className="close-light" aria-label={wording("close")} onClick={close}><X/></button>
      <button aria-label={wording("previous_media")} onClick={event => {event.stopPropagation();step(-1);}}>‹</button>
      {current.media_type === 'video'
        ? <video key={current.id} src={asset(current.image_url)} aria-label={current.title} controls playsInline preload="metadata" onClick={event => event.stopPropagation()}/>
        : <MediaImage style={{transform: zoom ? 'scale(1.35)' : 'none'}} url={current.image_url} alt={current.title}
            onClick={event => {event.stopPropagation();setZoom(!zoom);}}/>}
      <button aria-label={wording("next_media")} onClick={event => {event.stopPropagation();step(1);}}>›</button>
    </div>}
  </>;
}

function Questions({items}: {items: [string, string][]}) {
  return <div className="faq-list">{items.map(([question, answer]) =>
    <details key={question}><summary>{question}<ChevronDown/></summary><p>{answer}</p></details>)}</div>;
}
function Home() {
  const destination = useDestination();
  const wording = useWording("App_Home");

  const settings = useSettings();
  const copy = useContent();

  return <main><SiteLayout name="Home">
    <Hero/>
    <AcademyAchievements/>
    <HomepageStory settings={settings} copy={copy}/>
    <div className="cta"><div><h2>{wording("start_your_journey")}</h2><p>{copy.home_journey}</p></div>
      <Link className="button white" to={destination("Home_book_demo")}>{wording("book_a_free_demo")}<ArrowUpRight/></Link>
    </div>
  </SiteLayout></main>;
}
function Page({title,kicker,children,parent,intro}:{title:string;kicker:string;children:ReactNode;parent?:{title:string;href:string};intro?:string}) {
  return <main className="page"><header className="page-head container">
    <Breadcrumbs title={title} parent={parent}/><div className="eyebrow"><span/>{kicker}</div><h1>{title}</h1><div className="red-rule"/>
    {intro && <p className="lead page-intro">{intro}</p>}
  </header>{children}</main>;
}
function About() {
  const {address} = useSettings();
  return <AcademyAbout address={address}/>;
}
function CategoryPage({category}: {category?: string}) {
  const destination = useDestination();
  const wording = useWording("App_CategoryPage");

  const {slug} = useParams();
  const {data} = useCategories();
  const group = data?.find(item => item.slug === (category || slug));
  if (!group) return <Page title={data ? wording("programme_not_found") : wording("loading_programmes")} kicker={wording("sports")}><Link to={destination("CategoryPage_home")}>{wording("return_home")}</Link></Page>;
  if (!category && categoryPath(group.slug) !== `/category/${group.slug}`) return <Navigate replace to={categoryPath(group.slug)}/>;
  return <Page title={group.name} kicker={wording("our_programmes")} intro={group.description}><SiteLayout name="CategoryPage">
    <section className="container">{group.image_url && <MediaImage className="detail-image programme-detail-image" url={group.image_url} alt={group.name}/>}<SportsMosaic sports={group.sports}/></section>
    <CTA/>
  </SiteLayout></Page>;
}
function SportPage() {
  const destination = useDestination();
  const wording = useWording("App_SportPage");

  const {slug} = useParams();
  const {data: categories}=useCategories();
  const copy = useContent();
  const q = useQuery({queryKey: ['sport',slug], queryFn: () => get<Sport>(`/sports/${slug}`), enabled: !!slug});
  const sport = q.data;
  if (!sport) return <Page title={q.isPending ? wording("loading") : wording("programme_not_found")} kicker={wording("sports")}><div className="container"><Link to={destination("SportPage_home")}>{wording("return_home")}</Link></div></Page>;
  const group = (categories || []).find(item => item.sports.some(member => member.slug === sport.slug));
  if (sport.slug === 'chess') return <ChessPage sport={sport} copy={copy}
    parent={group ? {title:group.name, href:categoryPath(group.slug)} : undefined}
    form={<EnquiryForm sport={String(sport.id)}/>}/>;
  if (["badminton","football","cricket","basketball","skating","dance","music","theatre"].includes(sport.slug)) {
    const choices = [...(group?.sports || []), ...(categories || []).flatMap(category => category.sports)];
    const related = choices.filter((item,i) => item.slug !== sport.slug && choices.findIndex(other => other.slug===item.slug)===i).slice(0,3);
    return <ProgrammePage key={sport.slug} sport={sport} copy={copy} related={related}
      parent={group ? {title:group.name, href:categoryPath(group.slug)} : undefined}
      form={<EnquiryForm sport={String(sport.id)}/>}/>;
  }
  const skills = copy[`programme_${sport.slug}_skills`]?.split(';').map(skill => skill.trim()).filter(Boolean) || [];
  const faq = copy[`programme_${sport.slug}_faq`]?.split('|', 2);
  const practice = copy[`programme_${sport.slug}_practice`];
  return <Page title={sport.name} kicker={wording("train_perform_excel")} parent={group ? {title: group.name, href: categoryPath(group.slug)} : undefined}>
    <div className="container detail-grid programme-content"><SiteLayout name="SportPageColumns">
      <div><SiteLayout name="SportPage">
        {sport.image_url && <ProgrammeImage className="detail-image programme-detail-image" sport={sport}/>}
        <section><h2>{wording("programme_overview")}</h2><p className="lead">{copy[`programme_${sport.slug}_description`] || sport.description}</p></section>
        {!!skills.length && <section><h2>{wording("skills_and_training_objectives")}</h2><ul>{skills.map(skill => <li key={skill}>{skill}</li>)}</ul></section>}
        <section><h2>{wording("coaching_approach")}</h2><p>{copy[`programme_${sport.slug}_methodology`] || sport.methodology}</p></section>
        {practice && <section><h2>{wording("practice_example")}</h2><p>{practice}</p></section>}
        <section><h2>{wording("what_students_develop")}</h2><p>{copy[`programme_${sport.slug}_benefits`] || sport.benefits}</p></section>
        {sport.age_groups && <p>{wording("age_groups")}{sport.age_groups}</p>}
        {faq?.length === 2 && <section><h2>{sport.name}{wording("faqs")}</h2><Questions items={[[faq[0], faq[1]]]}/></section>}
      </SiteLayout></div>
      <EnquiryForm sport={String(sport.id)}/>
    </SiteLayout></div>
  </Page>;
}
function Schools() {
  const wording = useWording("App_Schools");

  const settings = useSettings();
  const copy = useContent();
  return <Page title={wording("school_programmes")} kicker={wording("education_partnerships")} intro={copy.school_intro || copy.school}>
    <div className="container detail-grid programme-content"><SiteLayout name="SchoolsColumns">
      <div><SiteLayout name="Schools">
        <MediaImage className="detail-image programme-detail-image" url={settings.school_programmes_image} alt={wording("students_displaying_artwork_during_an_academy_ac")} loading="lazy"/>
        <section><h2>{wording("sports_and_physical_education")}</h2><p>{copy.school_sport}</p></section>
        <section><h2>{wording("performing_arts_and_participation")}</h2><p>{copy.school_arts}</p></section>
        <section><h2>{wording("plan_a_partnership_for_your_school")}</h2><p>{copy.school_planning}</p></section>
      </SiteLayout></div>
      <EnquiryForm kind="school-enquiries"/>
    </SiteLayout></div>
  </Page>;
}
function Contact() {
  const destination = useDestination();
  const wording = useWording("App_Contact");

  const schoolEnabled = useSchoolProgrammesEnabled();
  const settings = useSettings();
  const copy = useContent();
  const address = encodeURIComponent(settings.address);
  return <Page title={wording("contact")} kicker={wording("get_in_touch")} intro={copy.contact_intro}>
    <div className="container detail-grid programme-content"><SiteLayout name="ContactColumns">
      <div className="contact-list"><SiteLayout name="Contact">
        <a href={`tel:${settings.phone.replace(/\s/g,'')}`}><Phone/> {settings.phone}</a>
        <a href={`mailto:${settings.email}`}><Mail/> {settings.email}</a>
        <a href={`https://www.google.com/maps/search/?api=1&query=${address}`} target="_blank" rel="noreferrer"><MapPin/> {settings.address}</a>
        <a className="button outline" href={`https://wa.me/${settings.phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer">{wording("whatsapp_the_academy")}<ArrowUpRight/></a>
        {!isPreview && <iframe title={wording("academy_location")} loading="lazy" src={`https://maps.google.com/maps?q=${address}&output=embed`}/>}
        <section><h2>{wording("which_enquiry_should_i_use")}</h2><Questions items={[
          [wording("how_do_i_ask_about_a_programme"), wording("choose_programme_enquiry_in_the_form_or_request")],
          ...(schoolEnabled ? [[wording("how_can_my_school_get_in_touch"), wording("the_school_programmes_page_has_a_dedicated_partn")] as [string,string]] : []),
          [wording("where_do_recruitment_enquiries_go"), `The academy lists ${settings.email} for recruitment enquiries.`],
        ]}/>{schoolEnabled && <Link className="text-link spaced" to={destination("Contact_school_programmes")}>{wording("school_partnership_enquiries")}<ArrowRight/></Link>}</section>
      </SiteLayout></div>
      <EnquiryForm kind="contact-enquiries"/>
    </SiteLayout></div>
  </Page>;
}
function Footer(){
  const destination = useDestination();
  const wording = useWording("App_Footer");
const s=useSettings();const {data:categories}=useCategories();return <footer><div className="container footer-grid"><SiteLayout name="Footer"><div><Brand/><p>{wording("sports_arts_and_a_lifelong_love_of_learning")}</p></div><div><h3>{wording("explore")}</h3><SiteMenu name="FooterLinks"/></div><div><h3>{wording("programmes")}</h3>{(categories||[]).map(c=><Link key={c.id} to={categoryPath(c.slug)}>{c.name}</Link>)}</div><div><h3>{wording("contact")}</h3><a href={`tel:${s.phone.replace(/\s/g,'')}`}>{s.phone}</a><a href={`mailto:${s.email}`}>{s.email}</a><span>{s.address}</span><div className="social">{s.instagram&&<a href={s.instagram} aria-label={wording("follow_us_on_instagram")}><Instagram size={18}/>{wording("follow_us_on_instagram_2")}</a>}{s.facebook&&<a href={s.facebook} aria-label={wording("facebook")}><Facebook/></a>}</div></div></SiteLayout></div><div className="container foot-bottom"><SiteLayout name="FooterBottom"><span>© {new Date().getFullYear()}{wording("inventive_sports")}</span><span><SiteMenu name="LegalLinks"/></span><a href={destination("Footer_https_firstzonemarketing_com")} target="_blank" rel="noopener noreferrer">{wording("designed_developed_by_first_zone_marketing")}</a></SiteLayout></div></footer>}
function Legal({privacy}: {privacy: boolean}) {
  const wording = useWording("App_Legal");

  const settings = useSettings();
  return <Page title={privacy ? wording("privacy_policy") : wording("terms_and_conditions")} kicker={wording("website_information")}>
    <div className="container legal programme-content">
      {privacy ? <SiteLayout name="Privacy">
        <section><h2>{wording("information_you_provide")}</h2><p>{wording("we_collect_the_contact_details_programme_interes")}</p></section>
        <section><h2>{wording("access_and_corrections")}</h2><p>{wording("use_the_academy_contact_below_to_ask_about_infor")}</p></section>
      </SiteLayout> : <SiteLayout name="Terms">
        <section><h2>{wording("programme_and_event_availability")}</h2><p>{wording("enquiries_and_demo_requests_are_subject_to_confi")}</p></section>
        <section><h2>{wording("product_enquiries")}</h2><p>{wording("a_product_enquiry_is_a_request_for_the_academy_t")}</p></section>
      </SiteLayout>}
      <p>{wording("questions")}<a href={`mailto:${settings.email}`}>{settings.email}</a></p>
    </div>
  </Page>;
}

function GalleryPage() {
  const wording = useWording("App_GalleryPage");

  const copy = useContent();
  const settings = useSettings();
  return <Page title={wording("academy_gallery")} kicker={wording("photographs_and_video")} intro={copy.gallery_intro}>
    <section className="container"><SiteLayout name="GalleryPage"><Gallery/>
      {settings.instagram && <a className="text-link spaced" href={settings.instagram} target="_blank" rel="noreferrer"><Instagram size={18}/>{wording("follow_us_on_instagram")}</a>}
    </SiteLayout></section>
  </Page>;
}

function DemoPage() {
  const wording = useWording("App_DemoPage");

  const copy = useContent();
  return <Page title={wording("book_a_free_demo")} kicker={wording("introductory_sessions")} intro={copy.demo_intro}>
    <div className="container narrow"><SiteLayout name="DemoPage"><EnquiryForm/></SiteLayout></div>
  </Page>;
}
export default function App() {
  const destination = useDestination();
  const wording = useWording("App_App");

  const location = useLocation();
  const reduce = useReducedMotion();
  const shopEnabled = useShopEnabled();
  const schoolEnabled = useSchoolProgrammesEnabled();
  const settings = useSettings();
  const copy = useContent();
  const metadata = <PageMetadata copy={copy} logo={asset(settings.logo_url)} favicon={asset(settings.favicon_url)} appleTouchIcon={asset(settings.apple_touch_icon)} shopEnabled={shopEnabled} schoolEnabled={schoolEnabled}/>;

  if (location.pathname.startsWith('/admin')) return <>{metadata}<Admin/></>;
  return <>
    {metadata}<a className="skip" href="#main" onClick={scrollToSection}>{wording("skip_to_content")}</a>
    <Navbar/><ScrollChrome/>
    <motion.div id="main" tabIndex={-1} key={location.pathname}
      initial={reduce ? false : {opacity: .82, y: 6}} animate={{opacity: 1, y: 0}} transition={{duration: .25}}>
      <PageLayout>
      <Routes>
        <Route path="/" element={<Home/>}/>
        <Route path="/about" element={<About/>}/>
        <Route path="/sports/indoor" element={<CategoryPage category="indoor-games"/>}/>
        <Route path="/sports/outdoor" element={<CategoryPage category="outdoor-games"/>}/>
        <Route path="/sports/performing-arts" element={<CategoryPage category="performing-arts"/>}/>
        <Route path="/category/:slug" element={<CategoryPage/>}/>
        <Route path="/sports/:slug" element={<SportPage/>}/>
        {schoolEnabled && <>
          <Route path="/school-programmes" element={<Schools/>}/>
          <Route path="/schools" element={<Navigate replace to="/school-programmes"/>}/>
        </>}
        <Route path="/gallery" element={<GalleryPage/>}/>
        {shopEnabled && <>
          <Route path="/shop" element={<Listings/>}/>
          <Route path="/shop/cart" element={<Cart/>}/>
          <Route path="/shop/:slug" element={<ListingDetail mode="shop"/>}/>
        </>}
        <Route path="/events" element={<EventsPage/>}/>
        <Route path="/events/:slug" element={<ListingDetail mode="events"/>}/>
        <Route path="/contact" element={<Contact/>}/>
        <Route path="/book-demo" element={<DemoPage/>}/>
        <Route path="/privacy-policy" element={<Legal key="privacy" privacy/>}/>
        <Route path="/terms-and-conditions" element={<Legal key="terms" privacy={false}/>}/>
        <Route path="/privacy" element={<Navigate replace to="/privacy-policy"/>}/>
        <Route path="/terms" element={<Navigate replace to="/terms-and-conditions"/>}/>
        <Route path="*" element={<Page title={wording("page_not_found")} kicker="404"><div className="container"><Link to={destination("App_home")}>{wording("return_home")}</Link></div></Page>}/>
      </Routes>
      </PageLayout>
    </motion.div>
    <Footer/>
  </>;
}
