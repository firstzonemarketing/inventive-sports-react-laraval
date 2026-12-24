import SiteEditor, {LibraryPicker} from './SiteEditor';
import MediaLibrary from './MediaLibrary';
import {MediaImage, useMediaSettings} from './MediaImage';
import AdminControls from './AdminControls';
import {InvitationCard, useInvitationClock, type InvitationDetails} from './EventInvitations';
import {useEffect,useState,type FormEvent} from 'react';import {Link,NavLink,Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';import {useQuery,useQueryClient} from '@tanstack/react-query';import {api,asset,csrf,get,message,useShopEnabled} from './api';
type Row=Record<string,any>;type Field={key:string;label:string;type?:string;options?:string[]};const f=(key:string,label:string,type='text',options?:string[]):Field=>({key,label,type,options});const statuses=['New','Contacted','Demo Scheduled','Confirmed','Completed','Cancelled'];const marketplaceStatuses=['New','Contacted','Confirmed','Completed','Cancelled'];
const aboutKinds=['vision','mission','intro','timeline','philosophy','values','leadership','coaches','facilities','why','journey','schools','cta','achievement','partner'];
const mediaSlots = ['logo_url','favicon_url','apple_touch_icon','hero_video','hero_poster','home_welcome_image','home_skating_image','home_chess_image','school_programmes_image','fallback_image'];
const cfg:Record<string,{title:string;fields:Field[];columns:string[];readonly?:boolean;noCreate?:boolean}>={
'demo-bookings':{title:'Demo bookings',fields:[f('status','Status','select',statuses),f('preferred_demo_date','Demo date','date'),f('admin_remarks','Internal remarks','textarea')],columns:['booking_reference','full_name','school_name','contact_number','email','sport','status','created_at'],noCreate:true},
'contact-enquiries':{title:'Contact enquiries',fields:[f('status','Status','select',statuses),f('admin_remarks','Remarks','textarea')],columns:['full_name','email','contact_number','message','status','created_at'],noCreate:true},
'school-enquiries':{title:'School enquiries',fields:[f('status','Status','select',statuses),f('admin_remarks','Remarks','textarea')],columns:['full_name','school_name','email','contact_number','message','status'],noCreate:true},
'sports/categories':{title:'Sports categories',fields:[f('name','Name'),f('slug','Slug'),f('description','Description','textarea'),f('image_url','Category image URL'),f('file','Upload image','file'),f('display_order','Display order','number'),f('published','Published','checkbox')],columns:['name','slug','display_order','published']},
'sports':{title:'Sports programmes',fields:[f('category_id','Category','category'),f('name','Name'),f('slug','Slug'),f('description','Description','textarea'),f('methodology','Methodology','textarea'),f('benefits','Benefits','textarea'),f('age_groups','Age groups'),f('image_url','Image URL'),f('file','Upload image','file'),f('display_order','Display order','number'),f('published','Published','checkbox')],columns:['name','slug','category_id','published','display_order']},
'gallery':{title:'Gallery',fields:[f('programme_slug','Programme only (leave blank for general gallery)','select',["badminton","football","cricket","basketball","skating","dance","music","theatre"]),f('photo_credit','Photographer'),f('photo_source','Photo source (HTTPS)'),f('photo_license','Photo licence','select',['Public domain','CC0','CC BY 2.0','CC BY-SA 4.0']),f('title','Title'),f('category','Category','select',['Indoor Games','Outdoor Games','Performing Arts','Events','Training Sessions','Tournaments','School Activities','Academy Events','Student Achievements']),f('media_type','Media type','select',['image','video']),f('image_url','Media URL'),f('file','Upload photo or video','media'),f('display_order','Display order','number'),f('published','Published','checkbox')],columns:['title','category','image_url','published']},
'about-sections':{title:'About page content',fields:[f('kind','Section','select',aboutKinds),f('title','Title / name'),f('subtitle','Subtitle / role / achievement count'),f('body','Text or biography','textarea'),f('image_url','Image URL'),f('file','Upload photo','file'),f('display_order','Display order','number'),f('published','Published','checkbox')],columns:['kind','title','subtitle','display_order','published']},
'faqs':{title:'FAQs',fields:[f('question','Question'),f('answer','Answer','textarea'),f('display_order','Display order','number'),f('published','Published','checkbox')],columns:['question','answer','published']},
 'testimonials':{title:'Testimonials',fields:[f('display_order','Display order','number'),f('name','Name'),f('role','Role'),f('quote','Quote','textarea'),f('rating','Rating (1–5)','number'),f('source_url','Review source URL','url'),f('published','Published','checkbox')],columns:['name','role','rating','quote','published']},
'content':{title:'Website content',fields:[f('slug','Content key (including SEO keys)'),f('value','Content','textarea')],columns:['slug','value']},
'settings':{title:'Settings',fields:[f('key','Setting','select',['phone','email','address','instagram','facebook',...mediaSlots]),f('value','Value or media URL','textarea'),f('file','Upload media','media')],columns:['key','value']},
'product-categories':{title:'Product categories',fields:[f('display_order','Display order','number'),f('name','Name'),f('slug','Slug')],columns:['name','slug']},
'products':{title:'Products',fields:[f('display_order','Display order','number'),f('name','Name'),f('slug','Slug'),f('category_id','Category','product-categories'),f('description','Description','textarea'),f('price','Price (INR)','number'),f('stock','Stock quantity','number'),f('image_url','Cover image URL'),f('file','Upload cover image','file'),f('published','Published','checkbox'),f('featured','Featured','checkbox')],columns:['name','price','stock','published','featured']},
'product-images':{title:'Product images',fields:[f('display_order','Display order','number'),f('product_id','Product','products'),f('image_url','Image URL'),f('file','Upload image','file'),f('alt_text','Alt text')],columns:['product_id','alt_text','image_url']},
'orders':{title:'Order enquiries',fields:[f('status','Status','select',marketplaceStatuses),f('admin_remarks','Internal remarks','textarea')],columns:['reference','full_name','email','status','created_at'],noCreate:true},
'event-categories':{title:'Event categories',fields:[f('display_order','Display order','number'),f('name','Name'),f('slug','Slug')],columns:['name','slug']},
'events':{title:'Events',fields:[f('display_order','Display order','number'),
  f('name','Name'), f('slug','Slug'), f('category_id','Category','event-categories'),
  f('description','Description','textarea'), f('venue','Venue name'), f('location','Location / address'),
  f('starts_at','Starts (IST)','datetime-local'), f('ends_at','Ends (IST)','datetime-local'),
  f('end_time_confirmed','Show end time to visitors','checkbox'),
  f('schedule','Schedule','textarea'), f('rules','Rules','textarea'),
  f('age_categories','Age categories'), f('eligibility','Eligibility','textarea'),
  f('registration_fee','Registration fee'), f('prizes','Prizes','textarea'),
  f('registration_deadline','Registration deadline (IST)','datetime-local'),
  f('registration_url','External registration link (optional)','url'),
  f('image_url','Poster URL'), f('file','Upload invitation poster','file'),
  f('published','Published','checkbox'), f('featured','Featured','checkbox'),
  f('registration_open','Enable registration','checkbox'),
],columns:['id','name','starts_at','location','published','featured','registration_open']},
'event-images':{title:'Event gallery images',fields:[f('display_order','Display order','number'),f('event_id','Event','events'),f('image_url','Image URL'),f('file','Upload gallery image','file'),f('alt_text','Alt text')],columns:['event_id','alt_text','image_url']},
'event-registrations':{title:'Participant registrations',fields:[f('status','Status','select',marketplaceStatuses),f('admin_remarks','Internal remarks','textarea')],columns:['event_id','full_name','email','contact_number','status','created_at'],noCreate:true},
'activity-logs':{title:'Activity logs',fields:[],columns:['user_id','action','resource','record_id','created_at'],readonly:true}};
const shopResources = ['product-categories','products','product-images','orders'];
const eventResources = ['event-categories','events','event-images','event-registrations'];
const relationshipSources: Record<string,string> = {category:'sports/categories','product-categories':'product-categories',
  'event-categories':'event-categories',products:'products',events:'events'};

const urlKey=(s:string)=>s.replace('/','~');const readable=(v:any)=>v===null||v===undefined?'—':typeof v==='boolean'?(v?'Yes':'No'):typeof v==='object'?(v.name||JSON.stringify(v)):String(v);
function AdminBrand() {
  const {data} = useQuery({queryKey: ['settings'], queryFn: () => get<{logo_url?: string}>('/settings')});
  return <Link className="admin-brand" to="/" aria-label="Inventive Sports home">
    {data?.logo_url ? <MediaImage url={data.logo_url} useFallback={false} alt="Inventive Sports & Performing Arts"/> : <span>Inventive Sports</span>}
  </Link>;
}

function Login({onDone}: {onDone: () => void}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await csrf();
      await api.post('/admin/login', {email: email.trim(), password});
      onDone();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return <main className="login">
    <form onSubmit={signIn} aria-labelledby="admin-login-title" aria-busy={busy}>
      <AdminBrand/><span className="eyebrow">ADMIN LOGIN</span>
      <h1 id="admin-login-title">Welcome back.</h1>
      <label htmlFor="admin-email">Email
        <input id="admin-email" name="email" type="email" autoComplete="username" maxLength={150}
          required value={email} onChange={event => setEmail(event.target.value)}/>
      </label>
      <label htmlFor="admin-password">Password
        <input id="admin-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" maxLength={255}
          required value={password} onChange={event => setPassword(event.target.value)}/>
      </label>
      <button className="login-password-toggle" type="button" aria-controls="admin-password"
        onClick={() => setShowPassword(visible => !visible)}>{showPassword ? 'Hide password' : 'Show password'}</button>
      {error && <p role="alert" className="login-error">{error}</p>}
      <button className="button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <Link className="login-back" to="/">← Public website</Link>
    </form>
  </main>;
}
function Dashboard(){const q=useQuery({queryKey:['admin','dashboard'],queryFn:()=>get<Row>('/admin/dashboard')});if(q.isPending)return <p>Loading dashboard…</p>;if(q.isError)return <p className="error">{message(q.error)}</p>;const d=q.data;return <><h1>Dashboard</h1><div className="stats">{Object.entries(d.counts||{}).map(([k,v])=><div className="stat" key={k}><span>{k.replace(/_/g,' ')}</span><strong>{String(v)}</strong></div>)}</div><h2>Monthly booking trends</h2><div className="trend">{(d.monthly||[]).map((r:Row)=><div key={r.month}><span>{r.total}</span><i style={{height:Math.max(3,Number(r.total)/Math.max(1,...d.monthly.map((x:Row)=>Number(x.total)))*110)}}/><span>{r.month}</span></div>)}</div><h2>Recent demo bookings</h2><div className="admin-table-wrap"><table><thead><tr><th>Reference</th><th>Name</th><th>Status</th></tr></thead><tbody>{(d.recent||[]).map((r:Row)=><tr key={r.id}><td>{r.booking_reference}</td><td>{r.full_name}</td><td>{r.status}</td></tr>)}</tbody></table></div></>}
function AdminInvitationPreview({values, poster}: {values: Row; poster?: string}) {
  const {data: settings} = useMediaSettings();
  const now = useInvitationClock();
  const event: InvitationDetails = {
    name: values.name, slug: values.slug, description: values.description,
    location: values.location, venue: values.venue, age_categories: values.age_categories,
    eligibility: values.eligibility, registration_fee: values.registration_fee,
    prizes: values.prizes, featured: values.featured,
    registration_available: values.registration_open,
    starts_at: values.starts_at ? values.starts_at + ':00+05:30' : '',
    ends_at: values.ends_at ? values.ends_at + ':00+05:30' : '',
    registration_deadline: values.registration_deadline ? values.registration_deadline + ':00+05:30' : '',
  };
  return <InvitationCard event={event} logo={settings?.logo_url} poster={poster} now={now} preview/>;
}

function Editor({resource,row,onClose}:{resource:string;row:Row;onClose:()=>void}){const config=cfg[resource],client=useQueryClient();const [values,setValues]=useState<Row>(()=>Object.fromEntries(config.fields.filter(x=>x.type!=='file'&&x.type!=='media').map(x=>[x.key,row[x.key]??(x.type==='checkbox'?x.key==='end_time_confirmed'||!(shopResources.includes(resource)||eventResources.includes(resource)||resource==='about-sections'):x.type==='number'&&x.key!=='price'&&x.key!=='rating'?0:x.key==='media_type'?'image':'')])));const [file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),[err,setErr]=useState('');const [filePreview,setFilePreview]=useState('');
const [invitationPreview, setInvitationPreview] = useState(false);
useEffect(()=>{
  if (!file) { setFilePreview(''); return; }
  const url=URL.createObjectURL(file);
  setFilePreview(url);
  return ()=>URL.revokeObjectURL(url);
},[file]);
const currentMedia=resource==='settings' && mediaSlots.includes(row.key)
  ? row.value
  : row.image_url;
const previewSrc=file ? filePreview : asset(currentMedia);
const videoPreview=file ? file.type==='video/mp4' : row.media_type==='video' || row.key==='hero_video';
const source = config.fields.map(field => relationshipSources[field.type || '']).find(Boolean);
const cats = useQuery({
  queryKey: ['admin','relationship-options',source],
  queryFn: async () => {
    const rows: Row[] = [];
    let page = 1;
    while (source) {
      const response = await api.get(`/admin/${source}`, {params: {per_page:100,page}});
      rows.push(...response.data.data);
      if (page >= response.data.meta.last_page) break;
      page++;
    }
    return rows;
  },
  enabled: !!source,
});
const orderItems = useQuery({queryKey:['admin','orders',row.id,'items'],queryFn:()=>get<Row[]>(`/admin/orders/${row.id}/items`),enabled:resource==='orders'&&!!row.id});const save=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setErr('');try{const payload={...values};if(file&&(resource!=='settings'||mediaSlots.includes(payload.key))){const fd=new FormData();fd.append('file',file);const res=await api.post('/admin/uploads',fd);payload[resource==='settings'?'value':'image_url']=res.data.data.url;if(resource==='gallery')payload.media_type=file.type==='video/mp4'?'video':'image';}if(row.id)await api.patch(`/admin/${resource}/${row.id}`,payload);else await api.post(`/admin/${resource}`,payload);await client.invalidateQueries();onClose()}catch(e){setErr(message(e))}finally{setBusy(false)}};return <form className="admin-editor" onSubmit={save}><h2>{row.id?'Edit':'Add'} {config.title}</h2>
{resource==='orders'&&<div><h3>Requested items</h3>{orderItems.isPending?<p>Loading items…</p>:orderItems.isError?<p className="error">{message(orderItems.error)}</p>:<ul>{orderItems.data?.map(item=><li key={item.id}>{item.product_name} · {item.quantity} × ₹{item.price}</li>)}</ul>}</div>}
{resource==='events' && <details className="admin-invitation-preview" onToggle={e => setInvitationPreview(e.currentTarget.open)}>
  <summary>Preview invitation</summary>
  {invitationPreview && <AdminInvitationPreview values={values} poster={file ? filePreview : asset(values.image_url)}/>}
</details>}
{resource!=='events' && previewSrc && (videoPreview
  ? <video className="admin-image-preview" src={previewSrc} controls preload="metadata" aria-label="Video preview"/>
  : <img className="admin-image-preview" src={previewSrc} alt="Image preview"/>)}

{config.fields.some(x=>x.key==="file") && (resource!=="settings" || mediaSlots.includes(values.key)) && <LibraryPicker onPick={(url,video)=>{setFile(null);setValues({...values,[resource==="settings"?"value":"image_url"]:url,...(resource==="gallery"?{media_type:video?"video":"image"}:{})})}} accept={resource==="gallery"?"both":resource==="settings"&&values.key==="hero_video"?"video":"image"}/>}
{cats.isError&&<p className="error">{message(cats.error)}</p>}{config.fields.filter(x=>resource!=='settings'||x.key!=='file'||mediaSlots.includes(values.key)).map(x=><label key={x.key}>{x.label}{x.type==='textarea'?<textarea rows={3} value={values[x.key]} onChange={e=>setValues({...values,[x.key]:e.target.value})}/>:x.type==='checkbox'?<input type="checkbox" checked={!!values[x.key]} onChange={e=>setValues({...values,[x.key]:e.target.checked})}/>:x.type==='file'||x.type==='media'?<input type="file" accept={resource==='settings'&&values.key==='hero_video'?'video/mp4':x.type==='media'&&resource!=='settings'?'image/jpeg,image/png,image/webp,video/mp4':'image/jpeg,image/png,image/webp'} onChange={e=>setFile(e.target.files?.[0]||null)}/>:x.type==='select'||!!relationshipSources[x.type || '']?<select aria-label={x.label} value={values[x.key]} onChange={e=>setValues({...values,[x.key]:e.target.value})}><option value="">Select…</option>{relationshipSources[x.type || '']?cats.data?.map(c=><option key={c.id} value={c.id}>{c.name}</option>):x.options?.map(o=><option key={o}>{o}</option>)}</select>:<input type={x.type} step={x.key==='price'?'0.01':undefined} min={x.key==='price'||x.key==='stock'?0:undefined} value={values[x.key]} onChange={e=>setValues({...values,[x.key]:e.target.value})}/>}</label>)}{err&&<div className="error" role="alert">{err}</div>}<div className="actions"><button className="button" disabled={busy}>{busy?'Saving…':'Save'}</button><button type="button" className="button outline" onClick={onClose}>Cancel</button></div></form>}
function Resource(){
  const galleryMedia=useLocation().state?.galleryMedia;
  const {resource:route}=useParams();const resource=(route||'').replace('~','/');const shopEnabled=useShopEnabled();const config=shopResources.includes(resource)&&!shopEnabled?undefined:cfg[resource];const [eventFilter,setEventFilter]=useState('');const [aboutKind,setAboutKind]=useState('');const [search,setSearch]=useState(''),[status,setStatus]=useState(''),[sportFilter,setSportFilter]=useState(''),[date,setDate]=useState(''),[page,setPage]=useState(1),[edit,setEdit]=useState<Row|null>(null),[err,setErr]=useState('');const client=useQueryClient();useEffect(()=>{setPage(1);
  setEdit(resource==='gallery' && galleryMedia ? {
    image_url:galleryMedia.url, media_type:galleryMedia.mime_type.startsWith('video/')?'video':'image',
    title:galleryMedia.filename.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ')
  } : null);
  if(resource==='gallery' && galleryMedia)window.scrollTo(0,0);
  setErr('');setSearch('');setStatus('');setSportFilter('');setDate('');setEventFilter('');setAboutKind('')},[resource,galleryMedia]);const q=useQuery({queryKey:['admin',resource,page,search,status,sportFilter,date,eventFilter,aboutKind],queryFn:async()=> (await api.get(`/admin/${resource}`,{params:{page,search,status,sport_id:sportFilter,date,event_id:eventFilter,kind:aboutKind}})).data,enabled:!!config});const sports=useQuery({queryKey:['admin','sport-options'],queryFn:async()=> (await api.get('/admin/sports',{params:{per_page:100}})).data.data as Row[],enabled:resource==='demo-bookings'});if(!config)return <p>Page not found</p>;const rows=(q.data?.data||[]) as Row[];const remove=async(r:Row)=>{if(!window.confirm('Delete this record? This cannot be undone.'))return;try{await api.delete(`/admin/${resource}/${r.id}`);await client.invalidateQueries()}catch(e){setErr(message(e))}};const exportCsv=async()=>{try{const r=await api.get(`/admin/${resource}/export`,{responseType:'blob',params:{search,status,sport_id:sportFilter,date,event_id:eventFilter,kind:aboutKind}});const u=URL.createObjectURL(r.data);const a=document.createElement('a');a.href=u;a.download=`${resource}.csv`;a.click();URL.revokeObjectURL(u)}catch(e){setErr(message(e))}};return <><h1>{config.title}</h1><div className="admin-toolbar"><input aria-label="Search records" placeholder="Search records" value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}}/>{resource.includes('enquiries')||resource==='demo-bookings'?<select aria-label="Status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>:null}{resource==='about-sections'&&<select aria-label="About section" value={aboutKind} onChange={e=>{setAboutKind(e.target.value);setPage(1)}}><option value="">All sections</option>{aboutKinds.map(kind=><option key={kind}>{kind}</option>)}</select>}{resource==='event-registrations'&&<>
<input type="number" min="1" aria-label="Event ID" placeholder="Event ID" value={eventFilter} onChange={e=>{setEventFilter(e.target.value);setPage(1)}}/>
<button className="button outline" onClick={exportCsv}>Export CSV</button>
</>}{resource==='demo-bookings'&&<><select aria-label="Sport" value={sportFilter} onChange={e=>{setSportFilter(e.target.value);setPage(1)}}><option value="">All sports</option>{sports.data?.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><input type="date" aria-label="Submission date" value={date} onChange={e=>{setDate(e.target.value);setPage(1)}}/><button className="button outline" onClick={exportCsv}>Export CSV</button></>}{!config.noCreate&&!config.readonly&&<button className="button" onClick={()=>setEdit({})}>Add new</button>}</div>{edit&&<Editor key={`${resource}-${edit.id||'new'}`} resource={resource} row={edit} onClose={()=>setEdit(null)}/>} {err&&<p className="error">{err}</p>}{q.isError&&<p className="error">{message(q.error)}</p>}{q.isPending?<p>Loading…</p>:<div className="admin-table-wrap"><table><thead><tr>{config.columns.map(c=><th key={c}>{c.replace(/_/g,' ')}</th>)}{!config.readonly&&<th>Actions</th>}</tr></thead><tbody>{rows.map(r=><tr key={r.id}>{config.columns.map(c=><td key={c} title={readable(r[c])}>{readable(r[c])}</td>)}{!config.readonly&&<td><button className="mini" onClick={()=>setEdit(r)}>View / Edit</button><button className="mini" onClick={()=>remove(r)}>Delete</button></td>}</tr>)}</tbody></table>{!rows.length&&<p style={{padding:15}}>No matching records.</p>}</div>}<div className="pager"><button className="mini" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} of {q.data?.meta?.last_page||1}</span><button className="mini" disabled={page>=(q.data?.meta?.last_page||1)} onClick={()=>setPage(p=>p+1)}>Next</button></div></>}
export default function Admin(){const shopEnabled=useShopEnabled();const client=useQueryClient(),navigate=useNavigate();const user=useQuery({queryKey:['admin','me'],queryFn:()=>get<Row>('/admin/me'),retry:false});const [err,setErr]=useState('');if(user.isPending)return <div className="login">Checking session…</div>;if(!user.data)return <Login onDone={()=>{client.invalidateQueries({queryKey:['admin','me']});navigate('/admin')}}/>;return <div className="admin admin-shell"><aside className="admin-side"><AdminBrand/><NavLink end to="/admin">Dashboard</NavLink><NavLink to="/admin/controls">Site controls</NavLink><NavLink to="/admin/website">Website editor</NavLink><NavLink to="/admin/media">Media library</NavLink>{Object.entries(cfg).filter(([key])=>!shopResources.includes(key)&&!eventResources.includes(key)&&key!=='about-sections'&&key!=='gallery').map(([key,config])=><NavLink key={key} to={`/admin/manage/${urlKey(key)}`}>{config.title}</NavLink>)}
<h2>About Management</h2><NavLink to="/admin/manage/about-sections">About page content</NavLink><NavLink to="/admin/manage/gallery">Gallery media</NavLink>
{shopEnabled&&<><h2>Shop Management</h2>{shopResources.map(key=><NavLink key={key} to={`/admin/manage/${key}`}>{cfg[key].title}</NavLink>)}</>}
<h2>Events Management</h2>{eventResources.map(key=><NavLink key={key} to={`/admin/manage/${key}`}>{cfg[key].title}</NavLink>)}<Link to="/">Public website ↗</Link><button onClick={async()=>{try{await api.post('/admin/logout');client.removeQueries({queryKey:['admin']});navigate('/admin')}catch(e){setErr(message(e))}}}>Sign out</button></aside><main className="admin-main">{err&&<p className="error">{err}</p>}<Routes><Route path="/admin" element={<Dashboard/>}/><Route path="/admin/website" element={<SiteEditor/>}/><Route path="/admin/media" element={<MediaLibrary/>}/><Route path="/admin/controls" element={<AdminControls/>}/><Route path="/admin/manage/:resource" element={<Resource/>}/><Route path="*" element={<Dashboard/>}/></Routes></main></div>}
