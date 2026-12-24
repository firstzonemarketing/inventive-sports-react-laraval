import {useWording} from './SiteLayout';
import {useEffect, useMemo, useRef, useState} from 'react';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {get} from './api';
import {MediaImage} from './MediaImage';
import {useQuery} from '@tanstack/react-query';
import './achievements.css';

gsap.registerPlugin(ScrollTrigger);

type Partner = {name: string; image: string};
type AboutEntry = {kind: string; title: string; subtitle?: string; image_url?: string};

const format = new Intl.NumberFormat('en-IN');

function PartnerList({partners, duplicate = false}: {partners: Partner[]; duplicate?: boolean}) {
  return <ul className="partner-list" aria-hidden={duplicate || undefined}>
    {partners.map((partner, index) => <li key={index}>
      <MediaImage url={partner.image} alt={duplicate ? '' : partner.name}
        width={250} height={130} decoding="async"/>
    </li>)}
  </ul>;
}

export function AcademyAchievements() {
  const wording = useWording("Achievements_AcademyAchievements");

  const about = useQuery({queryKey: ['homepage-media'], queryFn: () => get<AboutEntry[]>('/homepage-media')});
  const achievements = useMemo(() => (about.data ?? [])
    .filter(entry => entry.kind === 'achievement')
    .map(entry => ({label: entry.title, value: Number(entry.subtitle)})), [about.data]);
  const partners = (about.data ?? []).flatMap(entry => entry.kind === 'partner' && entry.image_url
    ? [{name: entry.title, image: entry.image_url}]
    : []);
  const counters = useRef<HTMLDListElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const list = counters.current;
    if (!list) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const numbers = Array.from(list.querySelectorAll<HTMLElement>('[data-achievement-value]'));
      const timeline = gsap.timeline({scrollTrigger: {trigger: list, start: 'top 85%', once: true}});
      achievements.forEach(({value}, index) => {
        const node = numbers[index];
        const counter = {value: 0};
        timeline.to(counter, {
          value,
          duration: 1.22,
          ease: 'power2.out',
          onUpdate: () => { node.textContent = format.format(Math.round(counter.value)); },
        }, index * .07);
      });
      return () => {
        numbers.forEach((node, index) => { node.textContent = format.format(achievements[index].value); });
      };
    }, list);
    return () => media.revert();
  }, [achievements]);

  if (!achievements.length && !partners.length) return null;

  return <section id="academy-achievements" tabIndex={-1} className="academy-achievements" aria-labelledby="achievement-title">
    {achievements.length > 0 && <div className="container achievement-metrics">
      <h2 id="achievement-title" className="section-title">{wording("academy_achievements")}</h2>
      <dl ref={counters} className="achievement-row">
        {achievements.map(({label, value}) => <div key={label} className="achievement">
          <dt>{label}</dt>
          <dd>
            <span className="sr-only">{format.format(value)}+</span>
            <span aria-hidden="true"><span data-achievement-value>{format.format(value)}</span><span className="achievement-plus">+</span></span>
          </dd>
        </div>)}
      </dl>
    </div>}
    {partners.length > 0 && <div className="partner-band" aria-labelledby="partners-title">
      <div className="container">
        <div className="partner-heading">
          <h3 id="partners-title">{wording("trusted_partners")}</h3>
          <button type="button" className="partner-motion-toggle" onClick={() => setPaused(current => !current)}
            aria-controls="partner-logos">{paused ? wording("resume_logo_scroll") : wording("pause_logo_scroll")}</button>
        </div>
        <div id="partner-logos" className="partner-viewport" data-paused={paused}>
          <div className="partner-track"><PartnerList partners={partners}/><PartnerList partners={partners} duplicate/></div>
        </div>
      </div>
    </div>}
  </section>;
}
