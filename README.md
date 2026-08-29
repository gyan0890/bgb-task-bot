# BGB Task Reminder Bot

Tracks tasks (name, owner, deadline, status) in Supabase and runs as a Telegram bot:
create/update tasks via chat commands, and it posts a daily reminder in your group
tagging the owner of every task that isn't Done/Cancelled — until it's marked Done.

Runs as a single long-lived Node process (Telegram long-polling + an in-process daily
scheduler) — no web server, no public HTTPS endpoint required. Meant to run on a VPS
under PM2.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run [`supabase/schema.sql`](supabase/schema.sql) once.
3. Grab `Project URL` and the `service_role` key from Project Settings → API.

### 2. Telegram bot

1. You already have a bot token from [@BotFather](https://t.me/BotFather).
2. Add the bot to your team's group chat. In @BotFather → Bot Settings, turn **off**
   "Group Privacy" so the bot can see plain messages, not just `/commands` (not required
   for the current commands, but avoids surprises later).
3. Get the group's chat ID: add the bot to the group, send any message in the group, then
   visit `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates` in a browser and look for
   `"chat":{"id": -100...}` — that negative number is `TELEGRAM_GROUP_CHAT_ID`.

No webhook, no domain, no TLS certificate needed — the bot polls Telegram itself.

### 3. Environment variables

On the VPS, clone the repo and copy the env template:

```bash
cp .env.example .env
```

Fill in `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`,
`TELEGRAM_GROUP_CHAT_ID` directly in `.env` on the server — don't paste secrets into
chat. `REMINDER_CRON`/`REMINDER_TIMEZONE` are optional (default: 9am UTC daily).

## Deploying on a VPS

Requires Node.js 20+ and [PM2](https://pm2.keymetrics.io/) installed on the VPS:

```bash
npm install -g pm2
```

Then, in the project directory on the VPS:

```bash
npm install
npm run build
pm2 start dist/index.js --name bgb-task-bot
pm2 save          # persist the process list
pm2 startup       # prints (and can run) the command to restart PM2 on boot
```

Useful PM2 commands:

```bash
pm2 status              # is it running?
pm2 logs bgb-task-bot   # tail logs
pm2 restart bgb-task-bot
```

### Deploying updates

```bash
git pull
npm install
npm run build
pm2 restart bgb-task-bot
```

## Using it (Telegram commands)

- `/newtask Design homepage | @gyan | 2026-09-05`
- `/status 12 In Progress`
- `/done 12 Shipped the new homepage, link in #design`
- `/list` — show all open tasks
- `/help` — show all commands

## Status options

`Yet to start`, `Started`, `In Progress`, `Stuck`, `Cancelled`, `Done`. Reminders stop
once a task is `Done` or `Cancelled`.

## Local development

```bash
npm run dev
```

Runs with `tsx watch`, polling Telegram directly — no tunnel needed since there's no
webhook.
