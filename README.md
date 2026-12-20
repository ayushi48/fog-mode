<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:4FA3E0,50:8CCBF2,100:D6EEFB&height=230&section=header&text=Fog%20Mode&fontSize=68&fontColor=0B2A4A&fontAlignY=36&desc=Your%20first%20train%20is%20late.%20Will%20you%20make%20the%20second%3F&descSize=22&descAlignY=58&descColor=0B2A4A" alt="Fog Mode - Your first train is late. Will you make the second?" width="100%" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&pause=1000&color=2B7BB9&center=true&vCenter=true&width=720&lines=Two+trains.+One+foggy+night.;Will+you+make+your+connection%3F;Warned+early%2C+with+your+next+option." alt="Typing SVG" />

<br/>

[![Live App](https://img.shields.io/badge/LIVE_APP-Try_it_now-4FA3E0?style=for-the-badge&logo=amazonaws&logoColor=white)](https://main.dvf9ekhu670u4.amplifyapp.com)
[![Demo Video](https://img.shields.io/badge/DEMO_VIDEO-Under_3_min-0B5CAD?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/Q470mlnriFE)
[![Ayushi](https://img.shields.io/badge/GITHUB-Ayushi_Kumari-1F2937?style=for-the-badge&logo=github&logoColor=white)](https://github.com/ayushi48)
[![Shubham](https://img.shields.io/badge/GITHUB-Shubham_Kumar-1F2937?style=for-the-badge&logo=github&logoColor=white)](https://github.com/shubham-kumar145)

<br/>

<img src="https://skillicons.dev/icons?i=react,nodejs,express,tailwind,vite,js,aws&theme=light" alt="Tech stack" />

<br/><br/>

![AWS](https://img.shields.io/badge/AWS-Serverless-232F3E?style=flat-square)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Tests](https://img.shields.io/badge/tests-17_passing-22c55e?style=flat-square)
![Languages](https://img.shields.io/badge/UI-English_%7C_Hindi-f97316?style=flat-square)

</div>

Fog Mode is for people taking two trains home in winter fog. Enter both legs of the trip. Fog Mode watches the live delay, warns you early if your connection is at risk, and shows the next train you can take.

Built for **WeMakeDevs × AWS Winter Hacks 2026** (Fog Mode idea) by **Ayushi Kumari** and **Shubham Kumar**.

**🔗 Live app:** https://main.dvf9ekhu670u4.amplifyapp.com (click **"Log in as demo"**, or sign in with Google)

**🎬 Demo video (under 3 min):** https://youtu.be/Q470mlnriFE

---

## ⚡ Fog Mode in 10 seconds

| 1️⃣ Enter | 2️⃣ Watch | 3️⃣ Get warned | 4️⃣ Switch |
|:---:|:---:|:---:|:---:|
| 🚆 Both legs of your trip | 📡 Train delay + 🌫️ fog forecast | 🔔 In-app, email and SMS alerts | 🚉 The next train you can take |

| 🟢 SAFE | 🟡 AT RISK | 🔴 LIKELY MISS |
|:---:|:---:|:---:|
| You have enough time, even allowing for old data | Delay is rising or data is old. Stay alert | You will probably miss it. Here is your next train |

---

## 🧭 Table of Contents

| | |
|---|---|
| 📝 [Writeup](#writeup) | 👀 [Judge's 2-minute tour](#tour) |
| ✨ [Features](#features) | 🧠 [How the "hard part" works](#hard-part) |
| 🏗️ [System architecture](#architecture) | 🔌 [Live data sources](#live-data) |
| 🚀 [Run it locally](#run) | ☁️ [Deploy on AWS](#deploy) |
| 📁 [Project structure](#structure) | 🙏 [Credits and authors](#credits) |

---

<a id="writeup"></a>

## 📝 Writeup

### 🚆 The problem
In December and January, thick fog in North India makes trains run hours late. Many people get home with **two trains**: for example Delhi → Kanpur, then Kanpur → Patna.

When the first train is late, they don't know if they will still catch the second one. Train status apps show one train at a time; nobody tells you **"your connection is now at risk, here is your next option"**.

Updates are also patchy: the status can be 40 minutes old, and nobody tells you how far to trust it.

### 👤 Who it is for
- 🎓 A student going home for the winter break
- 🌙 A worker on the night train
- 👨‍👩‍👧 A family helping an elderly parent change trains

They want one simple answer: **"Will I make my connection, and what do I do if not?"**

### 🛠️ What we built
- 🚆 **Two-leg trip form.** Pick real trains between two stations (from RailRadar) or type them in.
- 🚦 **Live status card.** Safe / At risk / Likely miss, with "You'll have 9 min to change. You need 8."
- 🔔 **Smart alerts** that fire only when it matters, plus the next trains you can take.
- 🔍 **"Why this status?"** and a decision timeline, so you can see the reasoning behind every alert.
- 🌫️ **Real fog forecast** (Open-Meteo) and **real train delays** (RailRadar) for real train numbers.
- 🎮 **Fog Simulator** to show the alert logic: fog builds up, updates drop, platform changes.
- 🇮🇳 **Hindi and English**, a WhatsApp share and a public live link for family.
- 🔐 **Sign in with email or Google** (Amazon Cognito), light and dark theme, and a privacy page.

### 🧩 The hard part
> 💡 *"Deciding when to send an alert when train updates are patchy and the time it takes to change platforms varies."*

We handle it in two small, tested files. In short:

- 🕰️ Old data adds a safety margin and is never called "Safe"
- 📈 A rising delay is projected forward
- ⏳ A worse status waits for one more check unless it is urgent
- 🚶 Change time comes from the platform numbers or the traveller's own choice

### ☁️ Where AWS fits
Everything runs on AWS in one Region (`ap-southeast-2`), deployed with **AWS SAM**:

| AWS service | Its job in Fog Mode |
|---|---|
| ⏱️ **Amazon EventBridge** | Runs the checker every 2 minutes, day and night |
| ⚡ **AWS Lambda** | `api` (the REST API), `checker` (checks every active trip, decides alerts), `preSignUp` (Cognito trigger) |
| 🗄️ **Amazon DynamoDB** | Trips, alerts, decision timeline, share links (with TTL so old trips clean themselves up) |
| 📣 **Amazon SNS** | Email and SMS alerts to the traveller and their family |
| 🚪 **Amazon API Gateway** (HTTP API) | Public routes + routes protected by a Cognito JWT authorizer |
| 🔐 **Amazon Cognito** | Sign up, log in with email or **Google**, demo account |
| 🌐 **AWS Amplify Hosting** | Hosts the React website |
| 📜 **AWS SAM / CloudFormation** | The whole backend is one template (`template.yaml`) |
| 🧠 **Amazon Bedrock** *(optional, off in the live app)* | The AI helper can use a Bedrock model; without one it uses built-in rules |

> [!TIP]
> Local mode (`npm run dev`) runs the same logic with an in-memory store and console alerts, so it works with no AWS account.

### 🤖 Built with AI tools
We used **Claude Code** (Anthropic) as a coding assistant for code, tests, UI work, deployment scripts and docs. The idea, the alert rules and every decision were reviewed and tested by us.

---

<a id="tour"></a>

## 👀 Judge's 2-minute tour

1. Open the [live app](https://main.dvf9ekhu670u4.amplifyapp.com) and click **"Log in as demo"**.
2. Open **Delhi → Patna via Kanpur**. It starts 🟢 **Safe**.
3. In the **Fog Simulator**, drag Train 1's delay to about 14 min. The status turns 🟡 **At risk**, and the timeline says it is waiting for one more update.
4. Click **Run check now** to send the alert.
5. Click **Fog builds up**. The delay climbs, the status turns 🔴 **Likely miss**, and a next train is suggested.
6. Click **Drop updates**. The data is now old, confidence falls and a "Live updates lost" alert appears.
7. Open **Why this status?**, ask the AI helper *"What should I do?"*, and switch to **हिं**.

> [!NOTE]
> The demo account is shared. Each demo login makes 3 fresh trips and removes the old ones, so an old trip link may stop working. Sign up for your own account to keep your trips.
>
> Demo trips use a **practice feed** so the story is the same every time and you can drive it with the Fog Simulator. Trips with real train numbers use **live RailRadar data**.

---

<a id="features"></a>

## ✨ Features

### 🟦 Core: the trip and the answer

| Feature | What it does |
|---|---|
| 🚆 Trip form | Both legs: real trains between two stations (RailRadar) or type your own; Train 2's date fills itself in |
| 🚶 Transfer time picker | Auto (platform numbers) · Same platform 2 min · Bridge 8 min · Luggage / elderly 15 min |
| 🚦 Live status card | 🟢 Safe / 🟡 At risk / 🔴 Likely miss + "You'll have 4 min to change. You need 8." |
| ➡️ Next train suggestion | Next trains from the change station, with time and platform |
| 🔔 Alerts | In-app + email/SMS via **Amazon SNS**, in the language chosen for the trip |
| 📋 My trips | All your trips, unread alerts, delete a trip, and **made / missed** once it is over |

### 🟪 Hard part: smart under bad data

| Feature | What it does |
|---|---|
| 🕰️ Data freshness | "Last update: 25 min ago", confidence %, old data never shows Safe |
| 📈 Delay trend | A rising delay (10 → 18 → 25) is projected forward, so we alert early |
| 🎯 Smart alert timing | Alerts only when the status changes; small changes wait 1 more check; urgent ones go now |
| 🔍 "Why this status?" | Step-by-step reasons + a full decision timeline |
| 🎮 Fog Simulator | Delay sliders for both trains, "fog builds up", "drop updates", dense fog on/off, platform change |

### 🟩 A travel assistant feel

| Feature | What it does |
|---|---|
| 🌫️ Fog risk alert | Real visibility forecast at the start and change stations (Open-Meteo); alert when dense fog is expected |
| 👨‍👩‍👧 Family circle | A family member is told when the status changes, plus a public live-status link |
| 🚉 Platform guide | "Train 2 leaves from platform 6, ~8 min walk" + platform-change alert |
| 🏃 Go Now | "Leave by 5:10 PM" reminder for the first train, based on your travel time to the station |

### 🟨 Extras and app experience

| Feature | What it does |
|---|---|
| 💬 Share | One-tap WhatsApp message and "Copy live link" |
| 🤖 AI helper | "What should I do?" with rule-based answers; **Amazon Bedrock** can be switched on |
| 🇮🇳 Hindi | The app and alerts in Hindi or English |
| 🌌 Landing page | Animated fog, moving train, live status demo, **live "Fog right now" strip** (real visibility at 8 busy stations from Open-Meteo), **animated AWS diagram** (EventBridge → Lambda → DynamoDB → SNS → phone) |
| 🌗 Light / dark theme | Light by default, one-click switch on every page, remembered for next time |
| 🔐 Auth | Sign up / log in with email or **Continue with Google** (Amazon Cognito), one-click **demo login**, clear messages for "not registered", "wrong password" and "already registered"; after login you go straight to **My trips** |
| 🛡️ Privacy page | What we store, why, and that trips delete themselves 2 days after the trip |

---

<a id="architecture"></a>

## 🏗️ System Architecture

```mermaid
flowchart LR
    U([👤 Traveller]) --> W[AWS Amplify<br/>React app]
    W -->|sign in| C[Amazon Cognito]
    W -->|HTTPS + JWT| G[API Gateway<br/>HTTP API]
    G --> A[Lambda: api]
    E[EventBridge<br/>every 2 min] --> K[Lambda: checker]
    A <--> D[(DynamoDB)]
    K <--> D
    K --> S[Amazon SNS<br/>email / SMS]
    A --> S
    K -.-> M[Open-Meteo<br/>fog forecast]
    K -.-> R[RailRadar<br/>train delays]
    A -.->|optional| B[Amazon Bedrock]
```

<details>
<summary><b>Plain text version</b></summary>

```
               ┌──────────── Amazon Cognito (email + Google login)
               │
React (Amplify Hosting) ──► API Gateway (HTTP API, JWT auth) ──► Lambda (api) ──► DynamoDB / SNS
                                                                     └──► Amazon Bedrock (AI helper, optional)

Amazon EventBridge (every 2 min) ──► Lambda (checker) ──► DynamoDB ──► Amazon SNS (email / SMS)
                                           └──► Open-Meteo (fog) + RailRadar (delays)
```
</details>

---

<a id="run"></a>

## 🚀 Run it locally (Windows CMD, VS Code)

> [!NOTE]
> Needs **Node.js 20+**. No AWS account needed for local mode.

```cmd
cd fog-mode
npm run setup
npm run dev
```

| 🌐 Website | ⚙️ API |
|---|---|
| http://localhost:5173 | http://localhost:4000 |

Changing backend code? Use `npm run dev:watch` instead, so the API restarts by itself. (Plain `npm run dev` does not, so cloud-sync tools like OneDrive can't restart it in the middle of a demo.)

**🔑 Demo login:** `demo@fogmode.app` / `FogDemo@2026` (or just click **"Log in as demo"**).

The demo account gets 3 fresh trips timed around *right now*:

| # | Trip | What it shows |
|:---:|---|---|
| 1️⃣ | Delhi → Patna via Kanpur | Starts 🟢 Safe. Use the simulator to break it |
| 2️⃣ | Delhi → Gorakhpur via Lucknow | Travelling with an elderly parent (15 min transfer), tight, alerts in Hindi |
| 3️⃣ | Delhi → Prayagraj via Kanpur | Leaves soon, shows the **Go Now** reminder |

In local mode, email/SMS alerts are printed in the API terminal instead of being sent. Google login only works after AWS deploy.

🧪 Run the tests:
```cmd
npm test
```

---

<a id="hard-part"></a>

## 🧠 How the "hard part" works

> *Deciding when to send an alert when train updates are patchy and the time it takes to change platforms varies.*

All of it is in two small, tested files: [`riskEngine.js`](backend/src/lib/riskEngine.js) and [`alertPolicy.js`](backend/src/lib/alertPolicy.js).

### 1️⃣ Status (riskEngine.js)
```
expected arrival = scheduled arrival + projected delay
projected delay  = current delay + trend × time left (damped, capped)
gap              = train 2 departure (+ half of train 2's delay, only if fresh) − expected arrival
spare            = gap − transfer time
worst case spare = spare − stale-data margin
```

| Status | Rule |
|---|---|
| 🟢 **SAFE** | Only if worst-case spare ≥ 5 min **and** the data is fresh enough |
| 🔴 **LIKELY MISS** | If even the best case (no trend) misses, or the projection misses by 3+ min |
| 🟡 **AT RISK** | Otherwise |

- 🕰️ Data older than 15 min adds a safety margin (up to 20 min). Older than 30 min = "uncertain", never Safe.
- 🚶 Transfer time: the user's choice, or auto from platform numbers (same platform 2 min, far platforms up to 10).

### 2️⃣ When to alert (alertPolicy.js)
- 🔄 Alert only when the status **changes**.
- 📉 Getting worse: wait for **one more check** (no false alarms from one noisy update), **unless** it's a likely miss, 30 min or less to departure, or a big jump (10+ min).
- 📈 Getting better: needs confidence ≥ 60%, and 2 checks in a row unless departure is near.
- 1️⃣ One-time alerts: live updates lost (30+ min), platform change, dense fog, Go Now.

📝 Level changes, held alerts and sent alerts are saved to the trip's timeline, so users (and judges) can see *why*.

---

<a id="live-data"></a>

## 🔌 Live data sources

Fog Mode uses two outside APIs for two different jobs.

| | 🌫️ Open-Meteo | 🚆 RailRadar |
|---|---|---|
| **Question it answers** | "Will it be foggy at my stations?" | "How late is my train right now?" |
| **In Fog Mode** | Powers the Fog risk card with a real forecast | Delay and platform for Safe / At risk / Likely miss; train list in the trip form |
| **Sign-up** | No key, free for non-commercial use | Needs an API key (free plan: 500 requests a month) |

If an API fails or does not know a train, Fog Mode keeps working: old or missing updates add safety time, and it never says Safe on stale data.

> [!NOTE]
> **Live train data:** real train numbers you type or pick with "Find real trains" get live delays and platforms from RailRadar. The demo account's trips use a practice feed on purpose, so judges can try the Fog Simulator.

---

<a id="deploy"></a>

## ☁️ Deploy on AWS

<details>
<summary><b>🧰 1. Install tools (one time)</b></summary>

- AWS CLI: https://aws.amazon.com/cli/ then run `aws configure` with your Region (our live app uses `ap-southeast-2`)
- AWS SAM CLI: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

</details>

<details>
<summary><b>⚙️ 2. Deploy the backend</b></summary>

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
- "ApiFunction has no authentication. Is this okay?" → **y** (those public routes are /health, /stations, /trains, /share)
- Save to samconfig.toml → **Y**

Copy the **Outputs** (ApiUrl, UserPoolId, UserPoolClientId, CognitoDomain, GoogleRedirectUri).

> **Tip:** if you signed in with `aws login` and CloudFormation fails with *"The security token included in the request is invalid"*, create an IAM role that only CloudFormation can use, then deploy with `sam package` + `aws cloudformation deploy --role-arn <that role>`. That is how our live app is deployed.

</details>

<details>
<summary><b>👤 3. Create the demo login in Cognito</b></summary>

```cmd
cd backend
set USER_POOL_ID=<UserPoolId from outputs>
set AWS_REGION=ap-southeast-2
npm run seed:aws-demo
```

</details>

<details>
<summary><b>🔑 4. Google login (optional)</b></summary>

1. https://console.cloud.google.com → APIs & Services → Credentials → **Create OAuth client ID** → Web application.
2. Authorized JavaScript origins: `https://<CognitoDomain>`
3. Authorized redirect URI: the **GoogleRedirectUri** output (`https://<CognitoDomain>/oauth2/idpresponse`).
4. Redeploy with the keys:
   ```cmd
   sam deploy --parameter-overrides CognitoDomainPrefix=fogmode-shubham GoogleClientId=xxx.apps.googleusercontent.com GoogleClientSecret=xxxx
   ```

</details>

<details>
<summary><b>🌐 5. Host the frontend on AWS Amplify</b></summary>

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

</details>

<details>
<summary><b>📣 6. Alerts</b></summary>

- **Email:** the first time an email is used on a trip, Amazon SNS sends "AWS Notification - Subscription Confirmation". Click **Confirm subscription**.
- **SMS:** new AWS accounts are in the SMS sandbox. Add and verify your number in **SNS → Text messaging (SMS) → Sandbox destination phone numbers**.

</details>

<details>
<summary><b>🧠 7. AI helper with Amazon Bedrock (optional)</b></summary>

In the Bedrock console, enable access to a model your Region supports. Then:
```cmd
sam deploy --parameter-overrides ... BedrockModelId=<model or inference profile id>
```
With no model set, the helper uses built-in rules, so the feature still works.

</details>

<details>
<summary><b>📡 8. Live data (optional)</b></summary>

- **Fog forecast: on by default.** Checks read the real visibility forecast for the start and change stations from [Open-Meteo](https://open-meteo.com/) (free, no key, non-commercial use, about once every 30 min per trip). If it fails, the last forecast or a built-in estimate is used. Set `LIVE_WEATHER=off` to turn it off.
- **Train delays: needs a key.** Sign up at [railradar.in](https://railradar.in/docs) and redeploy with:
  ```cmd
  sam deploy --parameter-overrides ... RailRadarApiKey=<your key>
  ```
  For local mode: put `RAILRADAR_API_KEY=<your key>` in `backend/.env` (ignored by Git, never sent to AWS). `npm run dev` reads it.
  Real train numbers you type or pick use it (demo trips stay on the practice feed for the Fog Simulator). Each train is asked about at most every 15 min, and only while it is running.

</details>

> [!IMPORTANT]
> 💰 **Cost:** everything here fits the AWS Free Tier / new-account credits for a hackathon (Lambda, DynamoDB on-demand, EventBridge, a few SNS messages).

---

<a id="structure"></a>

## 📁 Project structure
```
fog-mode/
├─ template.yaml           AWS SAM: DynamoDB, SNS, Cognito, API Gateway, Lambdas, EventBridge
├─ amplify.yml             Amplify Hosting build
├─ backend/
│  ├─ src/lib/riskEngine.js    ⭐ status math (trend, freshness, transfer)
│  ├─ src/lib/alertPolicy.js   ⭐ when to alert
│  ├─ src/lib/live.js          Open-Meteo fog forecast + RailRadar delays
│  ├─ src/lib/feed.js          practice feed for demo trips + Fog Simulator
│  ├─ src/lib/messages.js      alert text (English + Hindi)
│  ├─ src/lib/tripService.js   create / check / deliver alerts / demo trips
│  ├─ src/http/routes.js       one router for Lambda and the local server
│  ├─ src/handlers/            Lambda: api, checker (EventBridge), preSignUp (Cognito)
│  ├─ src/store/               memory (local) + DynamoDB
│  ├─ src/notify/              local console + Amazon SNS
│  ├─ src/local/server.js      local Express server (runs checker every 30 s)
│  └─ test/                    unit tests (risk, alerts, live data)
└─ frontend/               React + Vite + Tailwind + Framer Motion
   └─ src/pages/           Landing, Login/Signup, Dashboard, NewTrip, TripDetail, SharePage, Privacy
```

---

<a id="credits"></a>

## 🙏 Credits and licences
- 🌫️ **[Open-Meteo](https://open-meteo.com/)**: weather forecast, current visibility and geocoding API, data under **CC BY 4.0** (free for non-commercial use). Credited in the app's Fog card and the landing page's live fog strip.
- 🚆 **[RailRadar](https://railradar.in/)**: live train running status and trains between stations (free developer plan).
- 📚 Open-source libraries: React, Vite, Tailwind CSS, Framer Motion, React Router, lucide-react, Express, AWS SDK for JavaScript v3, amazon-cognito-identity-js (see `package.json` files).

## 👥 Authors
**[Ayushi Kumari](https://github.com/ayushi48)** and **[Shubham Kumar](https://github.com/shubham-kumar145)**

| | Member | Role |
|---|---|---|
| 👩‍💻 | **[Ayushi Kumari](https://github.com/ayushi48)** (team lead) | Product design, the alert logic (the "hard part"), AWS SAM backend, trip form, trip page, landing page |
| 👨‍💻 | **[Shubham Kumar](https://github.com/shubham-kumar145)** | AWS deploys, alerts (SNS, email/SMS), Cognito + Google login, live fog data, Hindi, dashboard, demo video |

<div align="center">

Built for **WeMakeDevs × AWS Winter Hacks 2026** (Fog Mode idea)

*Built with ❤️ on AWS using React, Node.js and Claude Code*

</div>
