# Project Standards (Asset Management System)

These standards define how we build and evolve this Node.js + Vue asset management system. All new code must follow these rules.

## Backend Standards (Node.js + Express)

### Runtime + modules
- **Node.js + Express**: Backend must use Express for HTTP routing/middleware.
- **ES Modules only**: Set `"type": "module"` in backend `package.json`.
- **Imports/exports**: Use `import` / `export` everywhere. No `require`, no `module.exports`.
- **Async/await**: Prefer `async/await` over promise chains. Avoid mixing styles.

### Architecture (REST + MVC-like modular)
- **REST API**: Implement resources using REST conventions (`GET`, `POST`, `PUT/PATCH`, `DELETE`).
- **MVC-like modular architecture**:
  - **Routes**: HTTP path + middleware composition only.
  - **Controllers**: Translate request → service calls → response. No persistence logic.
  - **Services**: Business rules and orchestration. No Express objects (`req`, `res`) inside services.
  - **Database layer**: Lowdb access and data initialization only.
  - **Validators**: Request validation rules (schema + constraints).
  - **Middleware**: Cross-cutting concerns (auth, error handling, logging).
  - **Utils**: Generic helpers (non-domain-specific).

### Folder structure conventions
Backend must follow:

`backend/`
- `src/`
  - `controllers/`
  - `routes/`
  - `services/`
  - `middleware/`
  - `validators/`
  - `database/`
  - `utils/`
  - `app.js`
- `db.json`
- `server.js`

### lowdb (modern) standards
- Use modern lowdb APIs:

```js
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
```

- **Single exported instance**: `src/database/db.js` exports an initialized `db` instance and default export.
- **Data shape**: `db.json` must contain top-level arrays for core entities:
  - `users`, `assets`, `departments`, `maintenances`, `tickets`, `notifications`, `logs`
- **Persistence**: After any mutation, call `await db.write()`.

### Consistent JSON responses
- **Success**: Always return JSON with a predictable envelope.
  - For list endpoints: `{ "data": [...] }`
  - For single resource: `{ "data": {...} }`
  - For actions: `{ "data": {...}, "message": "..." }` when useful
- **Errors**: Always return JSON:
  - `{ "error": "Request Error", "message": "..." }` for 4xx
  - `{ "error": "Internal Server Error", "message": "..." }` for 5xx
  - Include validation details when relevant:
    - `{ "error": "Request Error", "message": "Validation failed", "details": [...] }`

### Validation rules
- Validate **params**, **query**, and **body**.
- Reject invalid input with **422 Unprocessable Entity**.
- Validation must be done in `validators/` and applied in `routes/`.
- Validation constraints must be explicit:
  - required vs optional
  - allowed enum values
  - date formats (ISO8601)
  - numeric bounds (min/max)

### Error handling standards
- Centralized error middleware in `middleware/error.middleware.js`.
- No raw stack traces in responses.
- 404s handled by a dedicated not-found middleware.

### Auth: JWT authentication + roles
- Use **JWT authentication** for protected endpoints.
- Token transport:
  - `Authorization: Bearer <token>`
- Roles:
  - Implement role-based authorization middleware.
  - Enforce permissions at the route level (or controller guard), not in the UI.
- Recommended roles (extensible):
  - `admin`, `manager`, `tech`, `user`

### Audit logs
- All security-sensitive actions must be logged:
  - login attempts, user/role changes
  - asset assignment/unassignment
  - maintenance creation/completion
  - ticket state changes
- Logs must include:
  - actor user id, action name, entity type/id, timestamp, and relevant metadata
- Store logs in `db.json` under `logs`.

### Swagger documentation
- Provide Swagger/OpenAPI docs for the REST API:
  - endpoint paths, methods, request bodies, responses
  - auth requirements (JWT bearer)
  - common error responses
- Keep docs versioned with the API and update when endpoints change.

## Frontend Standards (Vue 3 + Vite)

### Stack
- **Vue 3 + Vite**: Use Vue 3 composition API where appropriate.
- **Axios**: Use Axios for API requests (no ad-hoc `fetch` scattered across components).
- **TailwindCSS**: Use Tailwind for styling and responsive design.
- **FullCalendar**: Use FullCalendar for calendar-based scheduling views (maintenance windows, assignments, etc.).

### API consumption (avoid CORS)
- Use the Vite dev server proxy so the frontend calls `/api/...` and Vite forwards to the backend during development.
- Centralize API calls in a single module (e.g., `src/api/` or `src/services/`).

### Reusable components + separation of concerns
- Prefer small, reusable components over monolithic views.
- Extract domain-specific UI logic into composables where it improves reuse/testability.
- Keep presentation separate from data fetching:
  - views orchestrate data + layout
  - components focus on rendering + events

### Responsive design
- All core screens must be responsive:
  - mobile-friendly navigation
  - tables should degrade gracefully (cards, horizontal scroll, or responsive columns)
- Use Tailwind responsive utilities (`sm`, `md`, `lg`, `xl`) consistently.

## Naming conventions
- **Files**:
  - Backend: `asset.service.js`, `asset.controller.js`, `asset.routes.js`, `auth.middleware.js`
  - Frontend components: `PascalCase.vue` (e.g., `AssetTable.vue`, `TicketForm.vue`)
- **Routes**:
  - plural nouns: `/api/assets`, `/api/users`, `/api/tickets`
- **Variables/functions**:
  - `camelCase` for variables and functions
  - `PascalCase` for classes/components

## Dashboard + reporting modules
- Provide dashboards for:
  - asset status breakdown (available/assigned/maintenance/retired)
  - ticket volume and SLA status
  - maintenance schedules and overdue items
- Reporting must:
  - allow filtering (date ranges, department, category, status)
  - support export where feasible (CSV/JSON)

