import {useState} from 'react';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {api, asset, message} from './api';
import {initial, menus, slots, words, useSections, pageKey, type Item, type Sections} from './SiteLayout';

type Media = {id:number; url:string; mime_type:string; filename:string};
export function LibraryPicker({onPick,accept='both'}:{onPick:(url:string,video:boolean)=>void;accept?:'image'|'video'|'both'}) {
  const [open,setOpen]=useState(false), [search,setSearch]=useState(''), [page,setPage]=useState(1);
  const result=useQuery({queryKey:['admin','media',page,search],enabled:open,
    queryFn:async()=> (await api.get<{data:Media[];meta:{last_page:number}}>('/admin/media',{params:{page,search}})).data});
  return <details className="library-picker" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>Choose from Media library</summary>
    <label>Search files<input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}}/></label>
    {result.isError && <p role="alert">{message(result.error)}</p>}
    {result.data?.data.map(m=>{
      const video=m.mime_type.startsWith('video/');
      if(accept!=='both' && video!==(accept==='video')) return null;
      return <button type="button" className="mini" key={m.id} onClick={()=>{onPick(m.url,video);setOpen(false)}}>
        {!video && <img src={asset(m.url)} alt="" loading="lazy"/>} {m.filename}</button>
    })}
    <div><button type="button" className="mini" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
      Page {page} of {result.data?.meta.last_page || 1}
      <button type="button" className="mini" disabled={page>=(result.data?.meta.last_page||1)} onClick={()=>setPage(page+1)}>Next</button></div>
  </details>
}

const readable=(name:string)=>name.replace(/_/g,' / ').replace(/([a-z])([A-Z])/g,'$1 $2');
const routes=['/','/about','/gallery','/contact','/book-demo','/school-programmes','/sports/indoor','/sports/outdoor',
  '/sports/performing-arts','/sports/chess','/events','/shop','/shop/cart','/privacy-policy','/terms-and-conditions'];

export default function SiteEditor(){
  const sections=useSections(true), client=useQueryClient();
  const [group,setGroup]=useState('Navigation'),[path,setPath]=useState('/');
  const [draft,setDraft]=useState<Sections[string]>(), [status,setStatus]=useState(''),[busy,setBusy]=useState(false);
  const [search,setSearch]=useState('');
  const [find,setFind]=useState('');
  const name=group==='Page'?group+'_'+pageKey(path):group;
  const saved=sections.data?.[name];
  const originals=initial(name);
  const fixed=name==='Destinations'||name==='Pictures';
  const copy=!!words[name], menu=!!menus[name];
  const stored=saved?.items ?? originals;
  const items=draft?.items ?? (copy || fixed ? originals.map(o=>stored.find(i=>i.id===o.id)??o) : stored);
  const change=(next:Item[])=>{setStatus('');setDraft({items:next,revision:draft?.revision??saved?.revision??0})};
  function update(index:number,fields:Partial<Item>){change(items.map((item,i)=>i===index?{...item,...fields}:item))}
  function move(index:number,by:number){
    const next=items.slice();
    next.splice(index+by,0,...next.splice(index,1));change(next);
  }
  function add(kind:Item['kind']){
    change([...items,{kind,id:'new-'+crypto.randomUUID()}]);
  }
  function switchTo(next:string){
    if(draft&&!confirm('Discard your unsaved edits?'))return;
    setDraft(undefined);setGroup(next);setSearch('');setStatus('');
  }
  async function publish(){
    if(!draft)return;
    setBusy(true);
    try {
      const result=await api.put('/admin/site-sections/'+name,draft);
      client.setQueryData<Sections>(['admin','site-sections'],old=>({...old,[name]:result.data.data}));
      setDraft(undefined);setStatus('Published.');
      await client.invalidateQueries({queryKey:['site-sections']});
    }catch(e){setStatus(message(e))}
    finally{setBusy(false)}
  }
  if(sections.isPending)return <p>Loading editor…</p>;
  if(sections.isError)return <p role="alert">{message(sections.error)}</p>;
  return <div className="website-editor">
    <h1>Website editor</h1>
    <p>Use Website content for page copy, Settings for brand and hero media, and the individual collections for records. Edit menus, layouts and other text here.</p>
    <label>Find a heading or label across the site
      <input type="search" value={find} onChange={e=>setFind(e.target.value)} placeholder="Search text and labels"/>
    </label>
    {find.trim() && <div>{Object.keys(words).filter(key=>initial(key).some(entry=>
      [entry.body,sections.data?.[key]?.items.find(x=>x.id===entry.id)?.body].some(value=>value?.toLowerCase().includes(find.trim().toLowerCase()))
    )).map(key=><button className="mini" disabled={busy} key={key} onClick={()=>switchTo(key)}>{readable(key)}</button>)}
      <p>For descriptions and programme copy, search Website content and Sports programmes.</p></div>}
    <label>Area<select disabled={busy} value={group} onChange={e=>switchTo(e.target.value)}>
      {Object.entries({'Menus and links':[...Object.keys(menus),'Destinations','Pictures'],'Section order':Object.keys(slots),'Individual pages':['Page'],'Text and labels':Object.keys(words)}).map(([title,list])=>
        <optgroup label={title} key={title}>{list.map(g=><option key={g} value={g}>{readable(g)}</option>)}</optgroup>)}
    </select></label>
    {group==='Page'&&<label>Page path (for example /sports/chess)
      <input disabled={busy||!!draft} list="paths" value={path} onChange={e=>{setPath(e.target.value);setStatus('')}}/>
      <small>Move a section above or below Original page. Hide the original to show only your own sections.</small>
      <datalist id="paths">{routes.map(p=><option key={p}>{p}</option>)}</datalist></label>}
    {copy&&<label>Find text in this area<input value={search} onChange={e=>setSearch(e.target.value)}/></label>}
    <fieldset disabled={busy}>
      {items.map((item,i)=>{
        const patch=(fields:Partial<Item>)=>update(i,fields);
        const field=(key:'title'|'url'|'alt'|'label',label:string)=><label>{label}
          <input value={item[key]??''} onChange={e=>patch({[key]:e.target.value})}/></label>;
        const original=originals.find(o=>o.id===item.id);
        if(name==='Destinations')return <div key={item.id}>{field('url',readable(item.id))}</div>;
        if(name==='Pictures')return <details key={item.id}><summary>{readable(item.id)}</summary>
          {item.media ? <><img src={asset(item.media)} alt=""/>{field('alt','Image description')}
            <button className="mini" onClick={()=>patch({media:undefined})}>Use automatic image</button></> : <p>Using automatic image</p>}
          <LibraryPicker accept="image" onPick={media=>patch({media})}/>
        </details>;
        if(copy && !((original?.body||'')+' '+(item.body||'')).toLowerCase().includes(search.toLowerCase()))return null;
        if(copy)return <label key={item.id}>{original?.body}
          <textarea rows={2} value={item.body??''} onChange={e=>patch({body:e.target.value})}/>
          <button className="mini" onClick={()=>patch({body:original?.body})}>Restore text</button></label>;
        return <div key={item.id}>
          <strong>{i+1}. {item.title||item.kind} {item.hidden?'(hidden)':''}</strong>
          <button className="mini" disabled={!i} onClick={()=>move(i,-1)}>Move up</button>
          <button className="mini" disabled={i===items.length-1} onClick={()=>move(i,1)}>Move down</button>
          <button className="mini" onClick={()=>patch({hidden:!item.hidden})}>{item.hidden?'Show':'Hide'}</button>
          <button className="mini" onClick={()=>change(items.filter((_,j)=>i!==j))}>Remove</button>
          {(menu||item.kind!=='slot')&&<details open={!original}>
            <summary>Edit {item.kind==='slot'?'dropdown':item.kind}</summary>
            {field('title',menu?'Menu label':'Heading')}
            {item.kind==="faqs"&&<p>Manage questions, answers and their display order under FAQs.</p>}
            {!menu&&<>
              <label>Body<textarea rows={4} value={item.body??''} onChange={e=>patch({body:e.target.value})}/></label>
              {item.media&&<>{/\.mp4$/i.test(item.media)?<video controls src={asset(item.media)}/>:<img src={asset(item.media)} alt={item.alt||''}/>}<p>{item.media}</p><button className="mini" onClick={()=>patch({media:undefined})}>Remove media</button></>}
              <LibraryPicker onPick={media=>patch({media})}/>
              {field('alt','Image description or video label')}{field('label','Button label')}
            </>}
            {item.kind!=='slot'&&field('url','Destination (page path or HTTPS URL)')}
          </details>}
        </div>
      })}
      {!copy&&!fixed&&originals.filter(o=>!items.some(it=>it.id===o.id)).map(o=>
        <button key={o.id} className="mini" onClick={()=>change([...items,o])}>Restore {o.title}</button>)}
      {menu?<button className="mini" onClick={()=>add('link')}>Add link</button>:!copy&&!fixed&&<>
        <button className="mini" onClick={()=>add('text')}>Add section</button>
        <button className="mini" onClick={()=>add('banner')}>Add banner</button>
        <button className="mini" onClick={()=>add('faqs')}>Add published FAQs</button>
      </>}
    </fieldset>
    <div className="website-actions">
      <button className="button" disabled={busy||!draft||(group==='Page'&&!routes.includes(path)&&!/^\/(category|sports|events|shop)\/[a-zA-Z0-9_-]{1,90}$/.test(path))} onClick={publish}>{busy?'Saving…':'Publish changes'}</button>
      <button className="mini" disabled={busy||!draft} onClick={()=>{setDraft(undefined);setStatus('')}}>Discard</button>
      <button className="mini" disabled={busy} onClick={()=>change(originals)}>Restore defaults</button>
      <span role="status">{status}</span>
    </div>
  </div>
}
