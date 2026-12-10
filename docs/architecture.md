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

Record your plan here before editing code.

- Presentation tier decision: Keep route components focused on rendering and load data through the shared API client, with accessible loading, empty, success, and error states.
- Logic tier decision: Keep Express routes thin and implement validation and capability behavior in explicit service functions.
- Data tier decision: Enforce required fields and useful defaults in Mongoose schemas; keep the idempotent seed upsert-based and non-destructive.
- Activity tracking approach: Validate request fields, ObjectId syntax, and existing user/team references; persist positive minutes, points computed from minutes, and the occurrence time.
- Team management approach: Require a name and mascot, default members to an empty array, and preserve supplied team details and member references.
- Leaderboard approach: Sum activity points by team, order totals descending, and assign 1-based ranks.
- Workout suggestions approach: Find the requested user, prioritize workouts matching their goal and recent activity focus, explain the recommendation, and return 404 for an unknown email.

## Test plan

Run each tier's contract tests before its build. A failure in a contract test indicates a behavior or boundary violation for that tier; build failures indicate TypeScript or bundling errors.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — verifies model constraints and non-destructive, idempotent seeding. Latest run: **5/5 passed**.
- API command: `npm run test:api --prefix octofit-tracker/backend` — verifies request validation, persistence, ranking, and recommendations. Latest run: **4/4 passed**.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — verifies API usage/rendering and accessible loading, empty, and error states. Latest run: **15/15 passed**.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — verifies backend TypeScript. Latest run: **passed**.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — verifies frontend TypeScript and production bundling. Latest run: **passed**.
- Grading checks: `node .github/scripts/grade-step.mjs step1-architecture` through `step4-frontend` — all four latest checks **passed**.

The maintainer-only exercise suite, `node --test tests/exercise-validation.test.mjs`, is not an application contract suite: its starter-state assertions expect an incomplete scaffold, and the current repository also has a README badge mismatch. The latest run was **35/42 passed**; treat those failures separately from the tier tests above.
