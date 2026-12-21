'use client';
import { useState } from 'react';
import { services, serviceLabel } from '../../lib/display-names.js';
export default function Page() {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); const form = e.target; setBusy(true);
    try {
      const r = await fetch('/api/leads', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const d = await r.json();
      setMsg(r.ok ? `Enquiry #${d.id} received (${d.status}).` : d.error);
      if (r.ok) form.reset();
    } catch { setMsg('Network error. Try again.'); }
    setBusy(false);
  }
  return <><h1>Request a service</h1><form onSubmit={submit}>
    <input name="name" placeholder="Customer name" required />
    <input name="mobile" placeholder="Mobile number" pattern="[6-9][0-9]{9}" required />
    <input name="city" placeholder="City" required />
    <select name="service">{services.map(({ id }) => <option key={id} value={id}>{serviceLabel(id)}</option>)}</select>
    <textarea name="description" placeholder="Describe your requirement" required />
    <button disabled={busy}>Submit enquiry</button></form><p role="status">{msg}</p></>;
}
