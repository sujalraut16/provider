'use client';
import { useEffect, useState } from 'react';
import { services, serviceLabel } from '../../lib/display-names.js';
export default function Page() {
  const [data, setData] = useState([]), [q, setQ] = useState(''), [service, setService] = useState(''), [page, setPage] = useState(1);
  useEffect(() => {
    let live = true;
    const load = () => fetch(`/api/dashboard?${new URLSearchParams({ q, service, page })}`).then(r => r.ok ? r.json() : Promise.reject())
      .then(d => live && setData(d)).catch(() => {});
    load(); const t = setInterval(load, 3000);
    return () => { live = false; clearInterval(t); };
  }, [q, service, page]);
  return <><h1>Provider dashboard</h1>
    <input placeholder="Search name, mobile or city" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />{' '}
    <select value={service} onChange={e => { setService(e.target.value); setPage(1); }}><option value="">All services</option>{services.map(({ id }) => <option key={id} value={id}>{serviceLabel(id)}</option>)}</select>{' '}
    <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>Page {page}{' '}
    <button disabled={!data.some(p => p.leads.length === 5)} onClick={() => setPage(page + 1)}>Next</button>
    <div className="grid">{data.map(p => <section key={p.id}><h2>{p.name}{!p.active && ' (inactive)'}</h2>
      <p>{p.services}<br />Quota {p.quota}, received {p.total}, remaining {p.remaining}{p.subscribed && ', subscribed'}</p>
      <ul>{p.leads.map(l => <li key={l.id}><b>{l.name}</b>, {l.mobile}, {l.city}<br />{serviceLabel(l.service_id)}: {l.description}<br /><small>{new Date(l.created_at).toLocaleString()}</small></li>)}</ul></section>)}</div></>;
}
