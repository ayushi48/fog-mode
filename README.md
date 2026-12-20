# 🌫️ Fog Mode

**Your first train is late. Will you make the second?**

Fog Mode is for people taking two trains home in winter fog. Enter both legs of the trip. Fog Mode watches the live delay, warns you early if your connection is at risk, and shows the next train you can take.

Built for **WeMakeDevs × AWS Winter Hacks 2026** (Fog Mode idea) by **Ayushi Kumari** and **Shubham Kumar**.

**🔗 Live app:** https://main.dvf9ekhu670u4.amplifyapp.com (click **"Log in as demo"**)

---

## 📝 Writeup

### The problem
In December and January, thick fog in North India makes trains run hours late. Many people get home with **two trains**: for example Delhi → Kanpur, then Kanpur → Patna. When the first train is late, they don't know if they will still catch the second one. Train status apps show one train at a time; nobody tells you **"your connection is now at risk, here is your next option"**. Updates are also patchy: the status can be 40 minutes old, and nobody tells you how far to trust it.

### Who it is for
A student going home for the winter break, a worker on the night train, or a family helping an elderly parent change trains. They want one simple answer: **"Will I make my connection, and what do I do if not?"**

### What we built
- Enter both legs of the trip. Pick **real trains** between any two stations (live from RailRadar) or type them in. Train 2's date fills itself in.
- A live status card: **Safe / At risk / Likely miss**, with "You'll have 9 min to change. You need 8."
- **Smart alerts** (in the app, email and SMS through Amazon SNS) that fire only when it matters, plus the **next trains you can take**.
- **"Why this status?"** and a decision timeline, so you can see the reasoning behind every alert.
- **Real fog forecast** (visibility at your stations, from Open-Meteo) and **real train delays** (RailRadar).
- A **Fog Simulator** to show the alert logic: fog builds up, updates drop, platform changes.
- Hindi and English (every word, alerts included), a family WhatsApp share and a public live link.

### The hard part
*"Deciding when to send an alert when train updates are patchy and the time it takes to change platforms varies."* We handle it in two small, tested files. See **[How the "hard part" works](#-how-the-hard-part-works)** below. In short: old data adds a safety margin and is never called "Safe", a rising delay is projected forward, a worse status waits for one more check unless it is urgent, and change time comes from the platform numbers or the traveller's own choice.

### Where AWS fits
Everything runs on AWS in one Region (ap-southeast-2), deployed with **AWS SAM**:

| AWS service | Its job in Fog Mode |
|---|---|
| **Amazon EventBridge** | Runs the checker every 2 minutes, day and night |
| **AWS Lambda** | `api` (the REST API), `checker` (checks every active trip, decides alerts), `preSignUp` (Cognito trigger) |
| **Amazon DynamoDB** | Trips, alerts, decision timeline, share links (with TTL so old trips clean themselves up) |
| **Amazon SNS** | Email and SMS alerts to the traveller and their family |
| **Amazon API Gateway** (HTTP API) | Public routes + routes protected by a Cognito JWT authorizer |
| **Amazon Cognito** | Sign up, log in, demo account |
| **AWS Amplify Hosting** | Hosts the React website |
| **AWS SAM / CloudFormation** | The whole backend is one template (`template.yaml`) |
| **Amazon Bedrock** *(optional)* | The AI helper can use a Bedrock model; without one it uses built-in rules |

Local mode (`npm run dev`) runs the same code with an in-memory store and console alerts, so it works with no AWS account.

### Built with AI tools
We used **Claude Code** (Anthropic) as a coding assistant for code, tests, UI work, deployment scripts and docs. The idea, the alert rules and every decision were reviewed and tested by us.

### Credits and licences
- **[Open-Meteo](https://open-meteo.com/)**: weather forecast and geocoding API, data under **CC BY 4.0** (free for non-commercial use). Credited in the app's Fog card.
- **[RailRadar](https://railradar.in/)**: live train running status and trains between stations (free developer plan).
- Open-source libraries: React, Vite, Tailwind CSS, Framer Motion, React Router, lucide-react, Express, AWS SDK for JavaScript v3, amazon-cognito-identity-js (see `package.json` files).
- The sample timetable and demo trips are made up, for the demo and as a fallback when the live APIs fail.

---

## ✨ Features

| | Feature | What it does |
|---|---|---|
| Core | Trip form | Both legs: real trains between any two stations (RailRadar) or type your own; Train 2 date fills itself in |
| Core | Transfer time picker | Auto (platform numbers) · Same platform 2 min · Bridge 8 min · Luggage / elderly 15 min |
| Core | Live status card | 🟢 Safe / 🟡 At risk / 🔴 Likely miss + "You'll have 4 min to change. You need 8." |
| Core | Next train suggestion | Next trains from the change station, with platform and time |
| Core | Alerts | In-app + email/SMS via **Amazon SNS** |
| Hard part | Data freshness | "Last update: 25 min ago", confidence %, old data never shows Safe |
| Hard part | Delay trend | Rising delay (10 → 18 → 25) is projected forward, so we alert early |
| Hard part | Smart alert timing | Alert only when status changes; small changes wait 1 more check; urgent ones go now |
| Hard part | "Why this status?" | Step-by-step reasons + a full decision timeline |
| Hard part | Fog Simulator | Slider for delay, "drop updates", "fog builds up", platform change (for the demo video) |
| TripIt-style | Fog risk alert | Real visibility forecast at your stations (Open-Meteo); alert when dense fog is expected |
| Live data | Real train delays | Live delay and platform from RailRadar for real train numbers (sample feed as a backup) |
| TripIt-style | Family circle | A family member gets updates too, plus a public live-status link |
| TripIt-style | Platform guide | "Train 2 leaves from platform 6, ~8 min walk" + platform-change alert |
| TripIt-style | Go Now | "Leave by 5:10 PM" reminder for the first train |
| Extra | Share | One-tap WhatsApp message: "Train late, I'll reach by 11:40 PM" |
| Extra | AI helper | "What should I do?" via **Amazon Bedrock** (falls back to rules) |
| Extra | Hindi | App and alerts in Hindi or English |
| App | Landing page | Animated fog, moving train, live status demo, scroll animations |
| App | Auth | Sign up / login (Amazon Cognito), one-click **demo login**; Google login ready to switch on |

---

## 🚀 Run it locally (Windows CMD, VS Code)

Needs **Node.js 20+** (you have Node 22 ✅). No AWS account needed for local mode.

```cmd
cd fog-mode
npm run setup
npm run dev
```

- Website: http://localhost:5173
- API: http://localhost:4000
- Changing backend code? Use `npm run dev:watch` instead, so the API restarts by itself. (Plain `npm run dev` does not, so cloud-sync tools like OneDrive can't restart it in the middle of a demo.)

**Demo login:** `demo@fogmode.app` / `FogDemo@2026` (or just click **"Log in as demo"**).

The demo account always gets 3 fresh trips timed around *right now*:
1. **Delhi → Patna via Kanpur**: starts Safe. Use the simulator to break it.
2. **Delhi → Gorakhpur via Lucknow**: travelling with an elderly parent (15 min transfer), tight, alerts in Hindi.
3. **Delhi → Prayagraj via Kanpur**: leaves soon, shows the **Go Now** reminder.

In local mode, email/SMS alerts are printed in the API terminal instead of being sent. Google login only works after AWS deploy.

Run the tests:
```cmd
npm test
```

---

## 🧠 How the "hard part" works

> *Deciding when to send an alert when train updates are patchy and the time it takes to change platforms varies.*

All of it is in two small, tested files: `backend/src/lib/riskEngine.js` and `backend/src/lib/alertPolicy.js`.

**1. Status (riskEngine.js)**
```
expected arrival = scheduled arrival + projected delay
projected delay  = current delay + trend × time left (damped, capped)
gap              = train 2 departure (+ half of train 2's delay, only if fresh) − expected arrival
spare            = gap − transfer time
worst case spare = spare − stale-data margin
```
- **SAFE** only if worst-case spare ≥ 5 min **and** the data is fresh enough.
- **LIKELY MISS** if even the best case (no trend) misses, or the projection misses by 3+ min.
- Otherwise **AT RISK**.
- Data older than 15 min adds a safety margin (up to 20 min). Older than 30 min = "uncertain", never Safe.
- Transfer time: user choice, or auto from platform numbers (same platform 2 min, far platforms up to 10).

**2. When to alert (alertPolicy.js)**
- Alert only when the status **changes**.
- Getting worse: wait for **one more check** (no false alarms from one noisy update), **unless** it's a likely miss, less than 30 min to departure, or a big jump (10+ min).
- Getting better: needs 2 checks in a row + confidence ≥ 60% (good news, like TripIt's "pulled-in").
- One-time alerts: live updates lost (30+ min), platform change, dense fog, Go Now.

Every decision is saved to the trip's timeline, so users (and judges) can see *why*.

---

## ☁️ Deploy on AWS

### Architecture
```
               ┌──────────── Amazon Cognito (email + Google login)
               │
React (Amplify Hosting) ──► API Gateway (HTTP API, JWT auth) ──► Lambda (api) ──► DynamoDB
                                                                     │
Amazon EventBridge (every 2 min) ──► Lambda (checker) ──► DynamoDB ──┴──► Amazon SNS (email / SMS)
                                                       └──► Amazon Bedrock (AI helper, optional)
```

### 1. Install tools (one time)
- AWS CLI: https://aws.amazon.com/cli/ then run `aws configure` with your Region (our live app uses `ap-southeast-2`)
- AWS SAM CLI: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

### 2. Deploy the backend
```cmd
cd fog-mode
sam build
sam deploy --guided
```
Answers:
- Stack name: `fog-mode`
- Region: your Region (ours: `ap-southeast-2`)
- `CognitoDomainPrefix`: something unique, e.g. `fogmode-shubham`
- `AppUrl`: keep `http://localhost:5173/` for now
- `GoogleClientId` / `GoogleClientSecret`: leave empty for now (step 4)
- Others: press Enter
- "ApiFunction has no authentication. Is this okay?" → **y** (those public routes are /health, /trains, /share)
- Save to samconfig.toml → **Y**

Copy the **Outputs** (ApiUrl, UserPoolId, UserPoolClientId, CognitoDomain, GoogleRedirectUri).

> **Tip:** if you signed in with `aws login` and CloudFormation fails with *"The security token included in the request is invalid"*, create an IAM role that only CloudFormation can use, then deploy with `sam package` + `aws cloudformation deploy --role-arn <that role>`. That is how our live app is deployed.

### 3. Create the demo login in Cognito
```cmd
cd backend
set USER_POOL_ID=<UserPoolId from outputs>
set AWS_REGION=ap-southeast-2
npm run seed:aws-demo
```

### 4. Google login (optional but recommended)
1. https://console.cloud.google.com → APIs & Services → Credentials → **Create OAuth client ID** → Web application.
2. Authorized JavaScript origins: `https://<CognitoDomain>`
3. Authorized redirect URI: the **GoogleRedirectUri** output (`https://<CognitoDomain>/oauth2/idpresponse`).
4. Redeploy with the keys:
   ```cmd
   sam deploy --parameter-overrides CognitoDomainPrefix=fogmode-shubham GoogleClientId=xxx.apps.googleusercontent.com GoogleClientSecret=xxxx
   ```

### 5. Host the frontend on AWS Amplify
1. Push this folder to GitHub.
2. AWS Console → **Amplify** → Create app → GitHub → pick the repo. It finds `amplify.yml` (frontend folder) automatically.
3. Add environment variables (from the outputs, see `frontend/.env.production.example`):
   ```
   VITE_AUTH_MODE=cognito
   VITE_API_URL=<ApiUrl>
   VITE_COGNITO_USER_POOL_ID=<UserPoolId>
   VITE_COGNITO_CLIENT_ID=<UserPoolClientId>
   VITE_COGNITO_DOMAIN=<CognitoDomain>
   VITE_GOOGLE_ENABLED=true
   VITE_DEMO_EMAIL=demo@fogmode.app
   VITE_DEMO_PASSWORD=FogDemo@2026
   ```
4. **Rewrites and redirects** → add: source `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>` → target `/index.html` → type `200 (Rewrite)` (so page refresh works).
5. Deploy, then redeploy the backend with your Amplify URL so Google login can redirect back:
   ```cmd
   sam deploy --parameter-overrides CognitoDomainPrefix=fogmode-shubham AppUrl=https://main.xxxx.amplifyapp.com/ GoogleClientId=... GoogleClientSecret=...
   ```

### 6. Alerts
- **Email:** the first time an email is used on a trip, Amazon SNS sends "AWS Notification - Subscription Confirmation". Click **Confirm subscription**.
- **SMS:** new AWS accounts are in the SMS sandbox. Add and verify your number in **SNS → Text messaging (SMS) → Sandbox destination phone numbers**.

### 7. AI helper with Amazon Bedrock (optional)
In the Bedrock console, enable access to a model your region supports. Then:
```cmd
sam deploy --parameter-overrides ... BedrockModelId=<model or inference profile id>
```
With no model set, the helper uses built-in rules, so the feature still works.

### 8. Live data (optional)
- **Fog forecast: on by default.** Every check reads the real visibility forecast for the start and change stations from [Open-Meteo](https://open-meteo.com/) (free, no key, non-commercial use, about once every 30 min per trip). If it fails, the sample forecast is used. Set `LIVE_WEATHER=off` to turn it off.
- **Train delays: needs a key.** Sign up at [railradar.in](https://railradar.in/docs) (free plan: 500 requests a month) and redeploy with:
  ```cmd
  sam deploy --parameter-overrides ... RailRadarApiKey=<your key>
  ```
  For local mode: put `RAILRADAR_API_KEY=<your key>` in `backend/.env` (ignored by Git, never sent to AWS). `npm run dev` reads it.
  Only real train numbers you type use it (demo trips and the sample timetable stay on sample data). Each train is asked about at most every 15 min, and only while it is running. If RailRadar fails or does not know the train, the sample feed is used.


**Cost:** everything here fits the AWS Free Tier / new-account credits for a hackathon (Lambda, DynamoDB on-demand, EventBridge, a few SNS messages).

---

## 🎬 3-minute demo video plan

| Time | Show |
|---|---|
| 0:00–0:25 | Landing page. "Riya is going home from Delhi for Christmas. Fog has slowed her first train. Will she make her connection at Kanpur?" |
| 0:25–0:40 | Click **Log in as demo** (or Google login) → dashboard with 3 trips |
| 0:40–1:50 | Open Delhi → Patna. It's 🟢 Safe. Slider: delay 14 → 🟡 At risk (timeline: "waiting for one more update"). Click **Run check now** → alert. Click **Fog builds up** → 🔴 Likely miss, alert with next train. Click **Drop updates** → "Last update 39 min ago", confidence drops, "Live updates lost" alert. Show **Why this status?** |
| 1:50–2:15 | AI helper "What should I do?", Hindi toggle, WhatsApp share, family live link, platform change alert |
| 2:15–2:45 | Architecture: EventBridge → Lambda → DynamoDB → SNS, Cognito, API Gateway, Amplify. Show the AWS console briefly + an SNS email arriving |
| 2:45–3:00 | How we handle patchy data in one sentence + what's next (real train API) |

---

## 📁 Project structure
```
fog-mode/
├─ template.yaml           AWS SAM: DynamoDB, SNS, Cognito, API Gateway, Lambdas, EventBridge
├─ amplify.yml             Amplify Hosting build
├─ backend/
│  ├─ src/lib/riskEngine.js    ⭐ status math (trend, freshness, transfer)
│  ├─ src/lib/alertPolicy.js   ⭐ when to alert
│  ├─ src/lib/feed.js          mock live feed + Fog Simulator (swap for a real API)
│  ├─ src/lib/messages.js      alert text (English + Hindi)
│  ├─ src/lib/tripService.js   create / check / deliver alerts / demo trips
│  ├─ src/handlers/            Lambda: api, checker (EventBridge), preSignUp (Cognito)
│  ├─ src/store/               memory (local) + DynamoDB
│  ├─ src/notify/              local console + Amazon SNS
│  ├─ src/local/server.js      local Express server (runs checker every 30 s)
│  └─ test/                    unit tests for the hard part
└─ frontend/               React + Vite + Tailwind + Framer Motion
   └─ src/pages/           Landing, Login/Signup, Dashboard, NewTrip, TripDetail, SharePage
```

## 🔌 Using real train data later
Replace `driftFeeds()` in `backend/src/lib/feed.js` with a call to a live train API that returns `{ delayMin, at, platform }` per train, and replace `backend/src/data/trains.js` with a real timetable. Nothing else needs to change.

> Train numbers, names and times in this project are **sample data** for the demo, not live Indian Railways data.
