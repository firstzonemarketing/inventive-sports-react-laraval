import {useWording, SiteLayout, useDestination} from './SiteLayout';
import {MediaImage} from './MediaImage';
import {useEffect, useState, type FormEvent, type ReactNode} from 'react';
import {Link, useLocation, useParams} from 'react-router-dom';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {ArrowUpRight, CalendarDays, Package, ShoppingCart} from 'lucide-react';
import {api, asset, csrf, get, isPreview, message, useShopEnabled} from './api';
import {Breadcrumbs} from './PageMetadata';
import {EventFacts, invitationDate, type InvitationDetails} from './EventInvitations';

interface Category {id: number; name: string; slug: string}
interface Media {id: number; image_url: string; alt_text: string}
interface Listing {id: number; name: string; slug: string; description: string; image_url?: string; category?: Category; images?: Media[]}
interface Product extends Listing {price: string; stock: number; related?: Product[]}
interface Event extends Listing, InvitationDetails {}
interface CartItem {product_id: number; name: string; slug: string | null; quantity: number; stock: number; price: string | null}
interface PageData<T> {data: T[]; meta: {last_page: number}}
const currency = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR'});
const dateTime = new Intl.DateTimeFormat('en-IN', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata'});
const tokenKey = 'inventive-shop-cart';

async function catalog<T>(path: string, params: Record<string, string | number>) {
  return (await api.get<PageData<T>>(path, {params})).data;
}

function cartHeaders() {
  if (isPreview) return {};
  let token = localStorage.getItem(tokenKey);
  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(tokenKey, token);
  }
  return {headers: {'X-Cart-Token': token}};
}

function MarketplacePage({title, children, intro}: {title: string; children: ReactNode; intro?: string}) {
  return <main className="page marketplace">
    <header className="page-head container"><Breadcrumbs title={title}/><h1>{title}</h1><div className="red-rule"/>{intro && <p className="lead page-intro">{intro}</p>}</header>
    <div className="container">{children}</div>
  </main>;
}

function Cover({item, event = false}: {item: Listing; event?: boolean}) {
  const Icon = event ? CalendarDays : Package;
  return item.image_url
    ? <MediaImage className="market-cover" url={item.image_url} alt="" loading="lazy"/>
    : <div className="market-cover market-placeholder" aria-hidden="true"><Icon size={40}/></div>;
}

function EventTime({item}: {item: Event}) {
  const wording = useWording("Marketplace_EventTime");

  return <><time dateTime={item.starts_at}>{dateTime.format(new Date(item.starts_at))}{wording("ist")}</time><span>{item.location}</span></>;
}

function Cards({items, mode}: {items: (Product | Event)[]; mode: 'shop' | 'events'}) {
  const wording = useWording("Marketplace_Cards");

  return <div className="cards market-cards">{items.map(item =>
    <Link className="sport-card market-card" key={item.id} to={`/${mode}/${item.slug}`}>
      <Cover item={item} event={mode === 'events'}/>
      <div className="market-card-copy">
        {item.category && <small>{item.category.name}</small>}
        <h3>{item.name}<ArrowUpRight size={18}/></h3>
        {'price' in item ? <><strong>{currency.format(Number(item.price))}</strong><span>{item.stock > 0 ? wording("in_stock") : wording("out_of_stock")}</span></>
          : <><EventTime item={item}/><span>{item.registration_available ? wording("registration_open") : wording("registration_closed")}</span></>}
      </div>
    </Link>
  )}</div>;
}

function Gallery({images}: {images?: Media[]}) {
  if (!images?.length) return null;
  return <div className="market-gallery">{images.map(image =>
    <a key={image.id} href={asset(image.image_url)} target="_blank" rel="noreferrer">
      <MediaImage url={image.image_url} alt={image.alt_text} loading="lazy"/>
    </a>
  )}</div>;
}

export function Highlights() {
  const destination = useDestination();
  const wording = useWording("Marketplace_Highlights");

  const shopEnabled = useShopEnabled();
  const events = useQuery({queryKey: ['upcoming-highlight'], queryFn: () => catalog<Event>('/events', {per_page: 3, period: 'upcoming'}), retry: false});
  const shop = useQuery({queryKey: ['shop-highlight'], queryFn: () => catalog<Product>('/shop/products', {per_page: 3, featured: 1}), retry: false, enabled: shopEnabled});
  return <>
    {!!events.data?.data.length && <section className="section container"><h2 className="section-title">{wording("upcoming_events")}</h2><Cards items={events.data.data} mode="events"/><Link to={destination("Highlights_events")} className="text-link spaced">{wording("all_events")}<ArrowUpRight size={18}/></Link></section>}
    {shopEnabled && !!shop.data?.data.length && <section className="section container"><h2 className="section-title">{wording("featured_shop_products")}</h2><Cards items={shop.data.data} mode="shop"/><Link to={destination("Highlights_shop")} className="text-link spaced">{wording("browse_the_shop")}<ArrowUpRight size={18}/></Link></section>}
  </>;
}

export function Listings() {
  const destination = useDestination();
  const wording = useWording("Marketplace_Listings");

  const {data: copy} = useQuery({queryKey: ['content'], queryFn: () => get<Record<string, string>>('/content/all')});
  const [criteria, setCriteria] = useState({search: '', category: '', min: '', max: '', sort: 'recommended'});
  const [page, setPage] = useState(1);
  function update(key: keyof typeof criteria, value: string) {
    setCriteria(previous => ({...previous, [key]: value}));
    setPage(1);
  }
  const {search, category, min, max, sort} = criteria;
  const query = useQuery({
    queryKey: ['shop', criteria, page],
    queryFn: () => catalog<Product>('/shop/products', {search, category, min, max, sort, page}),
  });
  const categories = useQuery({queryKey: ['shop', 'categories'], queryFn: () => get<Category[]>('/shop/categories')});
  const items = query.data?.data || [];

  return <MarketplacePage title={wording("shop")} intro={copy?.shop_intro}><SiteLayout name="Listings">
    <Link className="button outline market-cart-link" to={destination("Listings_shop_cart")}><ShoppingCart size={18}/>{wording("view_cart")}</Link>
    <div className="market-filters">
      <label>{wording("search")}<input type="search" value={search} maxLength={100} onChange={e => update('search', e.target.value)}/></label>
      <label>{wording("category")}<select value={category} onChange={e => update('category', e.target.value)}>
        <option value="">{wording("all_categories")}</option>{categories.data?.map(item => <option key={item.id} value={item.slug}>{item.name}</option>)}
      </select></label>
        <label>{wording("min_price")}<input type="number" min="0" step="0.01" value={min} onChange={e => update('min', e.target.value)}/></label>
        <label>{wording("max_price")}<input type="number" min="0" step="0.01" value={max} onChange={e => update('max', e.target.value)}/></label>
        <label>{wording("sort")}<select value={sort} onChange={e => update('sort', e.target.value)}><option value="recommended">{wording("recommended")}</option><option value="newest">{wording("newest")}</option><option value="price-asc">{wording("price_low_to_high")}</option><option value="price-desc">{wording("price_high_to_low")}</option><option value="name">{wording("name")}</option></select></label>
    </div>
    {query.isPending ? <p role="status">{wording("loading")}</p> : query.isError ? <p className="error" role="alert">{message(query.error)}</p>
      : items.length ? <Cards items={items} mode="shop"/> : <p className="market-empty">{wording("no_products_match_these_filters")}</p>}
    {!items.length && !query.isPending && <Link className="text-link spaced" to={destination("Listings_contact")}>{wording("ask_about_academy_gear")}<ArrowUpRight size={16}/></Link>}
    {(page > 1 || (query.data?.meta.last_page ?? 1) > 1) && <div className="pager">
      <button className="mini" disabled={page <= 1} onClick={() => setPage(page - 1)}>{wording("previous")}</button><span>{wording("page")}{page}</span>
      <button className="mini" disabled={!query.data || page >= query.data.meta.last_page} onClick={() => setPage(page + 1)}>{wording("next")}</button>
    </div>}
  </SiteLayout></MarketplacePage>;
}

function ContactForm({event, submit}: {event?: boolean; submit: (values: FormData) => Promise<string>}) {
  const destination = useDestination();
  const wording = useWording("Marketplace_ContactForm");

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const values = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      setNotice(await submit(values));
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  if (notice) return <p className="success" role="status">{notice}</p>;
  return <form className="enquiry market-form" onSubmit={send}>
    <h2>{event ? wording("event_registration") : wording("send_a_product_enquiry")}</h2>
    <label>{wording("full_name")}<input name="full_name" required minLength={2} maxLength={100} autoComplete="name"/></label>
    <label>{wording("email")}<input name="email" type="email" required maxLength={150} autoComplete="email"/></label>
    {event && <label>{wording("contact_number")}<input name="contact_number" type="tel" required maxLength={25} autoComplete="tel"/></label>}
    <label className="check"><input name="consent" type="checkbox" value="1" required/><span>{wording("i_agree_to_be_contacted_about_this_request_and_h")}<Link to={destination("ContactForm_privacy_policy")}>{wording("privacy_notice")}</Link>.</span></label>
    <button className="button" disabled={busy}>{busy ? wording("sending") : event ? wording("register_now") : wording("send_enquiry")}</button>
    {error && <p className="error" role="alert">{error}</p>}
  </form>;
}

export function ListingDetail({mode}: {mode: 'shop' | 'events'}) {
  const destination = useDestination();
  const wording = useWording("Marketplace_ListingDetail");

  const {slug} = useParams();
  const {hash} = useLocation();
  const client = useQueryClient();
  const shop = mode === 'shop';
  const q = useQuery({queryKey: [mode, 'detail', slug], queryFn: () => get<Product | Event>(`/${shop ? 'shop/products' : 'events'}/${slug}`), retry: false});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const item = q.data;
  useEffect(() => {
    if (item && hash === '#registration') document.getElementById('registration')?.scrollIntoView();
  }, [item, hash]);
  async function add(product: Product, e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const count = Number(new FormData(e.currentTarget).get('quantity'));
    setNotice('');
    setError('');
    setBusy(true);
    try {
      const headers = cartHeaders();
      const cart = (await api.get<{data: CartItem[]}>('/shop/cart', headers)).data.data;
      const quantity = count + (cart.find(row => row.product_id === product.id)?.quantity ?? 0);
      await csrf();
      await api.put(`/shop/cart/${product.id}`, {quantity}, headers);
      await client.invalidateQueries({queryKey: ['cart']});
      setNotice('Added to your cart.');
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return <MarketplacePage title={item?.name ?? (q.isPending ? 'Loading…' : 'Listing unavailable')}><SiteLayout name="ListingDetail">
    <Link className="text-link market-back" to={`/${mode}`}>{wording("back_to")}{shop ? wording("shop") : wording("events")}</Link>
    {q.isError && <p className="error" role="alert">{message(q.error)}</p>}
    {item && <>
      <div className="detail-grid market-detail">
        <div>
          {shop ? <Cover item={item}/> : item.image_url && <a href={asset(item.image_url)} target="_blank" rel="noreferrer">
            <img className="event-detail-poster" src={asset(item.image_url)} alt={item.name + ' event poster'}/>
          </a>}
          <Gallery images={item.images}/>
        </div>
        <div>
          {item.category && <p className="eyebrow">{item.category.name}</p>}
          <p className="listing-description">{item.description}</p>
          {'price' in item ? <>
            <h2>{currency.format(Number(item.price))}</h2><p>{item.stock > 0 ? wording("in_stock") : wording("out_of_stock")}</p>
            {item.stock > 0 && <form className="market-add" onSubmit={e => void add(item, e)}>
              <label>{wording("quantity")}<input name="quantity" type="number" min="1" max={Math.min(99, item.stock)} defaultValue="1" required/></label>
              <button className="button" disabled={busy}>{wording("add_to_cart")}</button>
            </form>}
            <Link to={destination("ListingDetail_shop_cart")} className="text-link spaced">{wording("view_cart")}<ShoppingCart size={18}/></Link>
            {notice && <p role="status" className="success">{notice}</p>}
            {error && <p role="alert" className="error">{error}</p>}
          </> : <div className="market-event-details">
            <EventFacts event={item}/>
            {item.end_time_confirmed !== false && <p>{wording("ends")}{invitationDate(item.ends_at)}</p>}
            {item.schedule && <section className="event-detail-section"><h2>{wording("schedule")}</h2><p>{item.schedule}</p></section>}
            {item.rules && <section className="event-detail-section"><h2>{wording("rules")}</h2><p>{item.rules}</p></section>}
            {item.registration_available ? item.registration_url
              ? <a className="button" href={item.registration_url}>{wording("register_now")}<ArrowUpRight size={16}/></a>
              : <><a className="button" href="#registration">{wording("register_now_2")}</a>
              <div id="registration"><ContactForm key={item.id} event submit={async values => {
                await csrf();
                const response = await api.post(`/events/${item.slug}/registrations`, Object.fromEntries(values));
                return response.data.data.message;
              }}/></div></> : <p>{wording("registration_is_closed")}</p>}
          </div>}
        </div>
      </div>
      {'price' in item && !!item.related?.length && <section className="market-related"><h2>{wording("related_products")}</h2><Cards items={item.related} mode="shop"/></section>}
    </>}
  </SiteLayout></MarketplacePage>;
}

export function Cart() {
  const destination = useDestination();
  const wording = useWording("Marketplace_Cart");

  const client = useQueryClient();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState('');
  const query = useQuery({queryKey: ['cart'], queryFn: async () => (await api.get<{data: CartItem[]}>('/shop/cart', cartHeaders())).data.data});
  const items = query.data || [];

  async function change(id: number, quantity: number) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await csrf();
      const response = await api.put(`/shop/cart/${id}`, {quantity}, cartHeaders());
      client.setQueryData(['cart'], response.data.data);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return <MarketplacePage title={wording("your_cart")}><SiteLayout name="Cart">
    <Link className="text-link market-back" to={destination("Cart_shop")}>{wording("continue_shopping")}</Link>
    {reference ? <p className="success" role="status">{wording("enquiry_received_reference")}{reference}</p>
      : query.isPending ? <p role="status">{wording("loading_cart")}</p> : query.isError ? <p className="error" role="alert">{message(query.error)}</p>
      : !items.length ? <p className="market-empty">{wording("your_cart_is_empty")}</p> : <div className="detail-grid">
        <div className="cart-items">{items.map(item => <div className="value-card" key={item.product_id}>
          {item.slug ? <Link to={`/shop/${item.slug}`}><h3>{item.name}</h3></Link> : <h3>{item.name}</h3>}
          <p>{item.price !== null ? currency.format(Number(item.price)) : wording("unavailable")}</p>
          <div className="actions">
            <button className="mini" aria-label={`Decrease quantity for ${item.name}`} disabled={busy || item.quantity <= 1 || item.quantity - 1 > item.stock} onClick={() => void change(item.product_id, item.quantity - 1)}>−</button>
            <span aria-label={wording("quantity")}>{item.quantity}</span>
            <button className="mini" aria-label={`Increase quantity for ${item.name}`} disabled={busy || item.quantity >= Math.min(99, item.stock)} onClick={() => void change(item.product_id, item.quantity + 1)}>+</button>
            <button className="mini" disabled={busy} onClick={() => void change(item.product_id, 0)}>{wording("remove")}</button>
          </div>
          {item.quantity > item.stock && <p className="error">{wording("this_quantity_is_unavailable")}{item.stock > 0 && <button className="mini" disabled={busy} onClick={() => void change(item.product_id, item.stock)}>{wording("use_available_quantity")}</button>}</p>}
        </div>)}
        {error && <p className="error" role="alert">{error}</p>}</div>
        {items.every(item => item.quantity <= item.stock) && <ContactForm submit={async values => {
          await csrf();
          const response = await api.post('/shop/enquiries', Object.fromEntries(values), cartHeaders());
          const orderReference = response.data.data.reference;
          localStorage.removeItem(tokenKey);
          client.setQueryData(['cart'], []);
          setReference(orderReference);
          return 'Enquiry received.';
        }}/>}
      </div>}
  </SiteLayout></MarketplacePage>;
}
