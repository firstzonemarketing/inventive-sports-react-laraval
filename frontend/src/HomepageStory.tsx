import {useEffect, useRef, useState, type ReactNode} from 'react';
import {useQuery} from '@tanstack/react-query';
import {useReducedMotion} from 'framer-motion';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Flag, Goal, Pause, Play, Plus, Target, TrendingUp, Users} from 'lucide-react';
import {Link} from 'react-router-dom';
import {get} from './api';
import {MediaImage} from './MediaImage';
import {Scene} from './ScrollMotion';
import type {Settings} from './data';
import './homepage-story.css';

gsap.registerPlugin(ScrollTrigger);

type Copy = Partial<Record<string, string>>;
type Review = {id: number; name: string; quote: string; role?: string; rating?: number; source_url?: string};
type Photo = {title: string; image_url: string; media_type?: string};

function StoryTitle({label, lines, id}: {label: string; lines: string[]; id?: string}) {
  return <header className="story-heading">
    <p className="eyebrow section-accent"><span/>{label}</p>
    <h2 id={id} className="word-title" aria-label={lines.join(' ')}>
      {lines.map((line, index) => <span className="story-title-line" key={line} aria-hidden="true">
        {line.split(' ').map((word, position) => <span data-word key={position} className={index ? 'story-red' : ''}>{word} </span>)}
      </span>)}
    </h2>
  </header>;
}

function StorySection({className = '', label, title, children}: {
  className?: string; label: string; title: string[]; children: ReactNode;
}) {
  return <section className={'story-section ' + className}><Scene className="story-shell">
    <StoryTitle label={label} lines={title}/>
    {children}
  </Scene></section>;
}

function Welcome({copy, image}: {copy: Copy; image?: string}) {
  const welcome = copy.home_welcome ?? '';
  const firstSentence = welcome.indexOf('. ');
  const intro = firstSentence < 0 ? welcome : welcome.slice(0, firstSentence + 1);
  const detail = firstSentence < 0 ? '' : welcome.slice(firstSentence + 2);
  return <section className="story-section story-welcome" id="home-about" tabIndex={-1}>
    <span className="story-watermark" aria-hidden="true">Inventive</span>
    <Scene className="story-shell welcome-grid" revision={image}>
      <div>
        <StoryTitle label="Welcome to Inventive Sports" lines={['More Than Sports.', 'A Place to Grow.']}/>
        <p className="story-lead" data-reveal="up">{intro}</p>
        {detail && <p data-reveal="up" data-reveal-delay=".09">{detail}</p>}
        <p data-reveal="up" data-reveal-delay=".18">{copy.home_welcome_detail}</p>
        <Link className="story-link" to="/about">Get to know the academy <ArrowRight size={23}/></Link>
      </div>
      <div className="story-image welcome-image" data-story-parallax>
        <MediaImage url={image} alt="Basketball practice on the academy court" loading="lazy" decoding="async"/>
      </div>
    </Scene>
  </section>;
}

const journeyWords = ['Discover', 'Develop', 'Excel'];

function JourneyArrow() {
  return <svg className="journey-arrow" aria-hidden="true" viewBox="0 0 125 54" fill="none">
    <path className="journey-trail" d="M3 16h46M11 37h39M27 46h17" stroke="currentColor" strokeWidth="2"/>
    <path d="M33 27h82m-24-19 24 19-24 19" stroke="currentColor" strokeWidth="5"/>
  </svg>;
}

function KineticJourney() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({desktop: '(min-width: 901px)', mobile: '(max-width: 900px)', motion: '(prefers-reduced-motion: no-preference)'}, ({conditions}) => {
      const section = root.current;
      if (!section || !conditions?.motion) return;
      const desktop = conditions.desktop;
      const words = gsap.utils.toArray<HTMLElement>('.journey-word', section);
      const arrows = gsap.utils.toArray<SVGSVGElement>('.journey-arrow', section);
      const underline = gsap.utils.toArray<HTMLElement>('.journey-word i', section);
      const trails = gsap.utils.toArray<SVGPathElement>('.journey-trail', section);
      gsap.set(trails, {transformOrigin: 'right'});
      const extendTrails = gsap.quickSetter(trails, 'scaleX');
      const progress = section.querySelector('.journey-progress');
      const offset = desktop ? 20 : 8;
      const length = desktop ? 1.36 : 1.08;
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section, start: 'top 15%', end: 'bottom 78%', scrub: .32,
          onUpdate: trigger => {
            if (desktop) extendTrails(1 + Math.min(Math.abs(trigger.getVelocity()) / 2400, 1));
          },
        },
      });
      timeline.set(words, {scale: .77, opacity: .38}, 0)
        .set(words[0], {scale: 1.03, opacity: 1}, 0)
        .set(underline, {scaleX: 0}, 0)
        .fromTo(progress, {scaleX: 0}, {scaleX: 1, duration: 3.1, ease: 'none'}, 0)
        .to(words[0], {scale: desktop ? 1.23 : 1.08, duration: .65}, 0)
        .to(words[0], {scale: .77, opacity: .38, duration: .8}, .72)
        .to(words[1], {scale: desktop ? 1.26 : 1.08, opacity: 1, duration: .8}, .72)
        .to(arrows[0], desktop ? {x: offset, opacity: 1, duration: .65} : {y: offset, opacity: 1, duration: .65}, .72)
        .to(underline[1], {scaleX: 1, duration: .65}, .85)
        .to(words[1], {scale: .76, opacity: .38, duration: .8}, 1.58)
        .to(underline[1], {scaleX: 0, duration: .65}, 1.58)
        .to(words[2], {scale: length, opacity: 1, duration: .8}, 1.58)
        .to(arrows[1], desktop ? {x: offset, opacity: 1, duration: .65} : {y: offset, opacity: 1, duration: .65}, 1.58)
        .to(underline[2], {scaleX: 1, duration: .55}, 1.84)
        .to(arrows[1], desktop ? {x: 75, opacity: .35, duration: .45} : {y: 19, opacity: .4, duration: .45}, 2.68)
        .to(words, {opacity: .65, y: -8, duration: .4}, 2.7);
    }, root);
    return () => media.revert();
  }, []);
  return <section ref={root} className="story-journey" aria-label="Discover, Develop, Excel">
    <div className="journey-sticky">
      <div className="story-shell journey-track" aria-hidden="true">
        {journeyWords.map((word, index) => <div className="journey-leg" key={word}>
          <span className="journey-word">{word}<i/></span>{index < 2 && <JourneyArrow/>}
        </div>)}
      </div>
      <div className="journey-progress" aria-hidden="true"/>
    </div>
  </section>;
}

function Experience({copy, pictures}: {copy: Copy; pictures: (Photo | undefined)[]}) {
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const titles = ['Learn the Skill', 'Practise with Purpose', 'Grow with Confidence'];
  const descriptions = [copy.home_experience, copy.home_experience_detail, copy.home_experience_growth];
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
      const section = root.current;
      if (!section) return;
      const stages = [...section.querySelectorAll('.learning-stage')];
      stages.forEach((stage, index) => ScrollTrigger.create({
        trigger: stage, start: 'top 57%', end: 'bottom 57%',
        onToggle: trigger => { if (trigger.isActive) setActive(index); },
        onLeaveBack: () => setActive(Math.max(0, index - 1)),
      }));
      gsap.fromTo(section.querySelector('.learning-progress'), {scaleY: 0}, {scaleY: 1, ease: 'none',
        scrollTrigger: {trigger: section, start: 'top 66%', end: 'bottom 63%', scrub: true}});
      return () => setActive(0);
    }, root);
    return () => media.revert();
  }, []);

  return <StorySection className="story-experience" label="How Students Learn" title={['Learning Through Action.']}>
    <div className="learning-grid" ref={root}>
      <div className="learning-visual story-image" aria-hidden="true">
        {pictures.map((photo, index) => photo && <MediaImage key={index} className={index === active ? 'is-active' : ''}
          url={photo.image_url} alt="" loading="lazy" decoding="async" useFallback={false}/>)}
      </div>
      <ol className="learning-stages">
        <li className="learning-progress" aria-hidden="true"/>
        {titles.map((title, index) => <li className={'learning-stage' + (index === active ? ' is-active' : '')} key={title}>
          {pictures[index] && <div className="learning-inline story-image"><MediaImage url={pictures[index]?.image_url}
            alt={pictures[index]?.title || ''} loading="lazy" decoding="async" useFallback={false}/></div>}
          <div className="learning-text" data-reveal="up">
            <span aria-hidden="true" className="story-number">0{index + 1}</span>
            <h3>{title}</h3><p>{descriptions[index]}</p>
          </div>
        </li>)}
      </ol>
    </div>
  </StorySection>;
}

function FamilyPanels({copy}: {copy: Copy}) {
  const [open, setOpen] = useState<number | null>(0);
  const rows = [
    {title: 'Coaching That Guides Practice', body: copy.home_parents_coaching, Icon: Users},
    {title: 'Training with a Clear Purpose', body: copy.home_parents_structure, Icon: Target},
    {title: 'Confidence That Grows with Practice', body: copy.home_parents_confidence, Icon: TrendingUp},
  ];
  return <StorySection className="story-families" label="For Families" title={['Built Around Every Child.']}>
    <p className="story-intro" data-reveal="up">{copy.home_parents}</p>
    <div className="family-panels">
      {rows.map(({title, body, Icon}, index) => <article key={title} className={open === index ? 'is-open' : ''}
        data-reveal="up" data-reveal-delay={index * .09}>
        <h3><button type="button" id={'family-trigger-' + index} aria-expanded={open === index}
          aria-controls={'family-panel-' + index} onClick={() => setOpen(open === index ? null : index)}>
          <span className="story-number" aria-hidden="true">0{index + 1}</span><Icon size={25} aria-hidden="true"/>
          <span>{title}</span><Plus className="family-toggle" size={24} aria-hidden="true"/>
        </button></h3>
        <div id={'family-panel-' + index} className="family-description" aria-labelledby={'family-trigger-' + index}
          role="region" inert={open !== index}><div><p>{body}</p></div></div>
      </article>)}
    </div>
  </StorySection>;
}

function TrainingRoadmap({copy}: {copy: Copy}) {
  const rows = [
    {title: 'Set a Training Goal', body: copy.plan_personal, Icon: Goal},
    {title: 'Find the Right Session', body: copy.plan_scheduling, Icon: CalendarDays},
    {title: 'Follow Your Child’s Progress', body: copy.plan_progress, Icon: Flag},
  ];
  return <StorySection className="story-training" label="Coaching Support" title={['Small Steps.', 'Big Progress.']}>
    <p className="story-intro" data-reveal="up">{copy.home_plan_intro}</p>
    <ol className="training-roadmap" data-roadmap>
      {rows.map(({title, body, Icon}, index) => <li key={title} data-reveal="up" data-reveal-delay={index * .12}>
        <div className="training-step"><span className="story-number" aria-hidden="true">0{index + 1}</span>
          <Icon size={25} aria-hidden="true"/>{index < 2 && <ArrowRight className="training-arrow" aria-hidden="true"/>}</div>
        <h3>{title}</h3><p>{body}</p>
      </li>)}
    </ol>
  </StorySection>;
}

function BeyondGame({copy, image}: {copy: Copy; image?: string}) {
  const skills = ['Discipline', 'Teamwork', 'Focus', 'Patience', 'Resilience', 'Confidence'];
  return <section className="story-section story-beyond">
    <div className="beyond-image story-image" data-story-parallax>
      <MediaImage url={image} alt="Chess training at the academy" loading="lazy" decoding="async"/>
    </div>
    <span className="story-watermark" aria-hidden="true">Focus</span>
    <Scene className="story-shell beyond-copy" revision={image}>
      <StoryTitle label="Skills For Life" lines={['The Game Ends.', 'The Learning Doesn’t.']}/>
      <p data-reveal="up">{copy.home_beyond}</p><p data-reveal="up" data-reveal-delay=".1">{copy.home_beyond_detail}</p>
      <ul className="beyond-skills">{skills.map((skill, index) =>
        <li key={skill} data-skill data-reveal="left" data-reveal-delay={index * .08}>{skill}</li>)}</ul>
    </Scene>
  </section>;
}

function ReviewCard({review, google = false}: {review: Review; google?: boolean}) {
  return <figure className="story-review">
    <div className="review-mark" aria-hidden="true">{google ? <span>G</span> : '“'}</div>
    {!!review.rating && <p className="story-stars"><span className="sr-only">{review.rating} out of 5 stars</span>
      <span aria-hidden="true">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span></p>}
    <blockquote>{review.quote}</blockquote>
    <figcaption>{review.name}{review.role && <small>{review.role}</small>}</figcaption>
    {review.source_url?.startsWith('https://') && <a className="story-link" href={review.source_url} target="_blank" rel="noreferrer">
      Read Full Review <ArrowUpRight size={16}/></a>}
  </figure>;
}

function ParentCarousel({reviews}: {reviews: Review[]}) {
  const rail = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [active, setActive] = useState(0);
  const [last, setLast] = useState(0);
  const [visible, setVisible] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const track = rail.current;
    if (!track) return;
    const update = () => {
      const cards = Array.from(track.children) as HTMLElement[];
      const offset = cards[0]?.offsetLeft || 0;
      const end = track.scrollWidth - track.clientWidth;
      if (end <= 2) { setLast(0); setActive(0); return; }
      const lastPosition = cards.findIndex(card => card.offsetLeft - offset >= end - 2);
      const finalIndex = lastPosition < 0 ? cards.length - 1 : lastPosition;
      const index = cards.findIndex((card, i) => i >= finalIndex ||
        (card.offsetLeft + cards[i + 1].offsetLeft) / 2 - offset > track.scrollLeft);
      setLast(finalIndex);
      setActive(track.scrollLeft >= end - 2 ? finalIndex : Math.max(0, index));
    };
    const observer = new ResizeObserver(update);
    const visibility = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold: .35});
    observer.observe(track);
    visibility.observe(track);
    track.addEventListener('scroll', update, {passive: true});
    update();
    return () => { observer.disconnect(); visibility.disconnect(); track.removeEventListener('scroll', update); };
  }, [reviews.length]);

  function move(index: number) {
    const track = rail.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (track && card) track.scrollTo({left: card.offsetLeft - (track.children[0] as HTMLElement).offsetLeft,
      behavior: reducedMotion ? 'instant' : 'smooth'});
  }

  useEffect(() => {
    if (!last || !visible || paused || interacting || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) move(active === last ? 0 : active + 1);
    }, 5800);
    return () => window.clearInterval(timer);
  }, [active, last, visible, paused, interacting, reducedMotion]);

  return <StorySection className="story-testimonials" label="From Families" title={['Real Experiences.', 'Meaningful Progress.']}>
    <div onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)} onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false);
      }} onTouchStart={() => setPaused(true)}>
      <div className="review-rail" ref={rail} role="region" aria-label="Parent testimonials" tabIndex={0}>
        {reviews.map((review, index) => <div className={index === active ? 'is-active' : ''} key={review.id}
          data-reveal="up" data-reveal-delay={index * .08}><ReviewCard review={review}/></div>)}
      </div>
      {!!last && <div className="review-controls">
        <span className="review-progress" aria-label={'Position ' + (active + 1) + ' of ' + (last + 1)}>
          <i style={{scale: (active + 1) / (last + 1) + ' 1'}}/>
        </span>
        <button type="button" className="icon-btn" aria-label="Previous testimonial" disabled={!active} onClick={() => move(active - 1)}><ArrowLeft size={19}/></button>
        <button type="button" className="icon-btn" aria-label="Next testimonial" disabled={active >= last} onClick={() => move(active + 1)}><ArrowRight size={19}/></button>
        {!reducedMotion && <button type="button" className="icon-btn" aria-label={paused ? 'Resume autoplay' : 'Pause autoplay'}
          onClick={() => setPaused(!paused)}>{paused ? <Play size={17}/> : <Pause size={17}/>}</button>}
      </div>}
    </div>
  </StorySection>;
}

function CommunityReviews({reviews}: {reviews: Review[]}) {
  return <StorySection className="story-community" label="Inventive Chess Academy" title={['What Our Community Says.']}>
    <div className="google-attribution">Google Maps Reviews</div>
    <div className="google-reviews">{reviews.map((review, index) => <div key={review.id} data-reveal="up"
      data-reveal-delay={index * .1}><ReviewCard review={review} google/></div>)}</div>
  </StorySection>;
}

export function HomepageStory({copy, settings}: {copy: Copy; settings: Settings}) {
  const root = useRef<HTMLDivElement>(null);
  const {data: reviews = []} = useQuery({queryKey: ['testimonials'], queryFn: () => get<Review[]>('/testimonials')});
  const {data: gallery = []} = useQuery({queryKey: ['gallery'], queryFn: () => get<Photo[]>('/gallery')});
  const parentReviews = reviews.filter(review => !review.source_url);
  const linkedReviews = reviews.filter(review => review.source_url);
  const photo = (pattern: RegExp) => gallery.find(item => item.media_type !== 'video' && pattern.test(item.title));
  const skating = settings.home_skating_image
    ? {image_url: settings.home_skating_image, title: 'A skater practising on the academy court'}
    : photo(/skating practice/i);
  const chess = photo(/players practising chess/i);
  const creative = photo(/students displaying|performing|rehears/i);

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({desktop: '(min-width: 901px)', small: '(max-width: 900px)', motion: '(prefers-reduced-motion: no-preference)'}, ({conditions}) => {
      const section = root.current;
      if (!section || !conditions?.motion) return;
      const desktop = conditions.desktop;
      section.querySelectorAll('[data-story-parallax]').forEach(frame => {
        gsap.fromTo(frame, {clipPath: 'polygon(0 12%,100% 0,100% 91%,0 100%)'},
          {clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', duration: .85, ease: 'power2.out',
            scrollTrigger: {trigger: frame, start: 'top 92%', once: true}});
        const image = frame.querySelector('img');
        if (desktop && image && navigator.hardwareConcurrency >= 6 && !matchMedia('(pointer: coarse)').matches) {
          gsap.fromTo(image, {yPercent: -3, scale: 1.08}, {yPercent: 3, scale: 1.08, ease: 'none',
            scrollTrigger: {trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true}});
        }
      });
      const roadmap = section.querySelector('[data-roadmap]');
      gsap.fromTo(roadmap, {'--track-progress': 0}, {'--track-progress': 1, ease: 'none',
        scrollTrigger: {trigger: roadmap, start: 'top 86%', end: 'bottom 66%', scrub: true}});
      section.querySelectorAll('[data-skill]').forEach(skill => ScrollTrigger.create({
        trigger: skill, start: 'top 85%', toggleClass: {targets: skill, className: 'skill-lit'},
      }));
    }, root);
    return () => media.revert();
  }, [settings.home_welcome_image, settings.home_chess_image]);

  return <div className="homepage-story" ref={root}>
    <Welcome copy={copy} image={settings.home_welcome_image}/>
    <KineticJourney/>
    <Experience copy={copy} pictures={[skating, chess, creative]}/>
    <FamilyPanels copy={copy}/>
    <TrainingRoadmap copy={copy}/>
    <BeyondGame copy={copy} image={settings.home_chess_image}/>
    {!!parentReviews.length && <ParentCarousel reviews={parentReviews}/>}
    {!!linkedReviews.length && <CommunityReviews reviews={linkedReviews}/>}
  </div>;
}
