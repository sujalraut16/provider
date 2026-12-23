import { NextResponse } from "next/server";
import { createLead, getReport } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { leadSchema } from "@/lib/schemas";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`lead:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  const parsed = leadSchema.safeParse(await request.json());
  if (!parsed.success || parsed.data.website) {
    return NextResponse.json(
      { error: "Please check the form values." },
      { status: 400 },
    );
  }
  if (!(await getReport(parsed.data.reportId))) {
    return NextResponse.json(
      { error: "That report no longer exists." },
      { status: 404 },
    );
  }

  await createLead(parsed.data);

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    return NextResponse.json(
      {
        error:
          "The report was stored, but email delivery is not configured.",
      },
      { status: 503 },
    );
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const reportUrl = `${appUrl}/report/${parsed.data.reportId}`;
  const emailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL,
      to: [parsed.data.email],
      subject: "Your LLM Cost Optimizer report",
      html: `<p>Your report is ready:</p><p><a href="${reportUrl}">${reportUrl}</a></p><p>It contains no email or company details in its public URL.</p>`,
    }),
  });
  if (!emailResponse.ok) {
    return NextResponse.json(
      { error: "The report was stored, but the email could not be sent." },
      { status: 502 },
    );
  }
  return NextResponse.json({ ok: true });
}
