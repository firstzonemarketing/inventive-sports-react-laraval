import {createContext, Fragment, Children, useContext, type ReactNode} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Link, NavLink, useLocation} from 'react-router-dom';
import {get, asset, isPreview, useShopEnabled, useSchoolProgrammesEnabled} from './api';
import catalog from './websiteDefaults.json';
import './site-layout.css';

export type Item = {
  id: string; kind: 'slot'|'link'|'faqs'|'banner'|'text'|'copy';
  title?: string; body?: string; media?: string; alt?: string;
  label?: string; url?: string; hidden?: boolean;
};
export type Sections = Record<string, {revision: number; items: Item[]}>;
const Content = createContext<Sections>({});
export const slots: Record<string,string[]> = catalog.layouts;
export const words: Record<string,Record<string,string>> = catalog.defaults;
const menu = (pairs: string[][]):Item[] => pairs.map(([id,title,url]) =>
  ({id, title, url, kind: id === 'sports' ? 'slot' : 'link'}));
export const menus: Record<string,Item[]> = {
  Navigation: menu([['home','Home','/'],['about','About','/about'],['sports','Sports'],
    ['gallery','Gallery','/gallery'],['shop','Shop','/shop'],['events','Events','/events'],['contact','Contact','/contact']]),
  FooterLinks: menu([['about','About Us','/about'],['schools','School Programmes','/school-programmes'],
    ['gallery','Gallery','/gallery'],['shop','Shop','/shop'],['events','Events','/events']]),
  LegalLinks: menu([['privacy','Privacy Policy','/privacy-policy'],['terms','Terms','/terms-and-conditions']]),
};

const destinations:Record<string,string>=catalog.links;
const pictureNames=['Home_chess','Home_creative','Chess_hero','Chess_player','Chess_coach',
  ...['badminton','football','cricket','basketball','skating','dance','music','theatre'].flatMap(slug=>[slug+'_hero',slug+'_secondary'])];
export function useDestination(){
  const entries=useContext(Content).Destinations?.items;
  return (id:string)=>entries?.find(item=>item.id===id)?.url || destinations[id];
}
export function usePicture(){
  const entries=useContext(Content).Pictures?.items;
  return (id:string)=>{
    const item=entries?.find(i=>i.id===id);
    return item?.media ? {image_url:item.media,title:item.alt||''} : undefined;
  };
}
export function initial(name:string):Item[] {
  if(name.startsWith('Page_')) return [{id:'original',kind:'slot',title:'Original page'}];
  if(name==='Destinations')return Object.entries(destinations).map(([id,url])=>({id,url,kind:'link',title:id}));
  if(name==='Pictures')return pictureNames.map(id=>({id,kind:'slot'}));
  if (menus[name]) return menus[name];
  if (slots[name]) return slots[name].map(title => ({id:title.replaceAll(' ','-'), kind:'slot', title}));
  return Object.entries(words[name] || {}).map(([id,body]) => ({id,body,kind:'copy'}));
}

export function useSections(admin=false) {
  return useQuery({queryKey:admin?['admin','site-sections']:['site-sections'],queryFn:()=>get<Sections>(admin?'/admin/site-sections':'/site-sections'),enabled:!isPreview,
    refetchInterval: isPreview ? false : 15000});
}
export function Website({children}:{children:ReactNode}) {
  const {data,isPending} = useSections();
  const admin = useLocation().pathname.startsWith('/admin');
  // Wait for published visibility and order before mounting interactive sections.
  if (isPending && !admin && !isPreview) return <div className="site-loading" role="status" aria-label="Loading website"/>;

  return <Content.Provider value={data || {}}>{children}</Content.Provider>;
}
export function useWording(name:string) {
  const items = useContext(Content)[name]?.items;
  return (id:string) => {
    const entry = items?.find(item=>item.id===id);
    const fallback = words[name][id];
    if (!entry) return fallback;
    if (!entry.body) return '';
    return fallback.match(/^\s*/)![0] + entry.body.trim() + fallback.match(/\s*$/)![0];
  };
}
export function SiteMenu({name,sports}:{name:string;sports?:(label:string)=>ReactNode}) {
  const shop = useShopEnabled(), school = useSchoolProgrammesEnabled();
  const links = (useContext(Content)[name]?.items ?? menus[name]).filter(item=>
    !item.hidden && (shop || !/^\/shop(?:\/|$)/.test(item.url || '')) &&
    (school || !/^\/(school-programmes|schools)(?:\/|$)/.test(item.url || '')));
  const Anchor = name==='Navigation' ? NavLink : Link;
  return <>{links.map((item,i)=><Fragment key={item.id}>
    {i>0 && name==='LegalLinks' && ' · '}
    {item.id==='sports' ? sports?.(item.title || 'Sports') :
      item.url && <Anchor to={item.url}>{item.title}</Anchor>}
  </Fragment>)}</>;
}

function PublishedQuestions(){
  const query=useQuery({queryKey:['faqs'],queryFn:()=>get<{id:number;question:string;answer:string}[]>('/faqs')});
  return <div className="faq-list">{query.data?.map(row=>
    <details key={row.id}><summary>{row.question}</summary><p>{row.answer}</p></details>)}</div>;
}

export function SiteLayout({name,children}:{name:string;children?:ReactNode}) {
  const items = useContext(Content)[name]?.items;
  if (!items) return <>{children}</>;
  const nodes:ReactNode[]=[];
  Children.forEach(children, child=>{nodes.push(child)});
  const originals = initial(name);
  return <>{items.map(item=>{
    if(item.hidden) return null;
    if(item.kind==='slot') return <Fragment key={item.id}>{nodes[originals.findIndex(x=>x.id===item.id)]}</Fragment>;
    const src=asset(item.media || undefined);
    return <section key={item.id} className={'site-block site-'+item.kind}>
      {src && (/\.mp4$/i.test(src) ? <video controls playsInline preload="metadata" aria-label={item.alt} src={src}/> :
        <img loading="lazy" src={src} alt={item.alt || ''}/>)}
      <div>{item.title && <h2>{item.title}</h2>}{item.body && <p>{item.body}</p>}
        {item.kind==="faqs" && <PublishedQuestions/>}
        {item.url && item.label && <Link to={item.url} className="button">{item.label}</Link>}</div>
    </section>;
  })}</>;
}
export function pageKey(path:string) {
  return path==='/' ? 'Home' : path.replace(/^\//,'').replace(/\//g,'_').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,105);
}
export function PageLayout({children}:{children:ReactNode}){
  return <SiteLayout name={'Page_'+pageKey(useLocation().pathname)}>{children}</SiteLayout>;
}
