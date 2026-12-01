# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

The data and API implementations already pass their individual contract suites. Preserve them while completing the presentation tier in small, test-driven steps.

- **Presentation tier decision:** Keep routing and rendering in React components and use the shared API client with relative `/api` paths. Show accessible loading and error messages and meaningful empty states for each capability.
- **Logic tier decision:** Keep HTTP routes and status handling in Express, with validation and business logic in services. Return deliberate 4xx responses for invalid inputs and missing references; do not add authentication.
- **Data tier decision:** Use Mongoose models for users, teams, activities, and workouts. Keep seed data representative and idempotent without deleting unrelated records.
- **Activity tracking approach:** Validate the activity fields and existing user and team IDs, then store the activity with computed points and an occurrence date. Fetch and render activities in the presentation tier.
- **Team management approach:** Validate the name, mascot, and member IDs, create teams with their members, and fetch and render the team list.
- **Leaderboard approach:** Aggregate activity points by team, sort descending, and assign 1-based ranks. Render team names, totals, and ranks.
- **Workout suggestions approach:** Look up the user by email and use recent activity or their fitness goal to select a matching workout with an explanatory reason. Return 404 for an unknown user and render the suggestions.

## Test plan

Run the relevant suite after each small change, then rerun all suites and builds before completing the exercise step. The integration tests use temporary MongoDB instances.

- Data tier: `npm run test:data --prefix octofit-tracker/backend` checks model validation and idempotent, non-destructive seeding. Baseline: **5 passed**.
- API: `npm run test:api --prefix octofit-tracker/backend` checks activities, teams, leaderboard ordering, and user-specific suggestions, including invalid input. Baseline: **4 passed**.
- Frontend: `npm test --prefix octofit-tracker/frontend` checks API data, user-specific workout requests, and accessible loading, empty, and error states. Baseline: **15 failed** because the capability pages are placeholders.
- Backend build: `npm run build --prefix octofit-tracker/backend` checks TypeScript. Baseline: **passed**.
- Frontend build: `npm run build --prefix octofit-tracker/frontend` checks TypeScript and the Vite production build. Baseline: **passed**.

The initial combined backend test run passed the data suite but timed out starting the API suite's temporary MongoDB instance, so the API tests were skipped. The API suite passed when rerun separately; investigate a recurring startup failure as an environment issue rather than an API assertion failure.
