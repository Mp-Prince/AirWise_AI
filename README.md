# AirWise AI

*Smarter choices for cleaner air.*

AirWise AI is an air-quality, daily-planning, and sustainability companion built with **React + Bootstrap 5.3 (PWA)**, **Python + FastAPI**, **PostgreSQL + pgvector**, and a **grounded LLM + RAG pipeline**. It connects local OpenAQ air-quality measurements, OpenWeatherMap weather readings, user health sensitivities, deterministic/AI guidance, routine scheduling, CO2e impact estimation, and opt-in family groups.

---

## Table of Contents

1. [Project Setup (Backend &amp; Frontend)](#1-project-setup-backend--frontend)
2. [Folder Structure](#2-folder-structure)
3. [Webpage &amp; Component Handbook](#3-webpage--component-handbook)
   - [Shared Shell, Navigation &amp; PWA Controls](#shared-shell-navigation--pwa-controls)
   - [Public &amp; Onboarding (`/`, `/login`, `/register`, `/onboarding`)](#public--onboarding--)
   - [Dashboard (`/dashboard`)](#dashboard-dashboard)
   - [Daily Planner (`/planner`)](#daily-planner-planner)
   - [AI Assistant (`/assistant`)](#ai-assistant-assistant)
   - [Recommendations (`/recommendations`)](#recommendations-recommendations)
   - [Impact Tracker (`/impact`)](#impact-tracker-impact)
   - [Plant Advisor (`/plants`)](#plant-advisor-plants)
   - [Plant Care (`/plant-care`)](#plant-care-plant-care)
   - [Family Hub (`/family`)](#family-hub-family)
   - [Knowledge Base (`/knowledge`)](#knowledge-base-knowledge)
   - [Profile &amp; Settings (`/profile`)](#profile--settings-profile)
4. [Development &amp; Verification Commands](#4-development--verification-commands)

---

## 1. Project Setup (Backend & Frontend)

### Prerequisites

- **Python 3.12+** (backend uses Python's built-in `venv` at `backend/.venv`)
- **Node.js 20+** and **npm**
- **PostgreSQL 15+** with the **`pgvector`** extension enabled on the `airwise_ai` database:
  ```sql
  CREATE EXTENSION IF NOT EXISTS vector;
  ```

### Backend Setup (`backend/`)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` and configure:

- `DATABASE_URL` (e.g. `postgresql+psycopg://<user>:<password>@localhost:5432/airwise_ai`; async routes such as `/knowledge`, `/rag`, and `/plants` automatically rewrite the scheme to `postgresql+asyncpg://`—ensure `asyncpg` is available in `.venv` if not already installed)
- Auth & CORS: `SECRET_KEY`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `CORS_ORIGINS` (`http://localhost:5173`)
- Server-side provider keys & limits (optional/as enabled): `OPENAQ_API_KEY`, `OPENWEATHERMAP_API_KEY`, `GEOCODING_API_KEY`, `LLM_API_KEY`, `LLM_MODEL`, `EMBEDDING_API_KEY`, `ASSISTANT_RATE_LIMIT_PER_MINUTE`

Ensure the database exists, apply migrations, and start the API server:

```powershell
.venv\Scripts\python.exe ensure_db.py        # Creates airwise_ai if missing (or use psql)
.venv\Scripts\alembic.exe upgrade head
.venv\Scripts\python.exe -m uvicorn app.main:app --reload
# Alternative: fastapi dev app/main.py
# API root: http://127.0.0.1:8000  |  Swagger docs: http://127.0.0.1:8000/docs
```

> **Note:** Never commit `backend/.env` or `backend/.venv/`. All external API keys stay server-side only.

### Frontend Setup (`frontend/web/`)

```powershell
cd frontend\web
npm install
Copy-Item .env.example .env.local   # Optional: defaults VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
npm run dev                         # Dev server at http://127.0.0.1:5173
```

> **Note:** Only `VITE_`-prefixed non-secret values belong in `.env.local` (or `.env`). Never place provider API keys in frontend environment variables.

Production build & local preview:

```powershell
npm run build
npm run preview
```

---

## 2. Folder Structure

```text
AirWise_AI/
├── .md/                                # Architecture specs, schemas, workflows & phase plan
├── README.md                           # Project setup & component handbook (this file)
├── backend/
│   ├── alembic.ini                     # Alembic configuration
│   ├── alembic/versions/               # 8 schema migrations (core tables -> family goals -> indoor plants & quantity)
│   ├── app/
│   │   ├── main.py                     # FastAPI entry point, CORS, health checks & router mounts
│   │   ├── core/config.py              # Pydantic Settings reading backend/.env
│   │   ├── database/                   # SQLAlchemy base + sync/async engines (connection.py)
│   │   ├── integrations/
│   │   │   ├── embedding_provider.py   # Local SentenceTransformer embeddings (384-d)
│   │   │   └── llm_provider.py         # Server-side Gemini client, retries & JSON extraction
│   │   └── modules/                    # Domain-isolated modules (models, schema, repo, service, routes/module)
│   │       ├── users/ · user_profiles/ · locations/
│   │       ├── air_quality_readings/ · weather_readings/
│   │       ├── knowledge_documents/ · document_chunks/ · rag/
│   │       ├── chat_conversations/ · chat_messages/ · assistant/
│   │       ├── daily_routines/ · recommendations/ · user_actions/
│   │       ├── emission_factors/ · impact_records/
│   │       ├── indoor_plants/ · plant_reminders/
│   │       └── families/ · family_members/
│   ├── ensure_db.py · create_db.py     # Helper scripts to initialize/reset the PostgreSQL database
│   ├── test_server.py                  # Quick server smoke script
│   ├── requirements.txt                # Python dependencies
│   └── tests/                          # Pytest suites covering Phases 3–10 (6 test files)
└── frontend/
    └── web/
        ├── public/
        │   ├── favicon.svg             # App icon & SVG maskable icon
        │   ├── manifest.json           # PWA manifest + app shortcuts (/dashboard, /planner, /assistant)
        │   └── sw.js                   # Service worker (shell caching; blocks stale /api/ offline)
        ├── index.html
        ├── package.json
        ├── vite.config.js
        └── src/
            ├── main.jsx                # Bootstrap 5.3 CSS/JS, styles, app mount & SW registration
            ├── app/
            │   ├── App.jsx · router.jsx
            │   └── providers/          # AuthProvider.jsx · QueryProvider.jsx
            ├── components/
            │   ├── layout/             # AppLayout · Sidebar · TopNavbar · MobileOffcanvasMenu · Footer · navItems
            │   ├── common/             # PageHeader · DataFreshnessLabel · ErrorAlert · LoadingSpinner · EmptyState
            │   └── charts/             # AQITrendChart · ImpactTrendChart (Chart.js)
            ├── hooks/
            │   └── useOnlineStatus.js  # Reactive navigator.onLine status hook
            ├── pages/                  # Route pages and page-specific components/
            │   ├── LandingPage.jsx
            │   ├── auth/ · onboarding/ · dashboard/ · daily-planner/
            │   ├── assistant/ · recommendations/ · impact/
            │   └── plants/ · plant-care/ · family/ · knowledge/ · profile/
            ├── services/               # Axios apiClient + domain API modules (incl. plantService.js)
            ├── styles/                 # variables.css · global.css · layout.css · responsive.css
            └── utils/dateUtils.js
```

---

## 3. Webpage & Component Handbook

Every page separates UI rendering (`pages/<page>/components/*`) from backend API calls (`services/*`), uses Bootstrap 5.3 responsive breakpoints, and clearly distinguishes **live measurements**, **unavailable/offline data**, and **modeled estimates**.

### Shared Shell, Navigation & PWA Controls

| Component                                                             | Path                                          | What it shows & what it means                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppLayout`                                                         | `components/layout/AppLayout.jsx`           | Wraps all protected pages with keyboard skip link (`#main-content`), desktop sidebar, top bar, mobile drawer, footer, and a live **Offline alert banner** when internet drops so older readings are never mistaken for live data.                                                                                                                                        |
| `Sidebar`                                                           | `components/layout/Sidebar.jsx`             | Persistent left navigation menu on desktop (`>= 992px`) generated from `navItems.js`.                                                                                                                                                                                                                                                                                        |
| `MobileOffcanvasMenu`                                               | `components/layout/MobileOffcanvasMenu.jsx` | Slide-out Bootstrap offcanvas drawer for phones/tablets (`< 992px`); automatically closes after selecting a page.                                                                                                                                                                                                                                                              |
| `TopNavbar`                                                         | `components/layout/TopNavbar.jsx`           | Global header showing active page label, **PWA Install App** button (when browser prompts), saved default city badge linking to `/profile`, a **Notifications bell dropdown** (high-AQI alerts `>= 101`, pending recommendations count, due plant care reminders count with optional browser `Notification`, and offline state), and user profile/logout menu. |
| `Footer`                                                            | `components/layout/Footer.jsx`              | Minimal footer displayed below the main content area inside `AppLayout`.                                                                                                                                                                                                                                                                                                       |
| `DataFreshnessLabel`                                                | `components/common/DataFreshnessLabel.jsx`  | Timestamp pill (`Updated X min/h ago · provider`) that turns into a warning badge if data is over 60 minutes old, or explicitly labels readings **Offline · Last reading X ago (not live)**, **Offline · Live data unavailable**, or **Data unavailable** when missing.                                                                                   |
| `ErrorAlert` / `LoadingSpinner` / `EmptyState` / `PageHeader` | `components/common/*`                       | Standardized dismissible/retryable errors, inline/block spinners, actionable empty states, and consistent page headers across all views.                                                                                                                                                                                                                                         |

---

### Public & Onboarding (`/`, `/login`, `/register`, `/onboarding`)

- **`LandingPage`** (`pages/LandingPage.jsx`): Public product overview with direct **Get started** (`/register`) and **Log in** (`/login`) calls to action.
- **`LoginPage` & `RegisterPage`** (`pages/auth/`): Email/password authentication backed by JWT access/refresh tokens (`AuthProvider.jsx` + `apiClient.js`).
- **`OnboardingPage` & `LocationSearch`** (`pages/onboarding/`): 5-step post-signup wizard (`Location`, `Health & sensitivity`, `Daily routine`, `Family`, `Notifications`) alongside profile basics (name, DOB, gender, height/weight, units, language, timezone) and a **Why this matters** reference card. Saving picks your default city via Nominatim geocoding and triggers backend OpenAQ + weather sync.

---

### Dashboard (`/dashboard`)

Main file: `pages/dashboard/DashboardPage.jsx`. Gives an at-a-glance view of today's air quality, weather, personalized guidance, routines, CO2e savings, plant reminders, and historical AQI trend for the active city.

| Component                               | Path                                                                                         | What it displays & what the fields mean                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LocationSelector`                    | `pages/dashboard/components/LocationSelector.jsx`                                          | Dropdown of your saved cities. Selecting a city updates your default location (`POST /locations/{id}/set-default`) and refreshes all dashboard cards immediately. Includes a **Manage** shortcut to `/profile`.                                                                                                                                                                                                                                                                                                                                                                                              |
| `DataFreshnessLabel` (Header)         | `components/common/DataFreshnessLabel.jsx`                                                 | Shows when the displayed AQI measurement was recorded (`measured_at`) and its provider (`openaq`). Never fakes freshness when offline or unsynced.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `AQIHero`                             | `pages/dashboard/components/AQIHero.jsx`                                                   | Core air-quality summary card (left column): **Numeric AQI score** + color-coded circle (`aqi_info.color`), **text category badge** (`Good`, `Moderate`, `Unhealthy for Sensitive Groups`, etc. + standard & provider e.g. `US_AQI • openaq`), **Health Advisory box** explaining recommended precaution level, **Pollutant grid** (`PM2.5`, `PM10`, `O₃`, `NO₂`, `SO₂`, `CO` in `µg/m³` or `mg/m³`—only recorded pollutants appear), **stale-data warning** if old, and a **Refresh** button that triggers live OpenAQ sync (disabled offline). |
| `WeatherCard`                         | `pages/dashboard/components/WeatherCard.jsx`                                               | Current local conditions (right column): **weather icon + condition description**, **temperature (°C)**, **Humidity (%)**, **Wind (m/s)**, **Pressure (hPa)**, **UV Index + UV Advisory alert**, staleness check, and a **Refresh** sync button.                                                                                                                                                                                                                                                                                                                            |
| `TodayRecommendations`                | `pages/dashboard/components/TodayRecommendations.jsx`                                      | Shows up to 3 active (`pending`) personalized suggestions adapted to your active city and current AQI (`health`, `lifestyle`, `eco`). Includes one-click **Add to planner** (schedules an 08:00–08:30 routine today) and **Mark done** actions, plus **View all** to `/recommendations`.                                                                                                                                                                                                                                                                                                  |
| `TodayRoutinePreview`                 | `pages/dashboard/components/TodayRoutinePreview.jsx`                                       | Shows up to 4 activities scheduled for today (`time window`, title, completion checkmark toggle, and **`safety_band` badge**: `safe`, `caution`, `avoid`, or `unknown` calculated against current AQI and health profile). Links to `/planner`.                                                                                                                                                                                                                                                                                                                                                    |
| **Weekly Impact Card**            | Inline card in `DashboardPage.jsx`                                                         | Displays estimated `kg CO2e` avoided and total logged sustainable actions over the last 7 days, explicitly badged **Estimated**, with a shortcut to `/impact`.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `PlantReminderPreview`                | `pages/dashboard/components/PlantReminderPreview.jsx`                                      | Compact card showing up to 3 due/upcoming indoor plant care reminders (`water`, `wipe_leaves`, etc.) with a `due` count badge, room label, one-click completion checkmark, and a link to `/plants`.                                                                                                                                                                                                                                                                                                                                                                                                            |
| `AQITrendSection` & `AQITrendChart` | `pages/dashboard/components/AQITrendSection.jsx` & `components/charts/AQITrendChart.jsx` | Full-width Chart.js line chart plotting stored historical AQI readings chronologically for the selected city, with a selector for **Latest 12 / 24 / 48 readings**. Only plots recorded measurements and explicitly notes offline/empty states.                                                                                                                                                                                                                                                                                                                                                                  |

---

### Daily Planner (`/planner`)

Main file: `pages/daily-planner/DailyPlannerPage.jsx`. Schedule daily commute, exercise, outdoor work, indoor-air, energy, or waste tasks scored automatically against live AQI and your health profile.

| Component                                | What it means & does                                                                                                                                                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PlannerToolbar`                       | Switches between **Week calendar** (tablet/desktop) and **Agenda** (always used on mobile), steps backward/forward by day or week, jumps to **Today**, and opens **Add Event**.                                  |
| `PlannerFilters`                       | Filters scheduled items by category (`commute`, `exercise`, `outdoor_work`, `indoor_air`, `energy`, `waste`, `other`) and status (`planned`, `completed`, `skipped`).                                                |
| `PlannerCalendar`                      | 7-day responsive grid with color-coded borders matching each event's `safety_band`; clicking a day drills into that date's agenda.                                                                                                     |
| `PlannerAgenda` & `RoutineEventCard` | Mobile-friendly chronological cards displaying time range, category badge, **`Safe` / `Caution` / `Avoid Outdoors` / `AQI Unknown` safety band**, reasoning text, completion toggle, **Edit**, and **Delete**. |
| `EventFormModal`                       | Modal form with client-side time-window validation (`end_time > start_time`), category, date, description, and reminder minutes (`0–120`).                                                                                          |

---

### AI Assistant (`/assistant`)

Main file: `pages/assistant/AssistantPage.jsx`. Conversational air-quality and sustainability assistant backed by user health/location context + pgvector RAG citations.

| Component                               | What it means & does                                                                                                                                                                                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ConversationSidebar`                 | Lists previous chat threads with **New Chat** and delete buttons; collapses behind a toggle button on mobile (`< 992px`) so the chat window stays accessible immediately.                                                                                                                      |
| `ChatWindow` & `ChatMessage`        | Scrollable transcript showing prompt/answer bubbles, exact **`Context` stamp** (city + AQI value + observation timestamp, or explicit "No live AQI available"), structured **Recommended Actions** cards (with **Add to planner**), copy button, and helpful/not-helpful feedback. |
| `SourceCitationList`                  | Lists retrieved reference documents (`title`, `source_type`, `page_number`, `similarity_score` percentage, external URL) beneath grounded AI replies.                                                                                                                                          |
| `SuggestedPrompts` & `ChatComposer` | One-click starter questions, a privacy toggle (**Include my location, AQI & health profile context**), rate-limit counter badge (`req/min`), and offline send guard.                                                                                                                           |

---

### Recommendations (`/recommendations`)

Main file: `pages/recommendations/RecommendationsPage.jsx`. Personalized rule-based and context-aware action feed tied to live city, AQI bucket, heat (`>= 34°C`), and health sensitivities.

| Component                      | What it means & does                                                                                                                                                                                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RecommendationFilters`      | Category filter (`health`, `lifestyle`, `eco`), status filter (`pending`, `accepted`, `dismissed`), and **Refresh Suggestions** (`POST /recommendations/generate`, which expires outdated `pending` cards when location/AQI changes). |
| `RecommendationCard`         | Card showing category & status badges, **Why** reasoning tied to current AQI/city, RAG supporting source count, **Mark Done**, **Add to Planner**, **Dismiss**, and **Details**.                                              |
| `RecommendationDetailsModal` | Full modal view displaying full description, reasoning, creation/expiry metadata, and source document IDs.                                                                                                                                                  |

---

### Impact Tracker (`/impact`)

Main file: `pages/impact/ImpactTrackerPage.jsx`. Quantifies **estimated** `CO2e` avoided from commute swaps and electricity conservation using stored database emission factors (`emission_factors`).

| Component                   | What it means & does                                                                                                                                                                                                                                       |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ImpactCalculatorForm`    | Interactive calculator for transport (`km` baseline vs. alternative mode + passenger count) or electricity reduction (`kWh`). Supports non-saving **Calculate Preview** and **Log Activity**; every output is labeled **Estimated**. |
| `ImpactDateFilter`        | Period switcher (`Today`, `7 Days`, `30 Days`, `Custom Range` from/to dates).                                                                                                                                                                      |
| `ImpactMetricCard` (x3)   | Summary cards: **CO2e avoided (`kg CO2e` [Estimated])**, **Activities logged** (showing baseline vs. alternative `kg CO2e`), and **Active streak (`day(s)`)**.                                                                     |
| `ImpactTrendChart`        | Chart.js bar chart plotting daily estimated `kg CO2e` avoided across the selected date range.                                                                                                                                                            |
| `ImpactBreakdown`         | Category/mode breakdown list alongside individual logged rows with **View Details** and delete controls.                                                                                                                                             |
| `CalculationDetailsModal` | Audit/provenance inspector displaying the exact **factor snapshot**, emission factor unit, formula string, baseline vs. alternative values, method version, and assumptions stored when the activity was logged.                                     |

---

### Plant Advisor (`/plants`)

Main file: `pages/plants/PlantAdvisorPage.jsx`. Recommends indoor plants matched to room light levels, household pet/child safety (auto-filtering toxic species when a Family group includes `child` dependents or pregnancy/child sensitivities), and recurring care reminders synced to Dashboard, `TopNavbar` bell dropdown, Daily Planner, and optional browser notifications.

| Component                 | What it means & does                                                                                                                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PlantSafetyNote`       | Shows active location AQI/humidity context and states clearly that houseplants complement greenery and indoor comfort rather than replacing closed windows or HEPA filtration for PM2.5.                       |
| `PlantFilters`          | Filters by sunlight (`low`, `medium`, `bright_indirect`), care difficulty, and **Pet & Child Safe only** toggle, plus **Add Custom Plant / Reminder**.                                       |
| `PlantSuggestionCard`   | Displays common & botanical name, **Pet & Child Safe / Keep Out of Reach** badge, light/watering tags, matching reason, benefits, limitations note, and **Save Plant & Set Reminder**.             |
| `MyPlantReminders`      | Lists saved catalog or custom plants with room labels, due/overdue badges, interval frequency (`days`), **Mark Done** (advances `next_due_at`), **Add to Planner**, edit, and delete controls. |
| `AddPlantReminderModal` | Modal form to save a catalog plant or enter any custom plant name with room, task (`water`, `wipe_leaves`, `fertilize`, `ventilation_check`), quantity, interval days, time, and notes.                |

---

### Plant Care (`/plant-care`)

Main file: `pages/plant-care/PlantCarePage.jsx`. Tracks how many potted houseplants you have in the home, estimates their chamber-equivalent trace VOC support, and logs when each plant was last watered.

| Component                  | What it means & does                                                                                                                                                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PlantCareMetricCards`   | Summary cards: **Plants in House** (total pots & room count), **Pollution Support** (estimated `mg VOC/day` & monthly lab-chamber reference + `100 sq ft/plant` heuristic), and **Watering Recency** (`logged` vs `due`). |
| `PlantCareScienceCard`   | Room-by-room pot count badges, exact formula methodology, and bold PM2.5/HEPA honesty note explaining plants do not replace particulate filtration.                                                                                                 |
| `PlantCareInventoryList` | Per-plant rows with `-` / `+` pot quantity controls, **Last watered** timestamp & days elapsed (`Today`, `Yesterday`, `X days ago`, or `Not watered yet`), next due date, **Water Now** button, edit, and delete.           |

---

### Family Hub (`/family`)

Main file: `pages/family/FamilyPage.jsx`. Role-authorized family groups with one-time hashed invites, dependent profiles, shared goals, and **strictly opt-in** impact sharing (private chat histories are never shared).

| Component             | What it means & does                                                                                                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `FamilyOverview`    | Displays active family selector, your role (`owner`, `admin`, `member`), **Invite / Add Dependent** button, **Leave family**, and two personal opt-in switches (**Share CO2e impact totals** and **Share completed actions**). |
| `FamilyProgress`    | Aggregates **Shared CO2e Avoided (`kg CO2e`, Opt-in & Estimated)**, shared action count, and how many members opted in. Unauthorized/non-opted-in member details are never exposed.                                                                  |
| `FamilyGoalCard`    | Renders shared CO2e reduction targets, deadline, target `kg`, status, and visual completion progress bar.                                                                                                                                                  |
| `FamilyMemberList`  | Lists adult members (with Owner role promotion/demotion & permissible removal rules) and dependent profiles (`child`, `elderly`, etc.) with sensitivity tags.                                                                                            |
| `InviteMemberModal` | Dual-tab modal to generate expiring one-time invite codes (`AW-...`) with copy-to-clipboard or create a managed dependent profile.                                                                                                                         |

---

### Knowledge Base (`/knowledge`)

Main file: `pages/knowledge/KnowledgeBasePage.jsx`. Manages the trusted environmental document corpus used by the RAG assistant and recommendation engine.

| Component               | What it means & does                                                                                                                                                                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KnowledgeStats`      | Metric cards showing total documents, active documents, and embedded chunks in `pgvector`.                                                                                                              |
| `DocumentList`        | Browse table showing document title, source type (`manual`, `pdf`, `web`), active/inactive status toggle, chunk count, and delete action.                                                           |
| `DocumentIngestForm`  | Supports manual text, **PDF upload** (preserves page numbers), or **Web URL** scraping plus optional JSON metadata; auto-chunks and embeds using local `all-MiniLM-L6-v2` (384 dimensions). |
| `KnowledgeQueryPanel` | Direct semantic retrieval tester returning ranked text snippets, document titles, page numbers, and cosine similarity scores.                                                                             |

---

### Profile & Settings (`/profile`)

Main file: `pages/profile/ProfilePage.jsx`. Tabbed settings hub with horizontal scrolling tabs on narrow mobile screens.

| Tab Component                          | What it manages                                                                                                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AccountTab`                         | Displays account email and edits `full_name`.                                                                                                                                                                     |
| `LocationTab` (+ `LocationSearch`) | Lists saved locations with coordinates, lets you switch the **Default** city, delete non-default locations, or search and save new cities.                                                                    |
| `HealthTab`                          | Date of birth, gender, height/weight, medical conditions (e.g., Asthma), and sensitivities used across AQI advisories, planner safety bands, and recommendations.                                                   |
| `PreferencesTab`                     | Preferred units (`metric` vs. `imperial`), language, and timezone (`UTC`, `Asia/Kolkata`, etc.).                                                                                                            |
| `NotificationSettings`               | Device-local alert preferences: requests browser Notification API permission, sets navbar AQI alert threshold (`51+`, `101+`, `151+`), toggles planner/heat advisories, and links to Family sharing controls. |

---

## 4. Development & Verification Commands

Run backend unit & authorization tests:

```powershell
cd backend
.venv\Scripts\python.exe -m pytest -v tests
```

Build and verify the responsive web app + PWA assets:

```powershell
cd frontend\web
npm run build
```

Built incrementally per `.md/05_Development_Phases.md`.
