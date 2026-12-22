# Gate 2 — UX Options (CRUD App with Auth)

Three genuinely different options. All cover: Register, Login, Forgot/Reset
password, Task list/create/edit/delete, Admin read-only list. All specify
empty/loading/error/success/permission states, responsive behavior, keyboard
and screen-reader behavior (WCAG 2.2 AA), and map screens to PILOT stories.

## Option A — Focused List (recommended for the pilot)
- **Structure:** top bar (app name, user, logout); single-column task list;
  create/edit in a right-side drawer; filters as chips; admin view is the
  same list with an owner column and a read-only banner.
- **Auth flows:** centered card, one step each; reset via emailed link.
- **Tokens:** neutral slate + one accent (blue), 8px spacing grid, 14/16/20 type.
- **Components:** AppBar, AuthCard, TaskRow, TaskDrawer, FilterChips,
  Pagination, EmptyState, ErrorBanner, ConfirmDialog, ReadOnlyBanner.
- **Cost/risk:** lowest frontend complexity; fastest to test; a11y straightforward.
- **Trade-off:** least visually distinctive; admin/audit views are plain.
- **Pilot value:** measures the team model, not UX heroics. Recommended.

## Option B — Board (Kanban by status)
- **Structure:** left nav; three status columns (Open / In progress / Done)
  with drag-and-drop plus keyboard move controls; task detail modal;
  admin sees all users' boards read-only with owner avatars.
- **Auth flows:** split-screen with product panel; step indicator on reset.
- **Tokens:** warmer palette, status colors, card shadows, 12px radius.
- **Components:** SideNav, Board, Column, TaskCard, TaskModal, DragHandle,
  OwnerAvatar, StatusPill + auth components.
- **Cost/risk:** highest frontend complexity; drag-and-drop a11y is the hard
  part; more visual-regression surface.
- **Trade-off:** most engaging; status workflow is visible at a glance.
- **Pilot value:** stresses Frontend agent + QA visual/a11y checks hardest.

## Option C — Command Center (dense ops table)
- **Structure:** left sidebar (Tasks, Admin, Audit), stat tiles (open,
  overdue, done this week), dense sortable/filterable table, row expansion
  for edit; audit log viewer for admins.
- **Auth flows:** minimal enterprise sign-in, session/role shown in header.
- **Tokens:** dark sidebar, compact density, tabular numerals, status dots.
- **Components:** Sidebar, StatTile, DataTable, RowExpand, AuditTable,
  RoleBadge + auth components.
- **Cost/risk:** medium-high; table a11y and density settings need care.
- **Trade-off:** feels like regulated-enterprise software; overkill for
  casual users; audit visibility is a plus for the regulated story.
- **Pilot value:** best demonstrates admin/audit/operability stories.

## Recommendation
Option A for the pilot: it keeps the A/B about agent-team performance.
Choose B to stress frontend/QA, C to stress admin/audit/enterprise fit.
Whichever is chosen, its tokens/components/states freeze into
docs/ux-spec.md in both repos before build starts.
