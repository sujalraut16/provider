'use client';
import { useState } from 'react';
import { services, serviceLabel } from '../../lib/display-names.js';
export default function Page() {
  const [msg, setMsg] = useState(''), [msgType, setMsgType] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); const form = e.target; setBusy(true);
    setMsg(''); setMsgType('');
    try {
      const r = await fetch('/api/leads', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const d = await r.json();
      setMsg(r.ok ? `Enquiry #${d.id} received (${d.status}).` : d.error);
      setMsgType(r.ok ? 'success' : 'error');
      if (r.ok) form.reset();
    } catch { setMsg('Network error. Try again.'); setMsgType('error'); }
    setBusy(false);
  }
  return <><h1>Request a service</h1><form className="request-form" onSubmit={submit}>
    <label><span>Customer name</span><input name="name" placeholder="Enter your full name" required /></label>
    <label><span>Mobile number</span><input name="mobile" placeholder="10-digit mobile number" pattern="[6-9][0-9]{9}" required /></label>
    <label><span>City</span><input name="city" placeholder="Enter your city" required /></label>
    <label><span>Service</span><select name="service">{services.map(({ id }) => <option key={id} value={id}>{serviceLabel(id)}</option>)}</select></label>
    <label><span>Requirement details</span><textarea name="description" placeholder="Describe your requirement" required /></label>
    <button disabled={busy}>{busy ? 'Submitting...' : 'Submit enquiry'}</button></form>
    {msg && <p role="status" className={`form-message ${msgType}`}>{msg}</p>}</>;
}
