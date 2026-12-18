import {useEffect, useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Link} from 'react-router-dom';
import {ArrowUpRight, CalendarDays, Instagram, MapPin} from 'lucide-react';
import {asset, api, get, message} from './api';
import {defaultSettings, type Settings} from './data';
import {Breadcrumbs} from './PageMetadata';
import './event-invitations.css';

export interface InvitationDetails {
  name: string;
  slug: string;
  description: string;
  starts_at: string;
  ends_at: string;
  end_time_confirmed?: boolean;
  location: string;
  venue?: string;
  age_categories?: string;
  eligibility?: string;
  registration_fee?: string;
  prizes?: string;
  schedule?: string;
  rules?: string;
  registration_url?: string;
  registration_deadline?: string;
  registration_available: boolean;
  featured?: boolean;
}

interface ListedEvent extends InvitationDetails {
  id: number;
  image_url?: string;
}

const eventDate = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});

export function invitationDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) ? eventDate.format(date) + ' IST' : '';
}

export function EventFacts({event}: {event: InvitationDetails}) {
  const facts = [
    ['Age categories', event.age_categories], ['Eligibility', event.eligibility],
    ['Registration fee', event.registration_fee], ['Prizes', event.prizes],
    ['Registration deadline', invitationDate(event.registration_deadline)],
  ].filter(([, value]) => value);
  return <dl className="invitation-facts">
    <div><dt><CalendarDays size={16}/> Date and time</dt><dd>{invitationDate(event.starts_at) || 'Date to be confirmed'}</dd></div>
    {(event.venue || event.location) && <div><dt><MapPin size={16}/> Venue</dt><dd>{[event.venue, event.location].filter(Boolean).join(' · ')}</dd></div>}
    {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

function Countdown({event, now}: {event: InvitationDetails; now: number}) {
  const starts = Date.parse(event.starts_at);
  const ends = Date.parse(event.ends_at);
  const deadline = Date.parse(event.registration_deadline || '');
  if (!Number.isFinite(starts)) return null;
  if (now >= starts) return <p className="invitation-clock-caption">{now < ends ? 'Event in progress' : 'Event ended'}</p>;
  const useDeadline = event.registration_available && deadline > now;
  const seconds = Math.ceil(((useDeadline ? deadline : starts) - now) / 1000);
  return <div className="invitation-countdown" role="timer">
    <p className="invitation-clock-caption">{useDeadline ? 'Registration closes in' : 'Event starts in'}</p>
    <div>{[
      ['Days', Math.floor(seconds / 86400)], ['Hours', Math.floor(seconds / 3600) % 24],
      ['Minutes', Math.floor(seconds / 60) % 60], ['Seconds', seconds % 60],
    ].map(([label, amount]) => <span key={label}><b>{String(amount).padStart(2, '0')}</b><small>{label}</small></span>)}</div>
  </div>;
}

function InvitationLogo({logo}: {logo?: string}) {
  return logo ? <img className="invitation-logo" src={asset(logo)} alt="Inventive Sports"/> : <strong className="invitation-logo">Inventive Sports</strong>;
}

export function InvitationCard({event, logo, poster, now, preview = false}: {
  event: InvitationDetails; logo?: string; poster?: string; now: number; preview?: boolean;
}) {
  const details = '/events/' + event.slug;
  const deadline = Date.parse(event.registration_deadline || '');
  const open = event.registration_available && now < Date.parse(event.starts_at)
    && (!Number.isFinite(deadline) || now < deadline);
  return <article className="event-invitation">
    <header className="invitation-brand"><InvitationLogo logo={logo}/><p>You are invited</p>{event.featured && <span>Featured</span>}</header>
    {poster && <div className="invitation-art"><img src={poster} alt={event.name + ' event poster'}/></div>}
    <div className="invitation-body">
      <h2>{event.name || 'Event name'}</h2>
      {event.description && <p className="invitation-summary">{event.description}</p>}
      <EventFacts event={event}/>
      <Countdown event={event} now={now}/>
      <div className="invitation-actions">
        {preview ? <><button className="button" type="button" disabled>Register Now</button><button className="button outline" type="button" disabled>View Event Details</button></> : <>
          {open && (event.registration_url
            ? <a className="button" href={event.registration_url}>Register Now <ArrowUpRight size={16}/></a>
            : <Link className="button" to={details + '#registration'}>Register Now <ArrowUpRight size={16}/></Link>)}
          <Link className="button outline" to={details}>View Event Details <ArrowUpRight size={16}/></Link>
        </>}
      </div>
    </div>
  </article>;
}

async function fetchEvents(period: 'upcoming' | 'past') {
  const events: ListedEvent[] = [];
  let page = 1;
  let lastPage = 1;
  do {
    const {data} = await api.get<{data: ListedEvent[]; meta: {last_page: number}}>('/events', {
      params: {period, page},
    });
    events.push(...data.data);
    lastPage = data.meta.last_page;
    page++;
  } while (page <= lastPage);
  return period === 'past' ? events : events.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
}

export function useInvitationClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function EventsPage() {
  const query = useQuery({queryKey: ['event-invitations'], queryFn: () => fetchEvents('upcoming')});
  const history = useQuery({queryKey: ['event-history'], queryFn: () => fetchEvents('past')});
  const {data: settings = defaultSettings} = useQuery({queryKey: ['settings'], queryFn: () => get<Settings>('/settings')});
  const now = useInvitationClock();
  const upcoming = query.data?.filter(event => Date.parse(event.ends_at) > now) ?? [];
  const finished = new Map<number, ListedEvent>();
  for (const event of [...history.data ?? [], ...query.data ?? []]) {
    if (Date.parse(event.ends_at) <= now) finished.set(event.id, event);
  }
  const past = [...finished.values()].sort((a, b) => Date.parse(b.ends_at) - Date.parse(a.ends_at));
  return <main className="page events-page">
    <div className="container">
      <header className="events-heading">
        <Breadcrumbs title="Events"/>
        <h1>Upcoming <span>Events</span></h1>
        <p>Get ready to compete, connect and celebrate sports. Join our upcoming tournaments, championships and exciting academy events.</p>
      </header>
      {query.isPending ? <p role="status">Loading upcoming events…</p> : query.isError ? <div role="alert">
        <p>{message(query.error)}</p><button className="button outline" onClick={() => void query.refetch()}>Try again</button>
      </div> : upcoming.length ? <div className={upcoming.length === 1 ? 'invitation-grid invitation-grid-single' : 'invitation-grid'}>
        {upcoming.map(event => <InvitationCard key={event.id} event={event} logo={settings.logo_url} poster={asset(event.image_url)} now={now}/>)}
      </div> : <section className="event-invitation invitation-empty">
        <InvitationLogo logo={settings.logo_url}/>
        <h2>Something Exciting Is Coming!</h2>
        <p>Our next sporting event is in the making. Stay connected with Inventive Sports for upcoming tournaments, championships and exciting opportunities.</p>
        <div className="invitation-actions">
          <Link className="button" to="/contact">Contact Us <ArrowUpRight size={16}/></Link>
          <a className="button outline" href={settings.instagram || defaultSettings.instagram} target="_blank" rel="noreferrer"><Instagram size={16}/> Instagram</a>
        </div>
      </section>}
      <section className="event-history" aria-labelledby="history-title">
        <h2 id="history-title">Event <span>History</span></h2>
        {history.isPending ? <p role="status">Loading past events…</p> : history.isError ? <div role="alert">
          <p>{message(history.error)}</p>
          <button className="button outline" onClick={() => void history.refetch()}>Try again</button>
        </div> : !past.length && <p>Finished events will appear here.</p>}
        {past.map(event => <Link className="history-entry" key={event.id} to={'/events/' + event.slug}>
          <div>
            <h3>{event.name}</h3>
            <time dateTime={event.starts_at}>{invitationDate(event.starts_at)}</time>
            {(event.venue || event.location) && <span> · {[event.venue, event.location].filter(Boolean).join(', ')}</span>}
          </div>
          <ArrowUpRight aria-hidden="true"/>
        </Link>)}
      </section>
    </div>
  </main>;
}
