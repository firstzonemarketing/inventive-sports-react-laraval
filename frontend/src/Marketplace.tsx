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
  return <><time dateTime={item.starts_at}>{dateTime.format(new Date(item.starts_at))} IST</time><span>{item.location}</span></>;
}

function Cards({items, mode}: {items: (Product | Event)[]; mode: 'shop' | 'events'}) {
  return <div className="cards market-cards">{items.map(item =>
    <Link className="sport-card market-card" key={item.id} to={`/${mode}/${item.slug}`}>
      <Cover item={item} event={mode === 'events'}/>
      <div className="market-card-copy">
        {item.category && <small>{item.category.name}</small>}
        <h3>{item.name}<ArrowUpRight size={18}/></h3>
        {'price' in item ? <><strong>{currency.format(Number(item.price))}</strong><span>{item.stock > 0 ? 'In stock' : 'Out of stock'}</span></>
          : <><EventTime item={item}/><span>{item.registration_available ? 'Registration open' : 'Registration closed'}</span></>}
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
  const shopEnabled = useShopEnabled();
  const events = useQuery({queryKey: ['upcoming-highlight'], queryFn: () => catalog<Event>('/events', {per_page: 3, period: 'upcoming'}), retry: false});
  const shop = useQuery({queryKey: ['shop-highlight'], queryFn: () => catalog<Product>('/shop/products', {per_page: 3, featured: 1}), retry: false, enabled: shopEnabled});
  return <>
    {!!events.data?.data.length && <section className="section container"><h2 className="section-title">Upcoming Events</h2><Cards items={events.data.data} mode="events"/><Link to="/events" className="text-link spaced">All events <ArrowUpRight size={18}/></Link></section>}
    {shopEnabled && !!shop.data?.data.length && <section className="section container"><h2 className="section-title">Featured Shop Products</h2><Cards items={shop.data.data} mode="shop"/><Link to="/shop" className="text-link spaced">Browse the shop <ArrowUpRight size={18}/></Link></section>}
  </>;
}

export function Listings() {
  const {data: copy} = useQuery({queryKey: ['content'], queryFn: () => get<Record<string, string>>('/content/all')});
  const [criteria, setCriteria] = useState({search: '', category: '', min: '', max: '', sort: 'newest'});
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

  return <MarketplacePage title="Shop" intro={copy?.shop_intro}>
    <Link className="button outline market-cart-link" to="/shop/cart"><ShoppingCart size={18}/> View cart</Link>
    <div className="market-filters">
      <label>Search<input type="search" value={search} maxLength={100} onChange={e => update('search', e.target.value)}/></label>
      <label>Category<select value={category} onChange={e => update('category', e.target.value)}>
        <option value="">All categories</option>{categories.data?.map(item => <option key={item.id} value={item.slug}>{item.name}</option>)}
      </select></label>
        <label>Min price (₹)<input type="number" min="0" step="0.01" value={min} onChange={e => update('min', e.target.value)}/></label>
        <label>Max price (₹)<input type="number" min="0" step="0.01" value={max} onChange={e => update('max', e.target.value)}/></label>
        <label>Sort<select value={sort} onChange={e => update('sort', e.target.value)}><option value="newest">Newest</option><option value="price-asc">Price low to high</option><option value="price-desc">Price high to low</option><option value="name">Name</option></select></label>
    </div>
    {query.isPending ? <p role="status">Loading…</p> : query.isError ? <p className="error" role="alert">{message(query.error)}</p>
      : items.length ? <Cards items={items} mode="shop"/> : <p className="market-empty">No products match these filters.</p>}
    {!items.length && !query.isPending && <Link className="text-link spaced" to="/contact">Ask about academy gear <ArrowUpRight size={16}/></Link>}
    {(page > 1 || (query.data?.meta.last_page ?? 1) > 1) && <div className="pager">
      <button className="mini" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page}</span>
      <button className="mini" disabled={!query.data || page >= query.data.meta.last_page} onClick={() => setPage(page + 1)}>Next</button>
    </div>}
  </MarketplacePage>;
}

function ContactForm({event, submit}: {event?: boolean; submit: (values: FormData) => Promise<string>}) {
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
    <h2>{event ? 'Event registration' : 'Send a product enquiry'}</h2>
    <label>Full name<input name="full_name" required minLength={2} maxLength={100} autoComplete="name"/></label>
    <label>Email<input name="email" type="email" required maxLength={150} autoComplete="email"/></label>
    {event && <label>Contact number<input name="contact_number" type="tel" required maxLength={25} autoComplete="tel"/></label>}
    <label className="check"><input name="consent" type="checkbox" value="1" required/><span>I agree to be contacted about this request and have read the <Link to="/privacy-policy">privacy notice</Link>.</span></label>
    <button className="button" disabled={busy}>{busy ? 'Sending…' : event ? 'Register Now' : 'Send enquiry'}</button>
    {error && <p className="error" role="alert">{error}</p>}
  </form>;
}

export function ListingDetail({mode}: {mode: 'shop' | 'events'}) {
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

  return <MarketplacePage title={item?.name ?? (q.isPending ? 'Loading…' : 'Listing unavailable')}>
    <Link className="text-link market-back" to={`/${mode}`}>Back to {shop ? 'Shop' : 'Events'}</Link>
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
            <h2>{currency.format(Number(item.price))}</h2><p>{item.stock > 0 ? 'In stock' : 'Out of stock'}</p>
            {item.stock > 0 && <form className="market-add" onSubmit={e => void add(item, e)}>
              <label>Quantity<input name="quantity" type="number" min="1" max={Math.min(99, item.stock)} defaultValue="1" required/></label>
              <button className="button" disabled={busy}>Add to cart</button>
            </form>}
            <Link to="/shop/cart" className="text-link spaced">View cart <ShoppingCart size={18}/></Link>
            {notice && <p role="status" className="success">{notice}</p>}
            {error && <p role="alert" className="error">{error}</p>}
          </> : <div className="market-event-details">
            <EventFacts event={item}/>
            {item.end_time_confirmed !== false && <p>Ends {invitationDate(item.ends_at)}</p>}
            {item.schedule && <section className="event-detail-section"><h2>Schedule</h2><p>{item.schedule}</p></section>}
            {item.rules && <section className="event-detail-section"><h2>Rules</h2><p>{item.rules}</p></section>}
            {item.registration_available ? item.registration_url
              ? <a className="button" href={item.registration_url}>Register Now <ArrowUpRight size={16}/></a>
              : <><a className="button" href="#registration">Register Now</a>
              <div id="registration"><ContactForm key={item.id} event submit={async values => {
                await csrf();
                const response = await api.post(`/events/${item.slug}/registrations`, Object.fromEntries(values));
                return response.data.data.message;
              }}/></div></> : <p>Registration is closed.</p>}
          </div>}
        </div>
      </div>
      {'price' in item && !!item.related?.length && <section className="market-related"><h2>Related products</h2><Cards items={item.related} mode="shop"/></section>}
    </>}
  </MarketplacePage>;
}

export function Cart() {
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

  return <MarketplacePage title="Your cart">
    <Link className="text-link market-back" to="/shop">Continue shopping</Link>
    {reference ? <p className="success" role="status">Enquiry received. Reference {reference}</p>
      : query.isPending ? <p role="status">Loading cart…</p> : query.isError ? <p className="error" role="alert">{message(query.error)}</p>
      : !items.length ? <p className="market-empty">Your cart is empty.</p> : <div className="detail-grid">
        <div className="cart-items">{items.map(item => <div className="value-card" key={item.product_id}>
          {item.slug ? <Link to={`/shop/${item.slug}`}><h3>{item.name}</h3></Link> : <h3>{item.name}</h3>}
          <p>{item.price !== null ? currency.format(Number(item.price)) : 'Unavailable'}</p>
          <div className="actions">
            <button className="mini" aria-label={`Decrease quantity for ${item.name}`} disabled={busy || item.quantity <= 1 || item.quantity - 1 > item.stock} onClick={() => void change(item.product_id, item.quantity - 1)}>−</button>
            <span aria-label="Quantity">{item.quantity}</span>
            <button className="mini" aria-label={`Increase quantity for ${item.name}`} disabled={busy || item.quantity >= Math.min(99, item.stock)} onClick={() => void change(item.product_id, item.quantity + 1)}>+</button>
            <button className="mini" disabled={busy} onClick={() => void change(item.product_id, 0)}>Remove</button>
          </div>
          {item.quantity > item.stock && <p className="error">This quantity is unavailable. {item.stock > 0 && <button className="mini" disabled={busy} onClick={() => void change(item.product_id, item.stock)}>Use available quantity</button>}</p>}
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
  </MarketplacePage>;
}
