import { createLead } from '../../../lib/leads.js';
export async function POST(req) {
  const r = await createLead(await req.json().catch(() => ({})));
  return Response.json(r.error ? { error: r.error } : { id: r.lead.id, status: r.lead.status }, { status: r.status });
}
