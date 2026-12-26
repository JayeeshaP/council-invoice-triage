# Council Invoice Triage: <Your name>

## The problem, in my words
A council accounts team keys in and checks invoices by hand. Duplicates and arithmetic errors can slip through to payment. This tool reads each invoice, checks it with fixed rules, sorts the queue by risk and leaves the decision to a clerk.

## Assumptions I made
- One invoice per file; a trusted, single-team internal network. There is no authentication.
- A missing PO is a warning. Credit notes need review.
- The later upload is the one flagged as a duplicate. Editing or deleting an earlier invoice does not re-score later ones until they are saved with a change or approved.
- A corrected field counts as 100% confidence.

## What I built and how to run it
MERN app: upload, AI extraction, duplicate and maths checks, clerk review with audit log, CSV/JSON export.
Needs Node 20+ and MongoDB running.

```bash
# terminal 1
cd server
npm install
cp .env.example .env
npm run dev

# terminal 2
cd client
npm install
cp .env.example .env
npm run dev
```
Open http://localhost:5173. The Vite proxy forwards API calls, so no CORS setup is needed in development.
Test cases: `server/seed/sample-notes.md`.

