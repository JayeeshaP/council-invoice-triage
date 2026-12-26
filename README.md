# Council Invoice Triage: <Your name>

## The problem, in my words
A council accounts team keys in and checks invoices by hand. Duplicates and arithmetic errors can slip through to payment. This tool reads each invoice, checks it with fixed rules, sorts the queue by risk and leaves the decision to a clerk.

## Questions I asked (and the answers), and questions I'd still ask
Asked: _add any you really asked, with the answers._

Still to ask: Who may override a flag? Is PO matching mandatory? Which finance system takes the export? How are credit notes processed? How long must files and audit logs be kept? May invoices be sent to an external AI service?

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

## How I checked it works
_Not yet tested. Run the scenarios in the sample notes and record the results here._

## How I used AI tools
The code and this draft were generated with Claude. _Describe what you reviewed, tested and changed._

## What I'd do next with more time
Authentication and roles, automated tests for the validation rules, background extraction queue, indexed duplicate lookup and pagination, PO matching, private file storage.

## Demo: <link to a 3–5 minute video>
