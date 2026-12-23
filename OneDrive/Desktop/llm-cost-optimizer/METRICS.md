# Metrics

## North Star metric

The North Star is **completed report shares per month**. It combines the core user value—an understandable cost report—with the growth loop—the public URL that can be shared. Daily active users is inappropriate for a tool people use only when their bill changes.

## Input metrics

1. **Workload completion rate:** percentage of visitors who complete all required workload fields and calculate a report.
2. **Public report share rate:** percentage of completed reports whose public URL is copied or viewed from another session.
3. **High-savings lead capture rate:** percentage of reports over $1,000/month that submit an email or book a call.

## Instrumentation first

I would instrument page view, plain-English intake started/completed, intake failure reason, manual form use, workload line count, report calculated, report share link copied, public report view, lead form submission, email sent, and call booking. I would include privacy-safe event properties: task type, provider, quality requirement, monthly savings band, and report ID. I would not send raw workload descriptions or email addresses to analytics.

## Direction-change number

I would change direction if report completion stays below 20% after 100 visits, or if public report share rate stays below 5% after 100 completed reports. A low completion rate indicates a form or AI-intake problem; a low share rate indicates the report is not useful enough to show a colleague. If high-savings lead capture stays below 10% after 50 qualifying reports, the Meterline offer needs a clearer value proposition.
