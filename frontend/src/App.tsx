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
  if (content.hero_description === 'Discover your potential through professional sports coaching, performing arts and structured training programs that build confidence, discipline and excellence.') content.hero_description = contentDefaults.hero_description;
  return content;}
function Brand(){const s=useSettings();return <Link to="/" className="brand" aria-label="Inventive Sports home">{s.logo_url ? <MediaImage url={s.logo_url} useFallback={false} alt="Inventive Sports"/> : <span>Inventive Sports</span>}</Link>}
const programmeOrder = ['chess','badminton','football','cricket','basketball','skating','swimming','dance','music','theatre'];
function Navbar() {
  const shopEnabled = useShopEnabled();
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
      <button className="mobile-toggle icon-btn" aria-label={mobile ? 'Close navigation' : 'Open navigation'}
        aria-controls="site-nav" aria-expanded={mobile} onClick={e => {
          lastTrigger.current = e.currentTarget;
          if (mobile) close(); else setMobile(true);
        }}>{mobile ? <X/> : <Menu/>}</button>
      <nav id="site-nav" aria-label="Main navigation" className={mobile ? 'links mobile-open' : 'links'}
        onBlur={e => { if (!ref.current?.contains(e.relatedTarget as Node)) close(); }}>
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/about">About</NavLink>
        <div className="sport-menu">
          <button type="button" className={sportsActive ? 'active' : ''} aria-expanded={open}
            onClick={e => {
              if (!mobile) lastTrigger.current = e.currentTarget;
              setOpen(!open);
              setNested(null);
            }}>Sports <ChevronDown size={14}/></button>
          {open && <div className="dropdown">{categories.map(c => <div key={c.id} className="category-menu">
            <button type="button" aria-expanded={nested === c.id} onClick={() => setNested(nested === c.id ? null : c.id)}>
              {c.name}<ChevronRight size={16}/>
            </button>
            {nested === c.id && <div className="submenu">
              <NavLink to={categoryPath(c.slug)}>Explore {c.name}</NavLink>
              {c.sports.slice().sort((a,b) => {
                const position = (slug: string) => programmeOrder.includes(slug) ? programmeOrder.indexOf(slug) : programmeOrder.length;
                return position(a.slug) - position(b.slug);
              }).map(s => <NavLink key={s.id} to={`/sports/${s.slug}`}>{s.name}</NavLink>)}
            </div>}
          </div>)}</div>}
        </div>
        <NavLink to="/gallery">Gallery</NavLink>
        {shopEnabled&&<NavLink to="/shop">Shop</NavLink>}
        <NavLink to="/events">Events</NavLink>
        <NavLink to="/contact">Contact</NavLink>
        <Link className="button nav-mobile-cta" to="/book-demo">Book a Demo <ArrowUpRight size={15}/></Link>
      </nav>
      <Link className="button nav-cta" to="/book-demo">Book a Demo <ArrowUpRight size={15}/></Link>
    </div>
  </header>;
}
const schema=z.object({full_name:z.string().trim().min(2,'Enter your name').max(100),school_name:z.string().trim().max(150),contact_number:z.string().trim().regex(/^\+?[0-9\s()-]{7,20}$/,'Enter a valid phone number'),email:z.string().email('Enter a valid email address').max(150),sport_id:z.string(),message:z.string().trim().max(2000),enquiry_topic:z.string().trim().max(100).optional(),year_groups:z.string().trim().max(100).optional(),participants:z.string().trim().max(30).optional(),consent:z.boolean().refine(v=>v,'Consent is required')});type FormValues=z.infer<typeof schema>;
function EnquiryForm({kind='demo-bookings',sport='',compact=false}:{kind?:string;sport?:string;compact?:boolean}){const schoolEnabled=useSchoolProgrammesEnabled();const cats=useCategories();const options=cats.data;const demo=kind==='demo-bookings',school=kind==='school-enquiries';const [success,setSuccess]=useState(''),[failure,setFailure]=useState('');const lock=useRef(false);const {register,handleSubmit,formState:{errors,isSubmitting},reset,setError,setValue}=useForm<FormValues>({resolver:zodResolver(schema),defaultValues:{full_name:'',school_name:'',email:'',contact_number:'',sport_id:sport,message:'',consent:false}});useEffect(()=>{if(sport)setValue('sport_id',sport)},[sport,setValue,cats.data]);const submit=handleSubmit(async v=>{if(lock.current)return;if((demo||school)&&!v.school_name.trim()){setError('school_name',{message:'Enter school name'});return}if(demo&&!v.sport_id){setError('sport_id',{message:'Select a programme'});return}if(!demo&&!v.message.trim()){setError('message',{message:'Enter your enquiry'});return}const {enquiry_topic,year_groups,participants,...fields}=v;
const details=[enquiry_topic&&`Enquiry type: ${enquiry_topic}`,year_groups&&`Year groups: ${year_groups}`,
  participants&&`Estimated participants: ${participants}`,fields.message].filter(Boolean).join('\n');
if(details.length>2000){setError('message',{message:'Please shorten your message including the enquiry details.'});return;}
lock.current=true;setFailure('');setSuccess('');try{await csrf();const {data}=await api.post(`/${kind}`,{...fields,message:details,sport_id:v.sport_id?Number(v.sport_id):null});setSuccess(data.data?.booking_reference?`Request received. Reference: ${data.data.booking_reference}`:'Your enquiry has been received.');reset();}catch(e){setFailure(message(e))}finally{lock.current=false}});return <form className={`enquiry ${compact?'glass':''}`} onSubmit={submit} noValidate><div className="form-kicker" hidden={compact}><span className="live-dot"/> {demo?'TAKE THE FIRST STEP':'LET’S CONNECT'}</div><h2>{demo?'Book a Free Demo':school?'School Enquiry':'Send an Enquiry'}</h2><p className="muted" hidden={compact}>{demo?'Find the right programme for you.':'Tell us how we can help.'}</p><div className={compact?'form-row':'form-stack'}><label><span className="booking-label">Full name</span><input aria-invalid={!!errors.full_name} autoComplete="name" placeholder="Your name" {...register('full_name')}/><small>{errors.full_name?.message}</small></label>{(demo||school)&&<label><span className="booking-label">School name</span><input aria-invalid={!!errors.school_name} autoComplete="organization" placeholder="School / institution" {...register('school_name')}/><small>{errors.school_name?.message}</small></label>}</div><div className="form-row"><label><span className="booking-label">Contact number</span><input aria-invalid={!!errors.contact_number} type="tel" autoComplete="tel" placeholder="+91" {...register('contact_number')}/><small>{errors.contact_number?.message}</small></label><label><span className="booking-label">Email ID</span><input aria-invalid={!!errors.email} type="email" autoComplete="email" placeholder="you@example.com" {...register('email')}/><small>{errors.email?.message}</small></label></div>{demo?<label><span className="booking-label">Sports / programme</span><select aria-invalid={!!errors.sport_id} {...register('sport_id')} disabled={!options}><option value="">{options?'Choose your programme':cats.isPending?'Loading programmes…':'Programmes unavailable'}</option>{options?.map(c=><optgroup key={c.id} label={c.name}>{c.sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}</select><small>{errors.sport_id?.message}</small></label>: <>
<label>{school?'Partnership focus':'Enquiry type'}<select {...register('enquiry_topic')} defaultValue="">
<option value="">Select an option</option>{(school?['Sports and physical education','Performing arts','Mixed programme']:['Programme enquiry',...(schoolEnabled?['School partnership']:[]),'Recruitment','General enquiry']).map(topic=><option key={topic}>{topic}</option>)}
</select></label>
{school&&<div className="form-row"><label>Year groups<input maxLength={100} {...register('year_groups')}/></label><label>Estimated participants<input inputMode="numeric" maxLength={30} {...register('participants')}/></label></div>}
<label>{school?'Goals, facilities and preferred schedule':'Message'}<textarea rows={4} {...register('message')}/><small>{errors.message?.message}</small></label>
</>}<label className="check"><input type="checkbox" {...register('consent')}/><span>I agree to be contacted about my request and have read the <Link to="/privacy-policy">privacy notice</Link>.</span></label><small className="error">{errors.consent?.message}</small><button className="button full" type="submit" disabled={isPreview||isSubmitting||(demo&&!options)}>{isSubmitting?'Submitting…':demo?'Book My Demo':'Send Enquiry'}<ArrowRight size={18}/></button>{isPreview&&<p className="muted">Submissions require the connected website.</p>}{success&&<div role="status" className="success"><CheckCircle2 size={18}/>{success}</div>}{failure&&<div role="alert" className="error">{failure}</div>}</form>}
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
        {showReviewVideo && <span className="hero-sport-name">{sportName}</span>}
        <div className="hero-copy hero-scroll-content">
          <div className="eyebrow hero-line"><span/>{content.hero_eyebrow || 'TRAIN. PERFORM. EXCEL.'}</div>
          <h1>{content.hero_title.split('\n').map((line, index) =>
            <span key={index} className={`hero-line ${index === 1 ? 'accent' : ''}`}>{line}</span>
          )}</h1>
          <p className="hero-line">{content.hero_description}</p>
          <div className="actions hero-line">
            <Link to="/sports/indoor" className="button">{content.hero_programmes_cta || 'Explore Our Programmes'} <ArrowUpRight size={18}/></Link>
            <a href="#demo-booking" className="button outline" onClick={scrollToSection}>{content.hero_demo_cta || 'Book a Free Demo'}</a>
          </div>
        </div>
        <button className="video-control icon-btn" aria-label={playing ? 'Pause background video' : 'Play background video'}
          onClick={async () => {
            if (!video.current) return;
            if (playing) video.current.pause();
            else await video.current.play().catch(() => setPlaying(false));
          }}>{playing ? <Pause size={18}/> : <Play size={18}/>}</button>
      </div>
      <div id="demo-booking" tabIndex={-1}><div className="hero-booking-float"><EnquiryForm compact/></div></div>
    </div>
    <a href="#academy-achievements" onClick={scrollToSection} className="hero-scroll-indicator">
      Scroll to explore <ArrowDown size={17} aria-hidden="true"/>
    </a>
  </section>;
}
function CTA(){return <div className="cta"><div><div className="eyebrow">YOUR NEXT MOVE</div><h2>Ready to get in the game?</h2></div><Link className="button white" to="/book-demo">Book a Free Demo <ArrowUpRight/></Link></div>}
type GalleryImage={id:number;title:string;image_url:string;category:string;media_type?:'image'|'video';show_on_about?:boolean};function useGallery(){return useQuery({queryKey:['gallery'],queryFn:()=>get<GalleryImage[]>('/gallery')});}
function Gallery() {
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
        onClick={() => {setFilter(category);setActive(null);}}>{category}</button>)}</div>
    <div className="gallery-grid">{shown.map((item, index) =>
      <button key={item.id} onClick={event => {thumbnail.current = event.currentTarget;setActive(index);setZoom(false);}}>
        {item.media_type === 'video' ? <div className="gallery-video-thumb"><Play aria-hidden="true"/> Play video</div>
          : <MediaImage loading="lazy" url={item.image_url} alt={item.title}/>}
        <span>{item.title} <ArrowUpRight size={17}/></span>
      </button>)}</div>
    {isPending && <p className="muted" role="status">Loading gallery media?</p>}
    {isError && <p className="error" role="alert">{message(error)}</p>}
    {data && !shown.length && <p className="muted">No published media in this category.</p>}
    {current && <div className="lightbox" role="dialog" aria-modal="true" aria-label={current.title} onClick={close}>
      <button ref={closeButton} className="close-light" aria-label="Close" onClick={close}><X/></button>
      <button aria-label="Previous media" onClick={event => {event.stopPropagation();step(-1);}}>‹</button>
      {current.media_type === 'video'
        ? <video key={current.id} src={asset(current.image_url)} aria-label={current.title} controls playsInline preload="metadata" onClick={event => event.stopPropagation()}/>
        : <MediaImage style={{transform: zoom ? 'scale(1.35)' : 'none'}} url={current.image_url} alt={current.title}
            onClick={event => {event.stopPropagation();setZoom(!zoom);}}/>}
      <button aria-label="Next media" onClick={event => {event.stopPropagation();step(1);}}>›</button>
    </div>}
  </>;
}

function Questions({items}: {items: [string, string][]}) {
  return <div className="faq-list">{items.map(([question, answer]) =>
    <details key={question}><summary>{question}<ChevronDown/></summary><p>{answer}</p></details>)}</div>;
}
function Home() {
  const settings = useSettings();
  const copy = useContent();

  return <main>
    <Hero/>
    <AcademyAchievements/>
    <HomepageStory settings={settings} copy={copy}/>
    <div className="cta"><div><h2>Start Your Journey</h2><p>{copy.home_journey}</p></div>
      <Link className="button white" to="/book-demo">Book a Free Demo <ArrowUpRight/></Link>
    </div>
  </main>;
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
  const {slug} = useParams();
  const {data} = useCategories();
  const group = data?.find(item => item.slug === (category || slug));
  if (!group) return <Page title={data ? 'Programme not found' : 'Loading programmes?'} kicker="SPORTS"><Link to="/">Return home</Link></Page>;
  if (!category && categoryPath(group.slug) !== `/category/${group.slug}`) return <Navigate replace to={categoryPath(group.slug)}/>;
  return <Page title={group.name} kicker="OUR PROGRAMMES" intro={group.description}>
    <section className="container">{group.image_url && <MediaImage className="detail-image programme-detail-image" url={group.image_url} alt={group.name}/>}<SportsMosaic sports={group.sports}/></section>
    <CTA/>
  </Page>;
}
function SportPage() {
  const {slug} = useParams();
  const {data: categories}=useCategories();
  const copy = useContent();
  const q = useQuery({queryKey: ['sport',slug], queryFn: () => get<Sport>(`/sports/${slug}`), enabled: !!slug});
  const sport = q.data;
  if (!sport) return <Page title={q.isPending ? 'Loading…' : 'Programme not found'} kicker="SPORTS"><div className="container"><Link to="/">Return home</Link></div></Page>;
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
  return <Page title={sport.name} kicker="TRAIN · PERFORM · EXCEL" parent={group ? {title: group.name, href: categoryPath(group.slug)} : undefined}>
    <div className="container detail-grid programme-content">
      <div>
        {sport.image_url && <ProgrammeImage className="detail-image programme-detail-image" sport={sport}/>}
        <section><h2>Programme overview</h2><p className="lead">{copy[`programme_${sport.slug}_description`] || sport.description}</p></section>
        {!!skills.length && <section><h2>Skills and training objectives</h2><ul>{skills.map(skill => <li key={skill}>{skill}</li>)}</ul></section>}
        <section><h2>Coaching approach</h2><p>{copy[`programme_${sport.slug}_methodology`] || sport.methodology}</p></section>
        {practice && <section><h2>Practice example</h2><p>{practice}</p></section>}
        <section><h2>What students develop</h2><p>{copy[`programme_${sport.slug}_benefits`] || sport.benefits}</p></section>
        {sport.age_groups && <p>Age groups: {sport.age_groups}</p>}
        {faq?.length === 2 && <section><h2>{sport.name} FAQs</h2><Questions items={[[faq[0], faq[1]]]}/></section>}
      </div>
      <EnquiryForm sport={String(sport.id)}/>
    </div>
  </Page>;
}
function Schools() {
  const settings = useSettings();
  const copy = useContent();
  return <Page title="School Programmes" kicker="EDUCATION PARTNERSHIPS" intro={copy.school_intro || copy.school}>
    <div className="container detail-grid programme-content">
      <div>
        <MediaImage className="detail-image programme-detail-image" url={settings.school_programmes_image} alt="Students displaying artwork during an academy activity" loading="lazy"/>
        <section><h2>Sports and physical education</h2><p>{copy.school_sport}</p></section>
        <section><h2>Performing arts and participation</h2><p>{copy.school_arts}</p></section>
        <section><h2>Plan a partnership for your school</h2><p>{copy.school_planning}</p></section>
      </div>
      <EnquiryForm kind="school-enquiries"/>
    </div>
  </Page>;
}
function Contact() {
  const schoolEnabled = useSchoolProgrammesEnabled();
  const settings = useSettings();
  const copy = useContent();
  const address = encodeURIComponent(settings.address);
  return <Page title="Contact" kicker="GET IN TOUCH" intro={copy.contact_intro}>
    <div className="container detail-grid programme-content">
      <div className="contact-list">
        <a href={`tel:${settings.phone.replace(/\s/g,'')}`}><Phone/> {settings.phone}</a>
        <a href={`mailto:${settings.email}`}><Mail/> {settings.email}</a>
        <a href={`https://www.google.com/maps/search/?api=1&query=${address}`} target="_blank" rel="noreferrer"><MapPin/> {settings.address}</a>
        <a className="button outline" href={`https://wa.me/${settings.phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer">WhatsApp the academy <ArrowUpRight/></a>
        {!isPreview && <iframe title="Academy location" loading="lazy" src={`https://maps.google.com/maps?q=${address}&output=embed`}/>}
        <section><h2>Which enquiry should I use?</h2><Questions items={[
          ['How do I ask about a programme?', 'Choose Programme enquiry in the form or request a demo from a programme page.'],
          ...(schoolEnabled ? [['How can my school get in touch?', 'The School Programmes page has a dedicated partnership form.'] as [string,string]] : []),
          ['Where do recruitment enquiries go?', `The academy lists ${settings.email} for recruitment enquiries.`],
        ]}/>{schoolEnabled && <Link className="text-link spaced" to="/school-programmes">School partnership enquiries <ArrowRight/></Link>}</section>
      </div>
      <EnquiryForm kind="contact-enquiries"/>
    </div>
  </Page>;
}
function Footer(){const schoolEnabled=useSchoolProgrammesEnabled();const s=useSettings();const shopEnabled=useShopEnabled();const {data:categories}=useCategories();return <footer><div className="container footer-grid"><div><Brand/><p>Sports, arts and a lifelong love of learning.</p></div><div><h3>Explore</h3><Link to="/about">About Us</Link>{schoolEnabled&&<Link to="/school-programmes">School Programmes</Link>}<Link to="/gallery">Gallery</Link>{shopEnabled&&<Link to="/shop">Shop</Link>}<Link to="/events">Events</Link></div><div><h3>Programmes</h3>{(categories||[]).map(c=><Link key={c.id} to={categoryPath(c.slug)}>{c.name}</Link>)}</div><div><h3>Contact</h3><a href={`tel:${s.phone.replace(/\s/g,'')}`}>{s.phone}</a><a href={`mailto:${s.email}`}>{s.email}</a><span>{s.address}</span><div className="social">{s.instagram&&<a href={s.instagram} aria-label="Follow us on Instagram"><Instagram size={18}/> Follow us on Instagram</a>}{s.facebook&&<a href={s.facebook} aria-label="Facebook"><Facebook/></a>}</div></div></div><div className="container foot-bottom"><span>© {new Date().getFullYear()} Inventive Sports.</span><span><Link to="/privacy-policy">Privacy Policy</Link> · <Link to="/terms-and-conditions">Terms</Link></span><a href="https://firstzonemarketing.com/" target="_blank" rel="noopener noreferrer">Designed & Developed by First Zone Marketing</a></div></footer>}
function Legal({privacy}: {privacy: boolean}) {
  const settings = useSettings();
  return <Page title={privacy ? 'Privacy Policy' : 'Terms and Conditions'} kicker="WEBSITE INFORMATION">
    <div className="container legal programme-content">
      {privacy ? <>
        <section><h2>Information you provide</h2><p>We collect the contact details, programme interests and messages you submit through enquiries, demo requests and event registration. We use them to respond and arrange the service you asked about.</p></section>
        <section><h2>Access and corrections</h2><p>Use the academy contact below to ask about information you have sent or to request a correction or deletion. Please avoid sending sensitive personal information through general enquiry forms.</p></section>
      </> : <>
        <section><h2>Programme and event availability</h2><p>Enquiries and demo requests are subject to confirmation by the academy. Confirm schedules, venue, fees and required equipment before attending.</p></section>
        <section><h2>Product enquiries</h2><p>A product enquiry is a request for the academy to contact you about availability and order arrangements. The academy can confirm applicable collection, delivery or return terms.</p></section>
      </>}
      <p>Questions? <a href={`mailto:${settings.email}`}>{settings.email}</a></p>
    </div>
  </Page>;
}

function GalleryPage() {
  const copy = useContent();
  const settings = useSettings();
  return <Page title="Academy Gallery" kicker="PHOTOGRAPHS AND VIDEO" intro={copy.gallery_intro}>
    <section className="container"><Gallery/>
      {settings.instagram && <a className="text-link spaced" href={settings.instagram} target="_blank" rel="noreferrer"><Instagram size={18}/> Follow us on Instagram</a>}
    </section>
  </Page>;
}

function DemoPage() {
  const copy = useContent();
  return <Page title="Book a Free Demo" kicker="INTRODUCTORY SESSIONS" intro={copy.demo_intro}>
    <div className="container narrow"><EnquiryForm/></div>
  </Page>;
}
export default function App() {
  const location = useLocation();
  const reduce = useReducedMotion();
  const shopEnabled = useShopEnabled();
  const schoolEnabled = useSchoolProgrammesEnabled();
  const settings = useSettings();
  const copy = useContent();
  const metadata = <PageMetadata copy={copy} logo={asset(settings.logo_url)} favicon={asset(settings.favicon_url)} appleTouchIcon={asset(settings.apple_touch_icon)} shopEnabled={shopEnabled} schoolEnabled={schoolEnabled}/>;

  if (location.pathname.startsWith('/admin')) return <>{metadata}<Admin/></>;
  return <>
    {metadata}<a className="skip" href="#main" onClick={scrollToSection}>Skip to content</a>
    <Navbar/><ScrollChrome/>
    <motion.div id="main" tabIndex={-1} key={location.pathname}
      initial={reduce ? false : {opacity: .82, y: 6}} animate={{opacity: 1, y: 0}} transition={{duration: .25}}>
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
        <Route path="*" element={<Page title="Page not found" kicker="404"><div className="container"><Link to="/">Return home</Link></div></Page>}/>
      </Routes>
    </motion.div>
    <Footer/>
  </>;
}
