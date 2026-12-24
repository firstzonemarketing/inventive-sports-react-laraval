import {useWording, useDestination} from './SiteLayout';
import {useEffect} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {isPreview} from './api';

const brand = 'Inventive Sports & Performing Arts';
import pageMetadata from './page-metadata.json';
const pages: Record<string, string[]> = pageMetadata;

function label(slug: string) {
  return slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function meta(attribute: 'name' | 'property', key: string, value: string) {
  const tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`) || document.createElement('meta');
  tag.setAttribute(attribute, key);
  tag.content = value;
  if (!tag.isConnected) document.head.append(tag);
}

export function PageMetadata({copy, logo, favicon, appleTouchIcon, shopEnabled, schoolEnabled}: {copy: Record<string, string>; logo?: string; favicon?: string; appleTouchIcon?: string; shopEnabled: boolean; schoolEnabled: boolean}) {
  const location = useLocation();
  useEffect(() => {
    const icons = [['icon', favicon], ['apple-touch-icon', appleTouchIcon]].flatMap(([rel, href]) => {
      if (!href) return [];
      const icon = document.createElement('link');
      icon.rel = rel!;
      icon.href = href;
      document.head.append(icon);
      return [icon];
    });
    return () => icons.forEach(icon => icon.remove());
  }, [favicon, appleTouchIcon]);
  const path = location.pathname.replace(/\/$/, '') || '/';
  useEffect(() => {
    const pieces = path.split('/').filter(Boolean);
    const [group, slug] = pieces;
    const hiddenSchool = !schoolEnabled && ['/school-programmes', '/schools'].includes(path);
    const dynamic = pieces.length === 2 && ['sports', 'category', 'events', 'shop'].includes(group);
    const [defaultTitle, defaultDescription] = (!hiddenSchool && pages[path]) || (group === 'admin' ? ['Admin Dashboard', 'Inventive Sports administration.'] : dynamic
      ? [label(slug), `Explore ${label(slug)} ${group === 'sports' ? 'training and demo enquiries' : group === 'events' ? 'event information' : 'details'} at Inventive Sports & Performing Arts.`]
      : ['Page not found', 'Find programmes and academy information on the Inventive Sports website.']);
    const key = path === '/' ? 'home' : pieces.join('_').replaceAll('-', '_');
    const description = (!hiddenSchool && (copy[`seo_${key}_description`] || copy[`programme_${slug}_description`])) || defaultDescription;
    const title = `${(!hiddenSchool && copy[`seo_${key}_title`]) || defaultTitle} | ${brand}`;
    const origin = import.meta.env.VITE_SITE_URL || (isPreview ? 'https://www.inventivesports.co' : window.location.origin);
    const canonical = new URL(path, origin).href;
    const canonicalTag = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') || document.createElement('link');
    canonicalTag.rel = 'canonical';
    canonicalTag.href = canonical;
    if (!canonicalTag.isConnected) document.head.append(canonicalTag);
    document.title = title;
    meta('name', 'description', description);
    meta('property', 'og:title', title);
    meta('property', 'og:description', description);
    meta('property', 'og:url', canonical);
    meta('property', 'og:type', 'website');
    if (logo) meta('property', 'og:image', new URL(logo, origin).href);
    else document.head.querySelector('meta[property="og:image"]')?.remove();
    meta('name', 'robots', isPreview || group === 'admin' || (group === 'shop' && !shopEnabled) || hiddenSchool || (!pages[path] && !dynamic) ? 'noindex, nofollow' : 'index, follow');
  }, [path, copy, logo, shopEnabled, schoolEnabled]);
  return null;
}

export function Breadcrumbs({title, parent}: {title: string; parent?: {title: string; href: string}}) {
  const destination = useDestination();
  const wording = useWording("PageMetadata_Breadcrumbs");

  return <nav className="breadcrumbs" aria-label={wording("breadcrumb")}>
    <ol><li><Link to={destination("Breadcrumbs_home")}>{wording("home")}</Link></li>{parent && <li><Link to={parent.href}>{parent.title}</Link></li>}<li aria-current="page">{title}</li></ol>
  </nav>;
}
