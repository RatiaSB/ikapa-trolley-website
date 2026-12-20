# Ikapa Trolley Services website

A static, responsive website built with HTML, CSS and vanilla JavaScript.

## Live website

https://ikapatrolleyservices.netlify.app/

## Features

- Five pages: Home, About, Services, Pricing and Contact.
- Shared responsive navigation, contact details, quote forms and WhatsApp links.
- Quote forms prepare an enquiry; visitors choose whether to send it by WhatsApp or email.
- Static assets are built into `dist/` for production deployment. Project documentation and source tooling are not published.

<!-- BEGIN AUTO-GENERATED PROJECT REFERENCE -->
## Project structure

```text
ikapa-trolley-website/
|-- .github/
|   `-- workflows/
|       `-- deploy.yml
|-- .vscode/
|   `-- tasks.json
|-- css/
|   `-- style.css
|-- images/
|   |-- .gitkeep
|   |-- hero.jpeg
|   |-- IKAPA Trolley Logo.png
|   |-- shopping-centre.jpeg
|   |-- Trolley Maintenance.jpeg
|   |-- trolley ver1.jpg
|   |-- trolley.jpeg
|   |-- WhatsApp Image 2026-12-20 at 14.22.49.jpeg
|   |-- WhatsApp Image 2026-12-20 at 14.25.42.jpeg
|   `-- WhatsApp Image 2026-12-20 at 14.25.43.jpeg
|-- js/
|   `-- script.js
|-- scripts/
|   |-- build-site.mjs
|   |-- update-deployment-sheet.mjs
|   |-- update-readme.mjs
|   `-- watch-and-sync.mjs
|-- tests/
|   `-- automation.test.mjs
|-- .gitignore
|-- about.html
|-- contact.html
|-- index.html
|-- netlify.toml
|-- package-lock.json
|-- package.json
|-- pricing.html
|-- README.md
`-- services.html
```

## Website pages

- `about.html` — Your Partner in Smarter Trolley Management
- `contact.html` — Contact Ikapa Trolley Services
- `index.html` — Keeping Retail Trolleys Moving. Keeping Your Business Running.
- `pricing.html` — Pricing and Service Estimates
- `services.html` — Our Services

## Page sections and features

### about.html

- Who we are
- Our mission
- Our vision
- Core values
- Reliability
- Flexibility
- Quality Service
- Cost Efficiency
- Company information

### contact.html

- Ikapa Trolley Services (Pty) Ltd
- Send us an enquiry

### index.html

- Trolleys that stay available, tidy and in service
- What we do
- Trolley Maintenance
- Trolley Recovery
- Trolley Bay Management
- Spray Painting
- Why Businesses Choose Ikapa
- Industries we serve
- Supermarkets
- Shopping centres
- Retail chains
- Independent retailers
- Commercial retail properties
- Request a service quote

### pricing.html

- Basic trolley maintenance
- Trolley recovery
- Trolley bay management
- Spray painting
- Monthly trolley maintenance contracts
- Custom retail service packages
- Price estimate request
- Frequently asked questions

### services.html

- Trolley maintenance and servicing
- Benefits
- Trolley bay management
- Benefits
- Trolley recovery and reclaiming
- Benefits
- Spray painting
- Benefits
- Custom service package
- Benefits

## Services listed on the website

- Trolley maintenance and servicing
- Trolley bay management
- Trolley recovery and reclaiming
- Spray painting
- Custom service package

## Available project commands

- `npm run watch`
- `npm run build`
- `npm run update-readme`
- `npm test`
<!-- END AUTO-GENERATED PROJECT REFERENCE -->

## Local automatic Git sync

Requires Node.js 20+ and Git. Run `npm ci` once after cloning. The VS Code task in `.vscode/tasks.json` starts the watcher when the project folder opens. On first use, trust the workspace and allow automatic tasks when VS Code asks; otherwise start it manually with `npm run watch`.

After 20 seconds without website or documentation edits, the watcher regenerates the project tree in this README, creates a scoped commit and pushes it to the current branch's configured upstream. It monitors root HTML pages, `css/`, `js/`, `images/`, `docs/`, README and root site configuration files. Documentation-only commits update GitHub but do not trigger a website deployment.

The watcher uses your existing Git configuration and credential helper; it does not store a GitHub token. It only commits the monitored paths, never force-pushes, and pauses if the branch is behind the remote or has local commits it did not create. Resolve the Git state manually before making more automatic changes.

## Netlify deployment and Google Sheets

Netlify is connected to this repository and automatically publishes pushes to `main`. The `netlify.toml` build command creates the `dist/` folder, which contains only website pages and public assets.

The optional GitHub Actions deployment workflow is manual-only. Do not run it until its credentials are configured and the Google Sheet has a `Deployments` tab; Netlify Git deployment is the active production path.

To enable the optional GitHub Actions workflow later, add these repository Actions secrets in GitHub:

- `NETLIFY_AUTH_TOKEN` — a Netlify personal access token.
- `NETLIFY_SITE_ID` — the API ID of the existing `ikapatrolleyservices` site.
- `GOOGLE_SERVICE_ACCOUNT_JSON` — the service account key JSON. Enable the Google Sheets API and share the spreadsheet with the service account as an editor.
- `GOOGLE_SHEETS_SPREADSHEET_ID` — the ID from the spreadsheet URL.

Create a tab named `Deployments` with these headers in row 1:

`Event key | Commit SHA | Commit message | Deployment status | Date/time (UTC) | Live URL | Deploy URL | Workflow run`

The workflow records successful and failed deployment attempts. It uses a stable commit/run key to avoid duplicate rows when a workflow is retried, and retries transient Sheets API failures. No credentials belong in this repository.

## Useful commands

- `npm run watch` — watch and sync eligible changes.
- `npm run build` — build the public website into `dist/`.
- `npm run update-readme` — refresh the generated project tree.
- `npm test` — run workflow-focused tests.

## Maintaining the site

- Contact details, navigation and services: `js/script.js`.
- Colours and layout: `css/style.css`.
- Website content: the root HTML pages.
- Images: `images/`. The live site can use branded fallback panels when optional photos are absent.

The forms do not submit data to a server. Visitors must send the prepared message in WhatsApp or their email app. No prices, testimonials, clients, awards or statistics are included because none were supplied.
