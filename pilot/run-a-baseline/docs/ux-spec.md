# UX Spec — FROZEN (Gate 2, Dec 22, 2026)

Chosen: Option A Focused List. Changes require version bump + notification.

## Structure
- Top bar: app name, signed-in email + role badge, logout.
- Task list: single column, filter chips (All/Open/In progress/Done),
  sort by due date, cursor pagination (Load more).
- Create/edit: right-side drawer (focus-trapped, Esc closes, returns focus).
- Delete: confirm dialog naming the task.
- Admin view: same list + owner column + read-only banner; edit/delete hidden
  and server-enforced 403.

## Auth screens
Centered card, one step each: Register, Login, Forgot password,
Reset password. Generic errors (no enumeration). Password rules shown inline.

## States (every screen)
Empty (illustration-free, one action), loading (skeleton rows),
error (banner + retry), success (toast), permission (read-only banner).

## Tokens
- Color: slate neutrals, accent blue #2563eb, danger #dc2626, success #16a34a
- Spacing: 8px grid; radius 8px cards, 6px inputs
- Type: system stack, 14 body / 16 emphasis / 20 headings
- Focus: 2px accent outline, visible on all interactive elements

## Components
AppBar, AuthCard, TaskRow, TaskDrawer, FilterChips, Pagination,
EmptyState, ErrorBanner, ConfirmDialog, ReadOnlyBanner, Toast, RoleBadge.

## Accessibility
WCAG 2.2 AA; full keyboard path; aria-live for toasts/errors;
labels on all inputs; drawer focus trap; contrast >= 4.5:1 body text.
