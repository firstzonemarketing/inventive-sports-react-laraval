import {useWording, SiteLayout, useDestination} from './SiteLayout';
import {useEffect, useRef, useState, type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {ArrowLeft, ArrowRight, ArrowUpRight, MapPin} from 'lucide-react';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {get, message} from './api';
import {Breadcrumbs} from './PageMetadata';
import {MediaImage} from './MediaImage';
import {Scene} from './ScrollMotion';
import './about-editorial.css';

gsap.registerPlugin(ScrollTrigger);

interface AboutRecord {
  id: number;
  kind: string;
  title: string;
  subtitle: string | null;
  body: string | null;
  image_url: string | null;
}

const number = (index: number) => String(index + 1).padStart(2, '0');

function Title({lines, label, primary = false, lastRed = false}: {
  lines: string[]; label?: string; primary?: boolean; lastRed?: boolean;
}) {
  const Heading = primary ? 'h1' : 'h2';
  return <header className="about-title">
    {label && <p className="eyebrow section-accent"><span/>{label}</p>}
    <Heading className="word-title" aria-label={lines.join(' ')}>
      {lines.map((line, index) => <span className={lastRed && index === lines.length - 1 ? 'about-red' : ''} key={index} aria-hidden="true">
        {line.split(' ').map((word, position) => <span data-word key={position}>{word} </span>)}
      </span>)}
    </Heading>
  </header>;
}

function Section({lines, label, children, className = '', lastRed = false}: {
  lines: string[]; label?: string; children: ReactNode; className?: string; lastRed?: boolean;
}) {
  return <section className={'about-chapter ' + className}><div className="about-shell">
    <Title lines={lines} label={label} lastRed={lastRed}/>{children}
  </div></section>;
}

function Copy({value, split = false}: {value: string | null; split?: boolean}) {
  if (!value) return null;
  const sentence = value.indexOf('. ');
  const paragraphs = split && sentence > 0 ? [value.slice(0, sentence + 1), value.slice(sentence + 2)] : [value];
  return <div className="about-copy">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>;
}

function Photo({row, portrait = false, parallax = false}: {row: AboutRecord; portrait?: boolean; parallax?: boolean}) {
  if (!row.image_url) return null;
  return <div className={'about-photo' + (portrait ? ' about-portrait' : '')}
    data-about-mask data-about-parallax={parallax || undefined}>
    <MediaImage url={row.image_url} alt={portrait ? row.title : ''} loading="lazy" decoding="async" useFallback={false}/>
  </div>;
}

function Purpose({rows}: {rows: AboutRecord[]}) {
  const wording = useWording("Academy_Purpose");

  return <section className="about-purpose about-chapter">
    <div className="about-shell">
      <Breadcrumbs title={wording("about")}/>
      <Title primary label={wording("about_us_our_purpose")} lines={[wording("driven_by_purpose"), wording("built_for_the_future")]} lastRed/>
      <div className="purpose-columns" data-about-progress>
        {rows.map((row, index) => <article key={row.id} data-reveal={index % 2 ? 'right' : 'left'}>
          <span className="purpose-number" aria-hidden="true">{number(index)}</span>
          <h2>{row.title}</h2>
          <p className="purpose-statement">{row.kind === 'vision' ? wording("discover_your_strengths") : wording("build_skills_for_life")}</p>
          {row.subtitle && row.subtitle.toLowerCase() !== 'build ability and character' && <p className="purpose-subtitle">{row.subtitle}</p>}
          <Copy value={row.body} split/>
        </article>)}
      </div>
    </div>
  </section>;
}

function WhoWeAre({rows}: {rows: AboutRecord[]}) {
  const wording = useWording("Academy_WhoWeAre");

  return <section className="about-chapter about-introduction">
    <span className="about-outline" aria-hidden="true">{wording("inventive")}</span>
    <div className="about-shell about-intro-grid">
      <div className="about-intro-photos">{rows.filter(row => row.image_url).map(row => <Photo key={row.id} row={row} parallax/>)}</div>
      <div>
        <Title label={wording("who_we_are")} lines={[wording("more_than_an_academy"), wording("a_foundation_for_life")]} lastRed/>
        <ul className="about-keywords">{[wording("sports"), wording("creativity"), wording("character")].map((word, index) =>
          <li key={word} data-reveal="right" data-reveal-delay={index * .11}>
            {word}. <ArrowRight aria-hidden="true" size={20}/>
          </li>)}</ul>
        {rows.map(row => <div key={row.id} data-reveal="up">
          {row.title.toLowerCase() !== 'more than an academy. a foundation for life.' && <h3>{row.title}</h3>}
          {row.subtitle && <p className="eyebrow">{row.subtitle}</p>}
          <Copy value={row.body} split/>
        </div>)}
      </div>
    </div>
  </section>;
}



function Foundation({rows}: {rows: AboutRecord[]}) {
  const wording = useWording("Academy_Foundation");
  const foundationTitles: Record<string, string> = {
  'A broad foundation': wording("the_foundation"),
  'Training across disciplines': wording("the_multidisciplinary_approach"),
};

  return <Section className="about-foundation" label={wording("our_foundation_and_journey")} lines={[wording("one_vision"), wording("many_possibilities")]} lastRed>
    <ol className="foundation-track" data-about-progress>
      {rows.map((row, index) => <li key={row.id}>
        <div className="about-stage-marker"><span aria-hidden="true">{number(index)}</span>
          {index < rows.length - 1 && <ArrowRight aria-hidden="true"/>}</div>
        <div data-reveal="up" data-reveal-delay={(index % 3) * .10}>
          <Photo row={row}/>
          <h3>{foundationTitles[row.title] || row.title}</h3>
          {row.subtitle && <p className="eyebrow">{row.subtitle}</p>}
          <Copy value={row.body}/>
        </div>
      </li>)}
    </ol>
  </Section>;
}



function SpeedArrow() {
  return <svg className="philosophy-arrow" aria-hidden="true" viewBox="0 0 160 42" fill="none">
    <path data-trail d="M1 14h59M9 30h40M25 37h27" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M36 21h114m-22-16 22 16-22 16" stroke="currentColor" strokeWidth="4"/>
  </svg>;
}

function Philosophy({rows}: {rows: AboutRecord[]}) {
  const wording = useWording("Academy_Philosophy");
  const philosophyWords: Record<string, [string, string]> = {
  'Strength and coordination': [wording("strength"), wording("strength_and_physical_coordination_")],
  'Focus and strategy': [wording("strategy"), wording("focus_and_strategic_thinking_")],
  'Creativity and expression': [wording("creativity"), wording("creative_expression_and_imagination_")],
  'Leadership and resilience': [wording("leadership"), wording("responsibility_and_resilience_")],
};

  const root = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({wide: '(min-width: 901px)', compact: '(max-width: 900px)', motion: '(prefers-reduced-motion: no-preference)'}, ({conditions}) => {
      if (!root.current || !conditions?.motion) return;
      for (const row of root.current.querySelectorAll<HTMLElement>('.philosophy-row')) {
        const heading = row.querySelector('h3');
        const arrow = row.querySelector('.philosophy-arrow');
        const trail = row.querySelector('[data-trail]');
        const rule = row.querySelector('.philosophy-rule');
        const wide = conditions.wide;
        if (trail) gsap.set(trail, {scaleX: 1, transformOrigin: 'right'});
        const setTrail = trail ? gsap.quickSetter(trail, 'scaleX') : null;
        const entry = gsap.timeline({scrollTrigger: {trigger: row, start: 'top 88%', end: 'bottom 22%', scrub: .28,
          onUpdate: trigger => { if (wide) setTrail?.(1 + Math.min(Math.abs(trigger.getVelocity()) / 1800, 1)); },
        }});
        entry.fromTo(heading, {scale: wide ? .74 : .91, opacity: .62, x: wide ? -14 : 0}, {
          scale: wide ? 1.17 : 1.045, opacity: 1, x: 0, duration: .52, ease: 'power2.out',
        }).to(heading, {scale: wide ? .82 : .95, opacity: .69, duration: .45}, .55);
        entry.fromTo(rule, {scaleX: .08}, {scaleX: 1, duration: .54, ease: 'power1.inOut'}, 0);
        if (arrow) entry.fromTo(arrow, wide ? {x: -24, y: 8} : {y: -5},
          wide ? {x: 25, y: 15, duration: .83, ease: 'power2.inOut'} : {y: 5, duration: .83}, .12);
      }
    }, root);
    return () => media.revert();
  }, [rows]);

  return <Section className="about-philosophy" lines={[wording("multidisciplinary_training_philosophy")]}>
    <ol className="philosophy-track" ref={root}>
      {rows.map((row, index) => {
        const [title, summary] = philosophyWords[row.title] || [row.title, ''];
        return <li className="philosophy-row" key={row.id}>
          <div className="philosophy-type"><h3>{title}</h3><i className="philosophy-rule" aria-hidden="true"/></div>
          <div className="philosophy-copy">
            {summary && <p className="philosophy-summary">{summary}</p>}
            {row.subtitle && <p className="eyebrow">{row.subtitle}</p>}
            <Copy value={row.body}/>
          </div>
          {index < rows.length - 1 && <SpeedArrow/>}
        </li>;
      })}
    </ol>
  </Section>;
}

function Values({rows}: {rows: AboutRecord[]}) {
  const wording = useWording("Academy_Values");

  const [open, setOpen] = useState<number | null>(rows[0]?.id ?? null);
  return <Section className="about-values" label={wording("our_core_values")} lines={[wording("values_that_build_character")]}>
    <div className="value-panels">
      {rows.map((row, index) => {
        const active = open === row.id;
        return <article key={row.id} className={active ? 'is-open' : ''} data-reveal="up" data-reveal-delay={(index % 4) * .09}>
          <h3><button type="button" id={'value-button-' + row.id} aria-expanded={active} aria-controls={'value-copy-' + row.id}
            onClick={() => setOpen(active ? null : row.id)}>
            <span aria-hidden="true">{number(index)}</span>{row.title}<ArrowRight aria-hidden="true"/>
          </button></h3>
          <div className="value-expanded" id={'value-copy-' + row.id} aria-labelledby={'value-button-' + row.id}
            role="region" inert={!active}><div>
            {row.subtitle && <p className="eyebrow">{row.subtitle}</p>}
            <Copy value={row.body}/>
          </div></div>
        </article>;
      })}
    </div>
  </Section>;
}

function LeadershipProfile({profile}: {profile: AboutRecord}) {
  const wording = useWording("Academy_LeadershipProfile");

  const [expanded, setExpanded] = useState(false);
  const preview = profile.body?.match(/^.{1,58}(?=\s)/)?.[0];
  return <article className="leadership-profile" data-reveal="up">
    <Photo row={profile} portrait/>
    <h3>{profile.title}</h3>
    {profile.subtitle && <p className="about-role">{profile.subtitle}</p>}
    {profile.body && <><div id={'profile-' + profile.id} className={expanded ? 'profile-bio' : 'profile-bio profile-bio-preview'}>
      <Copy value={!expanded && preview ? preview + '…' : profile.body}/>
    </div>
    <button type="button" className="about-text-button" aria-expanded={expanded} aria-controls={'profile-' + profile.id}
      aria-label={(expanded ? 'Close profile for ' : 'Read profile for ') + profile.title}
      onClick={() => setExpanded(!expanded)}>{expanded ? wording("close_profile") : wording("read_profile")} <ArrowUpRight size={17}/></button></>}
  </article>;
}

function Coaches({rows}: {rows: AboutRecord[]}) {
  const wording = useWording("Academy_Coaches");

  const rail = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({progress: 0, start: true, end: false});
  useEffect(() => {
    const track = rail.current;
    if (!track) return;
    const measure = () => {
      const remaining = track.scrollWidth - track.clientWidth;
      setPosition({progress: remaining > 0 ? track.scrollLeft / remaining : 1,
        start: track.scrollLeft <= 2, end: remaining - track.scrollLeft <= 2});
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    track.addEventListener('scroll', measure, {passive: true});
    measure();
    return () => { observer.disconnect(); track.removeEventListener('scroll', measure); };
  }, [rows.length]);

  function move(direction: number) {
    const track = rail.current;
    if (!track?.firstElementChild) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const offset = track.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);
    track.scrollBy({left: offset * direction, behavior: reduced ? 'instant' : 'smooth'});
  }

  return <Section className="about-coaches" label={wording("the_people_who_develop_talent")} lines={[wording("experts_who_inspire")]}>
    <div className="coach-roster" ref={rail} role="region" aria-label={wording("coaching_team")} tabIndex={0}>
      {rows.map((coach, index) => <article className="roster-profile" key={coach.id} data-reveal="up" data-reveal-delay={(index % 4) * .07}>
        <span className="roster-number" aria-hidden="true">{number(index)}</span>
        <Photo row={coach} portrait/>
        <h3>{coach.title}</h3>
        {coach.subtitle && <p className="about-role">{coach.subtitle}</p>}
        {coach.body && <details><summary>{wording("coaching_profile")}</summary><Copy value={coach.body}/></details>}
      </article>)}
    </div>
    <div className="roster-controls">
      <div className="roster-progress" role="progressbar" aria-label={wording("coach_roster_scroll_position")} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.round(position.progress * 100)}><i style={{scale: Math.max(.08, position.progress) + ' 1'}}/></div>
      <button type="button" className="icon-btn" aria-label={wording("previous_coach")} disabled={position.start} onClick={() => move(-1)}><ArrowLeft size={19}/></button>
      <button type="button" className="icon-btn" aria-label={wording("next_coach")} disabled={position.end} onClick={() => move(1)}><ArrowRight size={19}/></button>
    </div>
  </Section>;
}

function Facilities({rows, address}: {rows: AboutRecord[]; address: string}) {
  const wording = useWording("Academy_Facilities");

  return <Section className="about-facilities" label={wording("training_facilities")} lines={[wording("where_potential_takes_shape")]}>
    <div className="facility-grid">
      {rows.map((row, index) => <article key={row.id} className={row.image_url ? 'facility-photo-tile' : 'facility-text-tile'}>
        <Photo row={row} parallax/>
        <div className="facility-caption" data-reveal="up" data-reveal-delay={(index % 3) * .09}>
          <span className="eyebrow" aria-hidden="true">{number(index)}</span>
          <h3>{row.title}</h3>
          {row.subtitle && <p className="eyebrow">{row.subtitle}</p>}
          <Copy value={row.body}/>
        </div>
      </article>)}
    </div>
    {address && <address><a className="about-location" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address)}
      target="_blank" rel="noreferrer"><MapPin size={22}/> {address} <ArrowUpRight size={17}/></a></address>}
  </Section>;
}

function Development({rows}: {rows: AboutRecord[]}) {
  const wording = useWording("Academy_Development");

  const root = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const list = root.current;
      if (!list) return;
      ScrollTrigger.create({trigger: list, start: 'top 79%', end: 'bottom 48%',
        onUpdate: trigger => setActive(Math.min(rows.length - 1, Math.floor(trigger.progress * rows.length))),
      });
      return () => setActive(0);
    }, root);
    return () => media.revert();
  }, [rows.length]);

  return <Section className="about-development" label={wording("the_student_journey")} lines={[wording("from_first_steps"), wording("to_greater_possibilities")]} lastRed>
    <p className="eyebrow development-label">{wording("proposed_development_model")}</p>
    <ol className="development-track" data-about-progress ref={root}>
      {rows.map((row, index) => <li key={row.id} className={index === active ? 'is-current' : ''} data-reveal="up"
        data-reveal-delay={(index % 3) * .08}>
        <div className="about-stage-marker"><span aria-hidden="true">{number(index)}</span>
          {index < rows.length - 1 && <ArrowRight aria-hidden="true"/>}</div>
        <h3>{row.title}</h3>
        {row.subtitle && <p className="eyebrow">{row.subtitle}</p>}
        <Copy value={row.body}/>
      </li>)}
    </ol>
  </Section>;
}

function Benefits({rows}: {rows: AboutRecord[]}) {
  const wording = useWording("Academy_Benefits");

  return <Section className="about-benefits" label={wording("why_choose_inventive_sports")}
    lines={[wording("explore_more"), wording("develop_further"), wording("grow_stronger")]} lastRed>
    <ul>{rows.map((row, index) => <li key={row.id} data-reveal="right" data-reveal-delay={(index % 3) * .11}>
      <ArrowRight aria-hidden="true"/><div><h3>{row.title}</h3>
        {row.subtitle && <p className="eyebrow">{row.subtitle}</p>}
        <Copy value={row.body}/></div>
    </li>)}</ul>
  </Section>;
}

function Closing({row}: {row: AboutRecord}) {
  const destination = useDestination();
  const wording = useWording("Academy_Closing");

  const isDefault = row.title.toLowerCase() === 'your journey to excellence starts here.';
  return <Section className="about-closing" lines={isDefault ? [wording("your_journey"), wording("starts_here")] : [row.title]} lastRed>
    {row.subtitle && <p className="eyebrow">{row.subtitle}</p>}
    <Copy value={row.body}/>
    <div className="actions">
      <Link className="button" to={destination("Closing_book_demo")}>{wording("book_a_free_demo")}<ArrowUpRight size={18}/></Link>
      <Link className="button outline" to={destination("Closing_sports_indoor")}>{wording("explore_programmes")}<ArrowRight size={18}/></Link>
      <Link className="button outline" to={destination("Closing_contact")}>{wording("contact_us")}</Link>
    </div>
  </Section>;
}

export function AcademyAbout({address}: {address: string}) {
  const wording = useWording("Academy_AcademyAbout");

  const query = useQuery({queryKey: ['about'], queryFn: () => get<AboutRecord[]>('/about')});
  const root = useRef<HTMLElement>(null);
  const rows = query.data || [];
  const group = (kind: string) => rows.filter(row => row.kind === kind);
  const vision = [...group('vision'), ...group('mission')], intro = group('intro');
  const timeline = group('timeline'), philosophy = group('philosophy'), values = group('values');
  const leadership = group('leadership'), coaches = group('coaches'), facilities = group('facilities');
  const journey = group('journey'), why = group('why'), cta = group('cta')[0];

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({wide: '(min-width: 901px)', compact: '(max-width: 900px)', motion: '(prefers-reduced-motion: no-preference)'}, ({conditions}) => {
      const page = root.current;
      if (!page || !conditions?.motion) return;
      for (const track of page.querySelectorAll('[data-about-progress]')) {
        gsap.fromTo(track, {'--about-fill': 0}, {'--about-fill': 1, ease: 'none',
          scrollTrigger: {trigger: track, start: 'top 87%', end: 'bottom 60%', scrub: .25}});
      }
      for (const photo of page.querySelectorAll('[data-about-mask]')) {
        if (conditions.wide) gsap.fromTo(photo,
          {clipPath: 'polygon(0 16%, 100% 0, 100% 84%, 0 100%)'},
          {clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', duration: .82,
            ease: 'power2.out', scrollTrigger: {trigger: photo, start: 'top 92%', once: true}});
        const image = photo.querySelector('img');
        if (conditions.wide && photo.hasAttribute('data-about-parallax') && image &&
          navigator.hardwareConcurrency >= 6 && !matchMedia('(pointer: coarse)').matches) {
          gsap.fromTo(image, {yPercent: -2}, {yPercent: 2, ease: 'none',
            scrollTrigger: {trigger: photo, start: 'top bottom', end: 'bottom top', scrub: true}});
        }
      }
    }, root);
    return () => media.revert();
  }, [query.dataUpdatedAt]);

  return <main className="page about-editorial-page" ref={root}>
    {query.isPending && <p className="about-shell" role="status">{wording("loading_academy_information")}</p>}
    {query.isError && <p className="about-shell error" role="alert">{message(query.error)}</p>}
    <Scene revision={query.dataUpdatedAt}><SiteLayout name="AcademyAbout">
      <Purpose rows={vision}/>
      {!!intro.length && <WhoWeAre rows={intro}/>}
      {!!timeline.length && <Foundation rows={timeline}/>}
      {!!philosophy.length && <Philosophy rows={philosophy}/>}
      {!!values.length && <Values rows={values}/>}
      {!!leadership.length && <Section className="about-leadership" label={wording("the_people_behind_the_vision")} lines={[wording("leadership_with_purpose")]}>
        <div className="about-portrait-grid">{leadership.map(profile => <LeadershipProfile key={profile.id} profile={profile}/>)}</div>
      </Section>}
      {!!coaches.length && <Coaches rows={coaches}/>}
      {!!facilities.length && <Facilities rows={facilities} address={address}/>}
      {!!journey.length && <Development rows={journey}/>}
      {!!why.length && <Benefits rows={why}/>}
      {cta && <Closing row={cta}/>}
    </SiteLayout></Scene>
  </main>;
}
