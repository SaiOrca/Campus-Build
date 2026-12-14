# ExportPilot — Buyer Discovery Dashboard

A beginner-friendly full-stack MVP based on the internship brief about finding potential export buyers in different countries and organizing outreach.

## Demo scenario

- Product: Singing bowls
- Target market: Houston, Texas, United States
- Data: Fictional sample records only. They are not real companies or verified buyer contacts.

## Features in this MVP

- Responsive dashboard with lead statistics.
- Search and filter buyer leads.
- Add and delete a lead.
- Basic email-format validation.
- Duplicate prevention using email address or website domain.
- Rule-based lead categorization to support manual review.
- Track outreach status.
- Prepare an email in the user's default mail application with a prefilled message.
- Export the currently filtered leads as CSV.
- Express REST API with JSON-file persistence.

## Tech stack

- Frontend: HTML, CSS and vanilla JavaScript
- Backend: Node.js and Express
- Storage: JSON file for this MVP

## Run locally

1. Install Node.js (LTS recommended).
2. Open a terminal in this folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the app:

   ```bash
   npm start
   ```

5. Open http://localhost:3000

For development with automatic server restart, use `npm run dev`.

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/health | Health check |
| GET | /api/leads | List and search leads |
| GET | /api/stats | Dashboard metrics |
| POST | /api/leads | Add a lead with validation and duplicate checks |
| PATCH | /api/leads/:id/outreach | Update outreach status |
| DELETE | /api/leads/:id | Delete a lead |

## Important limitations

This is an MVP, not a live buyer-scraping or bulk-email platform.

- The included companies and contacts are fictional demo records.
- Email format validation checks syntax only. It does not prove that an inbox exists or that a message will be delivered.
- Lead classification is rule-based and should be confirmed by a person. It is not an AI model.
- The email action opens a prefilled draft in the user's mail application. It does not send email automatically.
- No Google Maps, LinkedIn, ImportYeti, Apollo, Lusha, Gemini, Gmail or external data API is connected.
- Real integrations require approved API access, credentials, privacy review and compliance with each provider's terms.
- Do not scrape restricted platforms, send unsolicited bulk email, or treat publicly visible information as permission to contact someone.

## Suggested next milestones

1. Add a database such as PostgreSQL or MongoDB.
2. Add authentication and user-specific workspaces.
3. Connect one approved company-data provider.
4. Add a genuine email verification provider and clearly distinguish syntax checks from deliverability checks.
5. Add AI-assisted buyer classification with a human review step.
6. Integrate Gmail OAuth for user-approved individual outreach and attachment handling.
7. Add tests, deployment and audit logs.

## Project flow

Discover → Collect → Validate → Deduplicate → Classify → Human review → Prepare outreach → Track results.

## Portfolio note

When presenting this project, explain what is implemented today and what is planned. Do not claim that the demo data is real or that external APIs and email automation are already connected.
