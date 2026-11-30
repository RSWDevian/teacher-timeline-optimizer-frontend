# Timetable Optimizer — frontend

React 19 + Vite + [Mantine](https://mantine.dev) UI for the Teacher Timetable Optimizer.
The FastAPI + OR-Tools backend lives in a separate repo: [teacher-timeline-optimizer](https://github.com/RSWDevian/teacher-timeline-optimizer).

## Run

```bash
# 1. backend (in a clone of the backend repo)
cd backend && ../.venv/bin/uvicorn app:app --reload        # http://127.0.0.1:8000

# 2. frontend
cd teacher-timeline-optimizer-frontend
npm install
npm run dev                                                # http://localhost:5174
```

The dev server proxies `/api` and `/health` to `http://127.0.0.1:8000`. To use another
backend, set `VITE_API_TARGET`, for example `VITE_API_TARGET=http://127.0.0.1:8765 npm run dev`.
For a production build served separately from the API, set `VITE_API_BASE` to the API origin
at build time.

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server with hot reload on port 5174 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint (React hooks rules included) |

## Deploy (Vercel or Netlify)

The app is a static single-page app: build it, serve `dist/`, and point it at the backend.

1. Import this repo in Vercel or Netlify. The framework preset is **Vite**.
   - Build command: `npm run build`
   - Output directory: `dist`
2. The backend URL comes from **`.env.production`**, currently the live backend
   `https://teacher-timeline-optimizer.vercel.app`, so no dashboard setting is needed.
   To point at a different backend, set a **`VITE_API_BASE`** environment variable in the
   hosting dashboard; it overrides the file. The URL is baked in at build time, so redeploy
   after you change it.
3. Deep links such as `/scenarios/3/schedules` are rewritten to `index.html` by
   `vercel.json` (Vercel) and `public/_redirects` (Netlify).

The backend must be reachable over HTTPS from the browser. It already allows any origin
through CORS, so no backend change is needed for a separate frontend domain.

## Features

- **Scenarios dashboard**: create, load the demo, import or export JSON, duplicate, delete, search.
- **Scenario workspace** with tabs:
  - **Overview**: counts, a readiness score, capacity meters (course hours vs rooms,
    teacher limits and labs) and live checks with links to the tab that fixes each problem.
  - **Teachers / Rooms / Class groups / Courses**: searchable, sortable tables with edit,
    duplicate and delete. Forms open in a side drawer and validate each field:
    - teachers: subjects as tags, and a clickable 5×4 **availability grid** (click a cell,
      a day or a period to block or free it)
    - rooms: classroom or laboratory, capacity checked against class-group sizes
    - courses: subject autocomplete, allowed teachers grouped by whether they teach the
      subject, class group, hours, lab requirement, optional max sessions per day, and a
      live "rooms that can host this course" hint
    - renaming an ID updates every reference to it; deleting removes the references
  - **Preferences**: weight sliders and number inputs, presets (Balanced, Compact days,
    Spread out, Fair workload) and the solver time limit.
  - **Schedules**: every optimization run is saved. Each run shows a summary (status,
    score, solve time, independent-checker result, teacher workload and room usage) and a
    timetable that can be viewed by class group, teacher, room or course. **Compare mode**
    outlines the cells that differ from another run. Export to CSV or JSON, or print.
- **Optimize**: saves unsaved edits, runs the solver (one synchronous request, so it works on serverless hosts) with a progress
  dialog, and explains why when no timetable is possible.
- Unsaved-change tracking with Save (⌘/Ctrl+S), Discard, and a warning before leaving the page.
- Light, dark and system themes; responsive down to phone width; print styles for timetables.

## Structure

```
src/
  api/          client.js (fetch wrapper, job polling) · constants.js (days, presets, demo data)
  hooks/        useScenario.js (draft/save/optimize state) · ScenarioListContext.jsx
  layout/       Shell.jsx (header, API status, theme toggle, scenario nav)
  pages/        Dashboard · ScenarioPage · NotFound
  components/   OverviewPanel · PreferencesForm · SchedulesPanel · ScheduleSummary ·
                TimetableView · AvailabilityPicker · OptimizeModal · entities/*
  utils/        validate.js (client-side checks) · availability.js · timetable.js · export.js
```
