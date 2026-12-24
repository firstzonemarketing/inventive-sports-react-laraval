import {useWording} from './SiteLayout';
import {useEffect, useRef, useState, type ReactNode} from 'react';
import {motion, useReducedMotion, useScroll} from 'framer-motion';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowUp} from 'lucide-react';
import {useLocation, useNavigationType} from 'react-router-dom';

gsap.registerPlugin(ScrollTrigger);

export function WordTitle({children}: {children: string}) {
  return <h2 className="section-title word-title" aria-label={children}>
    {children.split(/\s+/).map((word, index) => <span data-word key={index} aria-hidden="true">{word} </span>)}
  </h2>;
}

export function Scene({children, className = '', revision}: {children: ReactNode; className?: string; revision?: unknown}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({
      desktop: '(min-width: 901px)',
      mobile: '(max-width: 900px)',
      motion: '(prefers-reduced-motion: no-preference)',
    }, ({conditions}) => {
      const element = root.current;
      if (!conditions?.motion || !element) return;
      const desktop = conditions.desktop;
      const trigger = (node: Element) => ({trigger: node, start: 'top 93%', once: true});

      for (const heading of element.querySelectorAll('.word-title')) {
        gsap.from(heading.querySelectorAll('[data-word]'), {
          y: desktop ? 24 : 12, opacity: .22, duration: .48, stagger: .045, ease: 'power2.out',
          scrollTrigger: trigger(heading),
        });
      }
      for (const accent of element.querySelectorAll('.section-accent > span')) {
        gsap.from(accent, {scaleX: .2, duration: .5, scrollTrigger: trigger(accent)});
      }
      for (const node of element.querySelectorAll<HTMLElement>('[data-reveal]')) {
        const direction = node.dataset.reveal;
        const x = desktop ? (direction === 'left' ? -34 : direction === 'right' ? 34 : 0) : 0;
        gsap.from(node, {x, y: direction === 'down' ? -18 : x ? 0 : 18, opacity: .35,
          duration: .55, delay: Number(node.dataset.revealDelay || 0), ease: 'power2.out', scrollTrigger: trigger(node)});
      }
      if (desktop) {
        for (const frame of element.querySelectorAll('[data-mask]')) {
          gsap.from(frame, {clipPath: 'inset(6% 8% 12% 8% round 16px)', duration: .7,
            ease: 'power2.out', scrollTrigger: trigger(frame)});
        }
        if (navigator.hardwareConcurrency >= 6 && !matchMedia('(pointer: coarse)').matches) {
          for (const frame of element.querySelectorAll('[data-parallax]')) {
            const image = frame.querySelector('img');
            if (!image) continue;
            gsap.fromTo(image, {yPercent: -4}, {yPercent: 4, ease: 'none',
              scrollTrigger: {trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true}});
          }
        }
      }
      for (const line of element.querySelectorAll('[data-story-line]')) {
        gsap.fromTo(line, {scaleY: 0}, {scaleY: 1, ease: 'none',
          scrollTrigger: {trigger: line.parentElement, start: 'top 70%', end: 'bottom 70%', scrub: true}});
      }
      for (const node of element.querySelectorAll<HTMLElement>('[data-count]')) {
        const total = Number(node.dataset.count);
        const value = {number: 0};
        gsap.to(value, {number: total, duration: .65, ease: 'power2.out', scrollTrigger: trigger(node),
          onUpdate: () => { node.textContent = String(Math.round(value.number)); },
          onComplete: () => { node.textContent = String(total); }});
      }
      return () => {
        for (const node of element.querySelectorAll<HTMLElement>('[data-count]')) node.textContent = node.dataset.count || '';
      };
    }, root);
    return () => media.revert();
  }, [revision]);
  return <div ref={root} className={className}>{children}</div>;
}

const positions = new Map<string, number>();

export function ScrollChrome() {
  const wording = useWording("ScrollMotion_ScrollChrome");

  const {scrollY, scrollYProgress} = useScroll();
  const [showTop, setShowTop] = useState(false);
  const reduce = useReducedMotion();
  const location = useLocation();
  const navigation = useNavigationType();

  useEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    return () => { history.scrollRestoration = previous; };
  }, []);

  useEffect(() => {
    const position = navigation === 'POP' ? positions.get(location.key) || 0 : 0;
    const anchor = location.hash === '#programmes' ? document.getElementById('home-about') : null;
    if (anchor) {
      anchor.focus({preventScroll: true});
      anchor.scrollIntoView({behavior: 'instant'});
    } else {
      window.scrollTo({top: position, behavior: 'instant'});
    }
    const update = () => {
      const threshold = document.querySelector('.hero')?.getBoundingClientRect().height || 560;
      setShowTop(window.scrollY > threshold);
    };
    update();
    return scrollY.on('change', value => {
      positions.set(location.key, value);
      update();
    });
  }, [location.key, location.hash, navigation, scrollY]);

  return <>
    <motion.div className="scroll-progress" aria-hidden="true" style={{scaleX: scrollYProgress}}/>
    {showTop && <button type="button" className="back-to-top icon-btn" aria-label={wording("back_to_top")}
      onClick={() => window.scrollTo({top: 0, behavior: reduce ? 'instant' : 'smooth'})}><ArrowUp size={21}/></button>}
  </>;
}
