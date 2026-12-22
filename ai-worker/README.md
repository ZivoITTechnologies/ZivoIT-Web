# ZIVO — website AI consultant: setup

The chat window on zivoit.com (`assets/salesrep.js`) works straight away in **built-in mode**: it answers common questions from a fixed guide and hands leads off by email or WhatsApp.
To turn on the full **AI mode** (Claude answers anything about ZIVO IT, recommends a model, books calls and emails each lead to info@zivoit.com), deploy the small cloud function in this folder. It takes about 20 minutes.

## 1. Get an Anthropic API key
1. Sign in at https://console.anthropic.com → **Billing**: add a payment method and some credit.
2. **API keys → Create key**, name it `zivo-website`. Copy it (starts with `sk-ant-`).

The assistant uses Claude Haiku, which costs a fraction of a rupee per conversation.

## 2. (Optional, recommended) Lead emails with Resend
1. Sign up free at https://resend.com.
2. **Domains → Add domain → zivoit.com**. Resend shows 2–3 DNS records (TXT/MX).
3. In **Hostinger → Domains → zivoit.com → DNS**, add those records exactly. Wait until Resend shows **Verified**.
4. **API keys → Create**, copy it (starts with `re_`).

Without this step the assistant still works, but leads are only visible in the Cloudflare logs (step 3.6).

## 3. Create the cloud function (Cloudflare Worker, free plan)
1. Sign up at https://dash.cloudflare.com (free).
2. **Workers & Pages → Create → Create Worker**. Name: `zivo-ai` → **Deploy**.
3. **Edit code**, delete everything, paste the contents of `worker.js` from this folder → **Deploy**.
4. **Settings → Variables and Secrets → Add**:
   | Type | Name | Value |
   |---|---|---|
   | Secret | `ANTHROPIC_API_KEY` | your `sk-ant-…` key |
   | Secret | `RESEND_API_KEY` | your `re_…` key (if you did step 2) |
   | Text | `ALLOWED_ORIGINS` | `https://www.zivoit.com,https://zivoit.com` |
   | Text | `LEAD_TO` | `info@zivoit.com` |
   | Text | `CALENDLY_URL` | your public Calendly link, `https://calendly.com/pavan-zivoit/30min` |
   Then **Deploy** again.
5. Copy the worker address shown at the top, e.g. `https://zivo-ai.yourname.workers.dev`.
6. Logs: **Workers → zivo-ai → Logs** shows every saved lead (`LEAD {...}`).

## 4. Connect the website
In `index.html` and `cybersecurity/index.html`, find
`<script src="…salesrep.js" data-endpoint="" defer>` and put the worker address between the quotes:
`data-endpoint="https://zivo-ai.yourname.workers.dev"`.
Commit and push; the assistant switches to AI mode automatically.

## Safety built in
- The API key lives only in Cloudflare, never in the website.
- Only requests from zivoit.com are answered; messages are length-limited; each visitor is rate-limited (40 messages / 10 min).
- If the AI is unreachable, the window falls back to built-in mode, so visitors are never stuck.
- To change what the assistant knows (services, models, contact details), edit the `SYSTEM` text at the top of `worker.js` and redeploy.
