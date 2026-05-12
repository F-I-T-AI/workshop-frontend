# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Web frontend for an AI-powered workshop data analysis platform. Built on the NanoClaw AI Agent framework (`../nanoclaw/`), targeting the eHMI (external Human-Machine Interface) autonomous vehicle co-design workshop use case. The platform automates a 15-step workflow from multimodal data upload through preprocessing, AI analysis, expert review, and final export.

## Commands

```bash
npm run dev        # Start Vite dev server on localhost:5173
npm run build      # TypeScript check + production build (output: dist/)
npm run lint       # ESLint
npm run preview    # Preview production build locally
```

## Architecture

### Integration with NanoClaw

This is a **sibling project** to `nanoclaw/`. It does not import NanoClaw code directly. Instead:

- **Production**: A NanoClaw channel adapter (`src/channels/workshop-web.ts` in nanoclaw) serves this SPA's production build as static files on port 3200, and exposes REST/SSE endpoints that the frontend calls. Agent interactions flow through NanoClaw's session DB mechanism (`messages_in` → agent container → `messages_out` → delivery).
- **Development**: Vite dev server on 5173 proxies `/api` to `localhost:3200`. Mock API handlers in `src/lib/mock-handlers.ts` intercept all `/api` calls via a `window.fetch` override, allowing full-featured development without a running NanoClaw host. Mock data in `src/lib/mock-data.ts`.

### Frontend Stack

| Concern | Choice |
|---------|--------|
| Framework | React 19 + TypeScript 6 |
| Build | Vite 8 |
| Styling | Tailwind CSS 4 with custom theme tokens |
| Routing | React Router v7 |
| Server state | TanStack Query v5 |
| Client state | Zustand v5 |
| Charts | Recharts + @nivo/heatmap + D3 |
| File upload | Uppy |
| Export | docx, jspdf + html2canvas, pptxgenjs, PapaParse |

### Route Structure

```
/                          ProjectListPage
/project/:id               ProjectLayout (stepper header) → child routes:
  /project/:id             ProjectDashboard
  /project/:id/upload      UploadManagerPage
  /project/:id/define-goal GoalDefinitionPage
  /project/:id/analyze     AnalysisDashboardPage
  /project/:id/insights    DesignInsightsPage
  /project/:id/review      ExpertReviewPage
  /project/:id/visualizations VisualizationWorkspace
  /project/:id/refine      PrototypeRefinementPage
  /project/:id/export      ExportHubPage
/meeting/:id               MeetingLiveView
```

### Key Directories

```
src/
  components/ui/       Generic primitives (Button, Card, Modal, Badge, Tabs, etc.)
  components/workflow/  15-step stepper, step guard, SSE panel
  components/layout/    AppShell (header + nav)
  components/charts/    (reserved for chart wrappers)
  features/             Feature modules, one directory per route group
  lib/                  api.ts (HTTP client), store.ts (Zustand), query-client.ts,
                        mock-data.ts, mock-handlers.ts (dev-only fetch interceptor)
  hooks/                useSSE, useWorkflowStep
  types/project.ts      All domain types: WorkflowStep, ProjectMetadata,
                        AnalysisResults, ReviewFeedback, etc.
```

### State Management Pattern

- **Server data**: TanStack Query (`useQuery` / `useMutation`) with the `api` client from `lib/api.ts`. Query keys: `['projects']`, `['project', id]`.
- **Client state**: Zustand store (`lib/store.ts`) for active project, SSE messages, connection status.
- **Real-time**: `useSSE` hook opens `EventSource` to `/api/projects/:id/progress`. Messages dispatched to Zustand store.

### Design Tokens

Custom theme in `src/index.css` via Tailwind `@theme`:
- Primary palette: `primary-50` through `primary-900` (deep indigo)
- Surface palette: `surface-50` through `surface-900` (warm slate)
- Fonts: DM Serif Display (headings), DM Sans (body), JetBrains Mono (code/data)

### 15-Step Workflow State Machine

Each project stores a `metadata.json` (type: `ProjectMetadata`) with `workflowStep: number` and `steps: Record<number, { status, startedAt?, completedAt? }>`. Step statuses: `pending` → `in_progress` → `awaiting_input` (human-gated steps: 2, 5, 11, 14) → `completed`. The `WorkflowStepper` renders all 15 steps with color-coded badges.

## Current Implementation Status

**Phase 1 (complete)**: Scaffold, UI primitives, project CRUD pages (ProjectListPage, CreateProjectModal, ProjectDashboard, ProjectLayout), mock API layer for dev, WorkflowStepper, SSE panel.

All other page components are stubs. They import correctly and render placeholder text. See the plan file at `C:\Users\User\.claude\plans\nanoclaw-ai-agent-curried-eich.md` for the full 9-phase roadmap.
