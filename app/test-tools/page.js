'use client';
import { useState } from 'react';
import { providers, providerLabel } from '../../lib/display-names.js';
const buttons = [['Generate 1 lead','leads',1],['Generate 10 leads','leads',10],['Generate 20 leads','leads',20],['Lead with failed email','failEmail',1],
 ['Successful payment','success'],['Failed payment','failed'],['Duplicate webhook','duplicate'],['Invalid signature','invalid'],
 ['View quotas','quotas'],['View pending leads','pending'],['View payment history','paymentHistory'],['View failed notifications','failedNotifications'],
 ['Toggle provider active','toggle'],['Retry failed','retry']];
export default function Page() {
  const [key, setKey] = useState(''), [providerId, setId] = useState(1), [out, setOut] = useState('');
  const run = async (action, count) => {
    setOut('Working...');
    try {
      const r = await fetch('/api/admin', { method: 'POST', headers: { 'x-admin-key': key }, body: JSON.stringify({ action, count, providerId }) });
      setOut(JSON.stringify(await r.json(), null, 2));
    } catch { setOut('Request failed'); }
  };
  return <><h1>Test tools</h1><div className="test-tools-controls">
    <label><span>Admin key</span><input type="password" placeholder="Enter admin key" value={key} onChange={e => setKey(e.target.value)} /></label>
    <label><span>Provider</span><select value={providerId} onChange={e => setId(Number(e.target.value))}>{providers.map(({ id }) => <option key={id} value={id}>{providerLabel(id)}</option>)}</select></label></div>
    <div className="test-tools-buttons">{buttons.map(([label, a, n]) => <button key={label} onClick={() => run(a, n)}>{label}</button>)}</div><pre>{out}</pre></>;
}
