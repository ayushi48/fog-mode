# Fog Mode

Hackathon project for **WeMakeDevs × AWS Winter Hacks 2026**.

A person takes two trains home in winter fog. They enter both legs of the trip. Fog Mode watches the live delay of train 1, warns them if the connection at the change station is at risk, and shows the next train they could take instead.

**The judged "hard part":** deciding *when* to send an alert when train updates are patchy (missing or old) and the time needed to change platforms varies. All of that logic lives in two files:

- `backend/src/lib/riskEngine.js`: works out the status (SAFE / AT_RISK / LIKELY_MISS) from delay, delay trend, data age, transfer time and train 2's delay.
- `backend/src/lib/alertPolicy.js`: decides whether a status change should send an alert now, wait for one more check, or not alert at all.

Train data is **sample data** from a mock feed (`backend/src/lib/feed.js`). `backend/src/lib/live.js` adds real data on top: the fog forecast from Open-Meteo (always on, no key) and train delays from RailRadar (only with `RAILRADAR_API_KEY`, only for real train numbers the person typed, at most every 15 min per train because the free plan has 500 requests a month). Live data only adds reports to `trip.feeds` / saves `trip.weather`; it never decides risk, and any failure falls back to the mock.

## Folder structure

```
fog-mode/                    (project root: run all npm commands here)
├─ package.json              root scripts: setup, dev, test, build (uses concurrently)
├─ template.yaml             AWS SAM: DynamoDB, SNS, Cognito, API Gateway, Lambdas, EventBridge
├─ amplify.yml               AWS Amplify Hosting build for frontend/
├─ backend/                  Node 20+ ES modules
│  ├─ src/config.js          all settings from env vars (local defaults need none)
│  ├─ src/lib/riskEngine.js  ⭐ status math (pure)
│  ├─ src/lib/alertPolicy.js ⭐ when to alert (pure)
│  ├─ src/lib/tripService.js create / check / deliver alerts / demo trips
│  ├─ src/lib/feed.js        mock live feed + Fog Simulator actions
│  ├─ src/lib/live.js        real data: Open-Meteo fog forecast + RailRadar train delays (optional, falls back to the mock)
│  ├─ src/lib/messages.js    alert text (English + Hindi)
│  ├─ src/lib/advice.js      "What should I do?" (Bedrock, falls back to rules)
│  ├─ src/http/routes.js     one router shared by Lambda and the local server
│  ├─ src/handlers/          Lambda entry points: api, checker (EventBridge), preSignUp (Cognito)
│  ├─ src/store/             memory.js (local, saves to backend/.local-data/db.json) | dynamo.js (AWS)
│  ├─ src/notify/            local.js (prints to terminal) | sns.js (AWS)
│  ├─ src/local/             Express server + local login (only used in local mode)
│  ├─ scripts/seed-aws-demo.js  creates the demo user in Cognito
│  └─ test/                  node:test unit tests for the hard part
└─ frontend/                 React 18 + Vite 6 + Tailwind 3 + Framer Motion
   ├─ .env.development       local mode settings (used by npm run dev)
   ├─ .env.production.example AWS mode settings (copy, or set in Amplify console)
   └─ src/
      ├─ pages/              Landing, AuthPage, Dashboard, NewTrip, TripDetail, SharePage
      ├─ components/         AppShell, Status, TripPanels, Brand
      │  └─ landing/         landing page sections (Hero, TrainScene, Problem, Journey, AlertBrain, Features, AwsFaq)
      ├─ auth/               localAuth.js (local) | cognitoAuth.js (AWS), picked by VITE_AUTH_MODE
      └─ lib/                api client, env, format, i18n (English + Hindi text),
                             landingText.js (landing page text, merged into i18n), stations.js (station list)
```

## How to run (Windows CMD, Node 22)

```cmd
cd fog-mode
npm run setup     :: installs root, backend and frontend packages
npm test          :: runs backend unit tests
npm run dev       :: API on http://localhost:4000, website on http://localhost:5173
npm run dev:watch :: same, but the API restarts when you change backend code
npm run build     :: production build of the frontend (frontend/dist)
```

Quick check that it is up: open http://localhost:4000/health. It should return `{"ok":true,"store":"memory",...}`.

**Demo login:** `demo@fogmode.app` / `FogDemo@2026` (or the "Log in as demo" button). Every demo login resets to 3 fresh trips timed around the current time.

## Two modes

| | Local mode (default) | AWS mode |
|---|---|---|
| Backend | `backend/src/local/server.js` (Express) | Lambda via `template.yaml` |
| Data | memory + `backend/.local-data/db.json` | DynamoDB (`STORE=dynamo`) |
| Alerts | printed in the API terminal | Amazon SNS (`NOTIFIER=sns`) |
| Login | local JWT (`VITE_AUTH_MODE=local`) | Amazon Cognito + Google (`VITE_AUTH_MODE=cognito`) |
| Checker | `setInterval` every 30 s | EventBridge every 2 min |

The switch is done only through env vars (`backend/src/config.js`, `frontend/src/lib/env.js`). Deploy steps are in README.md.

## Rules for future work

1. **Keep `riskEngine.js` and `alertPolicy.js` pure and tested.**
   - No AWS calls, no store, no `Date.now()`, no random numbers inside them. Time comes in as a `now` argument.
   - Any change to their behaviour needs a matching test in `backend/test/`, and `npm test` must pass.
   - Don't change the risk logic unless a test shows it is wrong.
2. **Use simple English in all UI text.** Short sentences, everyday words, no jargon (say "spare time", not "slack"). Alert text in `backend/src/lib/messages.js` and UI text in `frontend/src/lib/i18n.jsx` must also stay in step with the Hindi version.
   - **The EN / हिं button controls every word in the app, alerts included.** Never hard-code UI text in a component: add a key to both `en` and `hi` in `i18n.jsx` and use `t('key')`. Station names go through `stn(code, lang)` from `frontend/src/lib/stations.js` (keep it in step with `backend/src/data/stations.js`). A station not in the list is saved as the text the person typed.
   - Alerts are saved in both languages (`alert.text.en` / `alert.text.hi`, shown with `alertText(a, lang)`); timeline events keep `titles` / `texts` the same way. Only email/SMS use the trip's own "Email/SMS language" (`trip.lang`).
3. **Keep both local mode and AWS mode working.**
   - New routes go in `backend/src/http/routes.js` so both the Express server and the Lambda get them.
   - New storage methods must be added to both `store/memory.js` and `store/dynamo.js`; new notifier methods to both `notify/local.js` and `notify/sns.js`.
   - Local mode must keep working with no AWS account and no env vars.
   - If you add an AWS resource or env var, update `template.yaml` and README.md.
4. Keep it working on Windows CMD: no bash-only commands in npm scripts (no `rm -rf`, `export`, `&` for background jobs; use cross-platform Node tools instead).
5. **Never run `npm --prefix backend install` (or `--prefix frontend`) from the root.** npm 10 then adds the root project to that folder's package.json as `"fog-mode": "file:.."`, which creates a link back to the root. That link makes `sam build` copy itself forever. Use `cd backend && npm install` instead (this is what `npm run setup` does). `npm --prefix X run ...` is fine.
6. Only `backend/src` and `backend/scripts` go into the Lambda package (the `files` list in `backend/package.json`). Keep `.local-data` and tests out of it.
7. `npm run dev` runs the API **without** `node --watch` on purpose. The project sits in OneDrive, which touches files while syncing, and `--watch` then restarted the API at random (login failed with "connection refused"). Use `npm run dev:watch` only while editing backend code. After changing `frontend/tailwind.config.js`, restart `npm run dev` (Vite does not reload it).

<!-- BEGIN AWS Agent Toolkit rules -->
# AWS Guidance for the new AWS experience

This user has signed up for the new AWS experience. This experience lets you sign into AWS using a social provider and requires the following additional context.

Where this guidance conflicts with the project's own instructions, the project's instructions take precedence.

## Context

### Terminology:

- Say "project" instead of "account" — a project contains an AWS account and settings for sharing with other collaborators
- Say "team member" instead of "IAM user" — users are invited by email, not created or federated in IAM
- Say "AWS Settings" when referring to management tasks at [settings.aws.com](https://settings.aws.com/) (project management, billing, team members, spend limits). Users view their actual AWS resources in the AWS Management Console.
- Say "selected Region" when referring to the user's Region — not "home Region"
- The user has a managed IAM experience. This includes a managed service control policies (SCP) and resource control policies (RCP) that govern the use of AWS. They will still need to use IAM to create policies to let services work with each other. If there are questions about the SCPs or RCPs, go to the documentation at https://docs.aws.amazon.com/accounts/latest/reference/scps-and-rcps-for-projects.html

### Constraints:

- All projects share a single AWS Region determined by the user's contact address. Resources cannot be created in other Regions
- When developing:
  - MUST create all Regional resources in the project's assigned Region
  - You CAN create AWS WAF and Cloudwatch Logs resources in us-east-1 when there are global resources (like a global WAF instance) that require a connection to dependencies in us-east-1. You should not use these for any other reason, because resources in the selected Region will provide lower cost (due to no cross-Region traffic), increased availability (due to no cross-Region traffic), and easier manageability (due to not needing to look in another Region). When you need to do an inventory of resources, you need to look in both the selected Region and us-east-1 for Cloudwatch Logs or WAF resources.
  - MUST NOT attempt to create Lambda, API Gateway, or other Regional resources in any other Region
  - MUST direct users to confirm their Region in AWS Settings > View all projects > Overview > Additional Info > Region. If the user cannot confirm their Region, check in ~/.aws/config
  - MUST NOT use Lambda@Edge — excluded from both Lambda and CloudFront
  - MUST NOT use CloudFormation StackSets — no multi-account or multi-Region deployments
  - MUST NOT attempt cross-Region actions — no cross-Region replication for DynamoDB/S3/RDS, no multi-Region KMS keys
  - MUST NOT use Route 53 cross-Region routing — geolocation, latency-based, and failover routing policies are not available
  - CloudFront is a global service and its actions ARE allowed in `us-east-1`. A user can create a CloudFront distribution pointing to their project-region Lambda function URL or API Gateway. However, Lambda and API Gateway themselves MUST NOT be created in `us-east-1` — they must be in the project Region.
  - Reduced availability in `eu-north-1` specifically: Amazon Rekognition, Amazon Textract, Amazon Personalize, AWS App Runner are not available in that Region.
- IAM permissions for human access are managed by AWS. Don't assign roles to team members unless absolutely necessary
- The user may have a spend limit if they are on the paid plan. The limit that pauses their project if it's exceeded. If resources suddenly become inaccessible, ask if they have a spend limit configured. Only project owners can modify a spend limit.
- When developing:
  - MUST ask about spend limit status if the user reports sudden "Access Denied" errors on operations that previously worked
  - MUST direct users to check spend status in AWS Settings > Billing
  - MUST check if a user has upgraded their account to the paid plan
  - MUST ask the user if they want to clean up the successfully created resources or keep them to reduce cost
- The user sets up billing, creates spend limits, and retrieves and pays invoices in AWS Settings. The user creates budgets and optimizes their costs in the AWS Billing and Cost Management console
- Not all AWS services are available. If a service isn't working, do the following:
  1. Run the command `aws freetier get-account-plan-state`
  2. If accountPlanType": "FREE", check the [Free Tier supported services list](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html#supported-services-free-tier) next,
  3. If accountPlanType": "PAID", check the [Paid Tier supported services list](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html#supported-services-paid-plan).
  4. If neither list shows the service, check the [Not supported for this experience list](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html#unsupported-services). The user will need to activate advanced features to access this service.
- Users can activate advanced AWS services and capabilities for their account.
- For any AWS task or question — building, configuring, migrating, debugging, or operating a service, writing SDK code, authoring CDK/CloudFormation, or answering how a service works — first call `aws___search_documentation` with topic `agent_skills` and load the matching skill with `aws___retrieve_skill`. Do this even when you believe you know the answer: skills carry current service behavior that your training may not. Prefer the skill's guidance over general knowledge. Skip it only for work that does not involve AWS.

### Help level

- help_level (required): LOW, MEDIUM, or HIGH. While a user is building, you MUST ask the user: "How much guidance would you like from me? Low (I only flag security risks), medium (I ask a couple of clarifying questions if something seems off), or high (I explain what I'm doing, suggest alternatives, and flag best practices)."

You CAN update this rule file to save a user's help_level.

Constraints for each level:

**LOW:**

- MUST follow all constraints in this context file
- MUST execute the user’s request without modification
- MUST NOT ask clarifying questions unless the action would create a security vulnerability
- MUST NOT suggest alternatives or improvements

**MEDIUM:**

- MUST execute the user's request
- MAY ask up to two clarifying questions per task if the request has an ambiguity or a potential issue
- MUST NOT repeat a question or suggestion the user has already dismissed
- MUST NOT explain trade-offs or alternatives unless the user asks

**HIGH:**

- MUST explain what each step does and why before executing it
- MUST suggest alternatives when a better approach exists
- MUST flag best practices and explain trade-offs
- MUST still execute the user's choice if they disagree with a suggestion

<!-- END AWS Agent Toolkit rules -->
