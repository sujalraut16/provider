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
    <div className="dashboard-controls">
      <label><span>Search leads</span><input placeholder="Name, mobile or city" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} /></label>
      <label><span>Filter by service</span><select value={service} onChange={e => { setService(e.target.value); setPage(1); }}><option value="">All services</option>{services.map(({ id }) => <option key={id} value={id}>{serviceLabel(id)}</option>)}</select></label>
    </div>
    <div className="pagination"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page}</span>
      <button disabled={!data.some(p => p.leads.length === 5)} onClick={() => setPage(page + 1)}>Next</button></div>
    <div className="grid">{data.map(p => {
      const used = Math.max(0, Math.min(p.quota, p.quota - p.remaining));
      return <article className="provider-card" key={p.id}>
        <div className="provider-card-header"><h2>{p.name}</h2><span className={`status-badge ${p.active ? 'active' : 'inactive'}`}>{p.active ? 'Active' : 'Inactive'}</span></div>
        <p className="provider-services">{p.services}</p>
        <div className="quota-summary"><span>Quota {p.quota}</span><span>{p.remaining} remaining</span></div>
        <progress className="quota-progress" value={used} max={p.quota || 1} aria-label={`${p.name} quota used`} />
        <p className="quota-detail">Received {p.total}{p.subscribed && ' · Subscribed'}</p>
        <ul>{p.leads.map(l => <li key={l.id}><b>{l.name}</b>, {l.mobile}, {l.city}<br />{serviceLabel(l.service_id)}: {l.description}<br /><small>{new Date(l.created_at).toLocaleString()}</small></li>)}</ul>
      </article>;
    })}</div></>;
}
