# Project Task Management (PTM) — Business Logic Document

> **Auto-generated from codebase analysis**

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [User Stories](#2-user-stories)
3. [Authentication & Authorization](#3-authentication--authorization)
4. [Role-Based Access Control (RBAC)](#4-role-based-access-control-rbac)
5. [User Management](#5-user-management)
6. [Team Member Management](#6-team-member-management)
7. [Project Management](#7-project-management)
8. [Task Management](#8-task-management)
9. [Milestone Management](#9-milestone-management)
10. [Activity Logging](#10-activity-logging)
11. [Project Notes](#11-project-notes)
12. [Performance Evaluations](#12-performance-evaluations)
13. [Resource Utilization & Analytics](#13-resource-utilization--analytics)
14. [Dashboard & Reporting](#14-dashboard--reporting)
15. [Global Search](#15-global-search)
16. [Notifications](#16-notifications)
17. [Settings & Configuration](#17-settings--configuration)
18. [Data Import / Export / Reset](#18-data-import--export--reset)
19. [Database Schema](#19-database-schema)
20. [API Endpoints Reference](#20-api-endpoints-reference)
21. [Seed / Demo Data](#21-seed--demo-data)

---

## 1. System Overview

PTM is a full-stack Project & Task Management application with:

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Tailwind CSS 4, Vite 7, Recharts |
| Backend | Express 5 (Node.js), SQLite3 (better-sqlite3) |
| Auth | JWT (24 h expiry), bcryptjs password hashing |
| State | React Context + localStorage persistence with API sync |

**Architecture highlights:**
- Client-side state kept in `AppContext` (projects, tasks, team, evaluations, milestones, activities, notes).
- Optimistic updates: local state is mutated immediately; API calls fire asynchronously.
- Offline-capable: falls back to `localStorage` / seed data when no API token is present.
- Code-split: every page is lazy-loaded with `React.lazy()`.

---

## 2. User Stories

All user stories below map to implemented features in the codebase. Stories are grouped by functional area and follow the format: *As a [role], I want [action], so that [benefit].*

### 2.1 Authentication

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-AUTH-01 | As a **user**, I want to log in with my username and password, so that I can access the system securely. | Login form validates both fields are filled. Successful login returns JWT token (24 h expiry) and redirects to default view. Failed login shows error message. |
| US-AUTH-02 | As a **user**, I want to see demo account quick-access buttons on the login page, so that I can try the system without creating an account. | Four demo buttons (admin, manager, member, viewer) auto-fill credentials. Clicking a button highlights the selected role. |
| US-AUTH-03 | As a **user**, I want to toggle password visibility on the login form, so that I can verify my input. | Eye icon toggles between masked and plain-text password. |
| US-AUTH-04 | As an **inactive user**, I want to be blocked from logging in, so that deactivated accounts cannot access the system. | Login returns 403 with "Account deactivated" message when `is_active = 0`. |
| US-AUTH-05 | As a **logged-in user**, I want my session to persist via a stored token, so that I don't need to re-login every page load. | Token is stored in `localStorage`. All API requests include the `Authorization: Bearer` header automatically. |
| US-AUTH-06 | As a **user**, I want to log out, so that I can end my session securely. | Clicking logout clears the token and user from localStorage and redirects to login page. |

### 2.2 Password Management

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-PWD-01 | As a **logged-in user**, I want to change my password, so that I can maintain account security. | Must provide correct old password. New password must be ≥ 6 characters. New password and confirmation must match. Password stored as bcryptjs hash (10 rounds). |
| US-PWD-02 | As a **user**, I want to see show/hide toggles on password fields, so that I can verify what I typed. | Three password fields (current, new, confirm) each have an independent visibility toggle. |

### 2.3 Role-Based Access Control

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-RBAC-01 | As an **admin**, I want full access to all features, so that I can manage the entire system. | Admin has all 12 permissions. All pages, buttons, and actions are accessible. |
| US-RBAC-02 | As a **manager**, I want to manage projects, tasks, and team, so that I can lead my team effectively. | Manager can create/edit projects, create/edit/delete tasks, manage team, view utilization, and export data. Cannot delete projects, manage users, or manage settings. |
| US-RBAC-03 | As a **member**, I want to create and edit tasks, so that I can contribute to projects I'm assigned to. | Member can create tasks, edit tasks, and view utilization. Cannot manage projects, team, or users. |
| US-RBAC-04 | As a **viewer**, I want read-only access to view utilization reports, so that I can monitor project status. | Viewer can only view utilization. All create/edit/delete buttons are hidden. Navigation shows only Dashboard, Utilization, and Settings. |
| US-RBAC-05 | As a **user without permission**, I want to be redirected when accessing a restricted page, so that I see a meaningful response instead of an error. | `<ProtectedRoute>` redirects unauthorized users to the dashboard (`/`). Sidebar hides nav items the user cannot access. |

### 2.4 User Management

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-USER-01 | As an **admin**, I want to create new user accounts, so that new team members can access the system. | Form requires username (unique, case-insensitive), password, name, email. Role defaults to "member". Avatar auto-generated if blank. |
| US-USER-02 | As an **admin**, I want to edit any user's profile and role, so that I can keep user information current. | Admin can update name, email, avatar, password, and role for any user. |
| US-USER-03 | As a **non-admin user**, I want to edit my own profile, so that I can update my personal information. | Can update own name, email, avatar, and password. Cannot change own role. Cannot edit other users. |
| US-USER-04 | As an **admin**, I want to delete a user account, so that I can remove access for former team members. | Deletion is confirmed with a dialog. Admin cannot delete their own account. |
| US-USER-05 | As an **admin**, I want to activate/deactivate user accounts, so that I can temporarily suspend access without deleting the account. | Toggle switches `is_active` between 0 and 1. Admin cannot deactivate their own account. Inactive users are blocked from login. |
| US-USER-06 | As an **admin**, I want to see all user accounts with their roles and status, so that I can manage the user base. | User Management tab shows list of all users with username, name, email, role badge, and active/inactive status. |

### 2.5 Team Member Management

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-TEAM-01 | As a **manager**, I want to add team members, so that I can build and maintain my team roster. | Form requires name and email. Role (job title), department, and max hours/week (1–80, default 40) are optional. Avatar auto-generated from name initials. |
| US-TEAM-02 | As a **manager**, I want to edit a team member's details, so that I can keep their profile accurate. | All fields are editable via partial update. |
| US-TEAM-03 | As a **manager**, I want to delete a team member, so that I can remove departed employees from the system. | Confirmation dialog shown. Deletion cascading: removes from all project assignments, unassigns all their tasks (sets assignee to null), then deletes the member record. |
| US-TEAM-04 | As a **manager**, I want to search and filter team members by name, role, email, or department, so that I can quickly find specific people. | Search bar filters by name, role, or email (case-insensitive). Department dropdown filters by department. Departments are derived dynamically from team data. |
| US-TEAM-05 | As a **manager**, I want to see a team member's detail panel with utilization and active tasks, so that I can assess their workload. | Selecting a member shows: utilization percentage and breakdown, project allocation hours, and list of active tasks. Overloaded badge shown when utilization > 90%. |
| US-TEAM-06 | As a **user**, I want to view team capacity metrics, so that I can understand overall team bandwidth. | Summary cards show total members, departments, average capacity, and overloaded count. |

### 2.6 Project Management

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-PROJ-01 | As a **manager**, I want to create a new project, so that I can organize work for my team. | Form requires project name. Optional fields: description, status (default: planning), start/end dates, budget, team members (multi-select), project color (8 options). |
| US-PROJ-02 | As a **manager**, I want to edit a project's details and team assignment, so that I can adjust scope and resources. | All project fields editable. Team member list is replaced atomically when modified. |
| US-PROJ-03 | As an **admin**, I want to delete a project, so that I can clean up cancelled initiatives. | Confirmation warns "This will also delete all tasks in this project." Cascading: deletes tasks, activity logs, notes, and member links. |
| US-PROJ-04 | As a **user**, I want to view projects in a grid or list layout, so that I can choose my preferred visualization. | Grid view shows project cards (3 columns). List view shows a table with columns for name, status, progress, team, budget, dates. Toggle persists across navigation. |
| US-PROJ-05 | As a **user**, I want to search projects by name or description, so that I can quickly find a specific project. | Case-insensitive search filters projects in real time. |
| US-PROJ-06 | As a **user**, I want to filter projects by status, so that I can focus on active, planning, on-hold, or completed work. | Status pills: All, Active, Planning, On-hold, Completed. |
| US-PROJ-07 | As a **user**, I want to sort projects by name, progress, budget, or date, so that I can organize the project list meaningfully. | Sort dropdown: Name (A-Z), Progress (desc), Budget (desc), Date (newest). |
| US-PROJ-08 | As a **user**, I want to view a detailed project page with tabs, so that I can see all aspects of a project in one place. | Tabs: Overview, Milestones, Tasks, Team, Activity. Shows status, dates, days remaining, budget, progress bar, team members, and task breakdown. |
| US-PROJ-09 | As a **manager**, I want to change a project's status, so that I can reflect its current lifecycle stage. | Status select dropdown (planning / active / on-hold / completed). Disabled for users without `edit_project` permission (shows status badge instead). Status changes are logged in the activity feed. |
| US-PROJ-10 | As a **manager**, I want to manually adjust project progress with a slider, so that I can override the default calculation. | Slider available when no milestones exist. Range 0–100%. Hidden when milestones drive progress automatically. Only visible to users with `edit_project` permission. |

### 2.7 Task Management

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-TASK-01 | As a **member**, I want to create a task, so that I can track a unit of work within a project. | Form requires title and project. Optional: description, assignee, status (default: todo), priority (default: medium), estimated/logged hours, due date, tags (comma-separated). |
| US-TASK-02 | As a **member**, I want to edit a task's details, so that I can update progress and information. | All fields editable via partial update. Tags split by comma, trimmed, and filtered for empty values. |
| US-TASK-03 | As a **manager**, I want to delete a task, so that I can remove invalid or duplicate items. | Confirmation dialog shown before deletion. |
| US-TASK-04 | As a **user**, I want to view tasks in a list or kanban board, so that I can choose the visualization that fits my workflow. | List view: table with title, project, assignee, status, priority, hours, due date, tags. Board view: 4 columns (To Do, In Progress, In Review, Done) with task cards. |
| US-TASK-05 | As a **user**, I want to filter tasks by status, priority, and project, so that I can focus on what matters. | Status pill filters with counts. Priority dropdown (all/low/medium/high/critical). Project dropdown (all/specific). |
| US-TASK-06 | As a **user**, I want to search tasks by title or description, so that I can find specific tasks quickly. | Case-insensitive real-time filtering. |
| US-TASK-07 | As a **user**, I want to see overdue tasks highlighted, so that I can prioritize late work items. | Red warning icon on overdue tasks in list view. "⚠ Overdue" label on board cards. Overdue = `status ≠ done AND dueDate < today`. |
| US-TASK-08 | As a **user**, I want to see a visual hours progress bar on each task, so that I can monitor time spent vs. estimated. | Bar shows `loggedHours / estimatedHours`. Turns red when logged exceeds estimated. |
| US-TASK-09 | As a **member**, I want to change a task's status via a dropdown, so that I can move it through the workflow. | Status dropdown on each task: todo → in-progress → in-review → done. Disabled if user lacks `edit_task` permission. |

### 2.8 Milestone Management

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-MILE-01 | As a **manager**, I want to add milestones to a project, so that I can define key deliverables and track progress against them. | Form requires title. Optional: description, due date. Milestones are ordered and displayed in the Milestones tab. |
| US-MILE-02 | As a **manager**, I want to edit a milestone, so that I can adjust dates or details. | All milestone fields are editable. |
| US-MILE-03 | As a **manager**, I want to delete a milestone, so that I can remove cancelled deliverables. | Deletion updates the project progress recalculation. |
| US-MILE-04 | As a **manager**, I want to toggle a milestone as completed, so that project progress updates automatically. | Toggling sets `completed = true` and records `completedAt`. Project progress recalculated: `(completed / total) × 100`. |
| US-MILE-05 | As a **user**, I want the manual progress slider to be hidden when milestones exist, so that progress is always driven by milestone completion. | Slider hidden when `milestones.length > 0`. Progress shown as read-only percentage derived from milestones. |

### 2.9 Activity Logging

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-ACT-01 | As a **user**, I want project activities to be automatically logged, so that I can see a timeline of everything that happened. | Activities recorded for: task created/updated/completed/deleted, member added/removed, status changed, note added, progress updated. Each entry has type, message, and timestamp. |
| US-ACT-02 | As a **user**, I want to view a project's activity feed in the Activity tab, so that I can audit the history of changes. | Activity tab shows chronological list of all logged events for the project. |

### 2.10 Project Notes

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-NOTE-01 | As a **user**, I want to add follow-up notes to a project, so that I can record decisions or observations. | Textarea input with submit. Note stamped with author name and timestamp. Note appears immediately in the notes list. |
| US-NOTE-02 | As a **user**, I want to delete a project note, so that I can remove outdated or incorrect notes. | Delete button on each note. Note removed from list. |
| US-NOTE-03 | As a **user**, I want project notes to be deleted when the project is deleted, so that orphan data doesn't persist. | FK cascade ensures notes are removed with their parent project. |

### 2.11 Performance Evaluations

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-EVAL-01 | As a **manager**, I want to create a performance evaluation for a team member, so that I can formally assess their contribution. | Form: select member, evaluation period (Q1–Q4 / Annual), rate 5 criteria (1–5 stars each, default 3), strengths, improvements, and comments text fields. Overall rating auto-calculated as average. |
| US-EVAL-02 | As a **manager**, I want to delete an evaluation, so that I can remove erroneous entries. | Confirmation dialog. Deleting an evaluation updates the member's summary aggregation. |
| US-EVAL-03 | As a **user**, I want to see evaluation criteria labels tailored to a member's role, so that the assessment reflects their job function. | Criteria labels auto-selected based on role keywords (e.g., "Senior Developer" → Engineering criteria with "Code Quality", "Problem Solving"). 7 role categories supported with a default fallback. |
| US-EVAL-04 | As a **user**, I want to view a team member's evaluation history, so that I can track their performance over time. | Member detail panel shows all past evaluations, sorted newest first, with expandable details (all 5 ratings, strengths, improvements, comments). |
| US-EVAL-05 | As a **user**, I want to see a radar chart of a member's evaluation scores, so that I can visually compare strengths and weaknesses. | Radar chart displays 5 criteria axes with the member's average scores. |
| US-EVAL-06 | As a **user**, I want to compare team members' ratings in a bar chart, so that I can see relative performance across the team. | Bar chart shows average overall rating for each member who has at least one evaluation. |
| US-EVAL-07 | As a **user**, I want to search evaluations by member name or role, so that I can quickly find a specific person's assessments. | Case-insensitive filtering on the evaluation list. |
| US-EVAL-08 | As a **user**, I want to see color-coded rating badges, so that I can quickly gauge performance level. | ≥ 4.0 = green, ≥ 3.0 = blue, ≥ 2.0 = amber, < 2.0 = red. |
| US-EVAL-09 | As a **manager**, I want to customize evaluation criteria labels, descriptions, and icons per role category, so that assessments are tailored to each discipline. | "Manage Criteria" button opens a modal with 7 role-category tabs (Engineering, Design, QA, Management, Business/Analysis, DevOps, General). Each tab shows 5 criteria with editable label, description, and icon fields. Changes saved to localStorage. |
| US-EVAL-10 | As a **manager**, I want to reset customized criteria back to defaults for a role category, so that I can undo unwanted changes. | "Reset to Defaults" button in the criteria modal restores the built-in criteria for the selected role category. Confirmation dialog shown before reset. |
| US-EVAL-11 | As a **user**, I want customized criteria to be reflected in evaluation forms, radar charts, and history views, so that the entire evaluation experience uses the current criteria definitions. | After saving criteria, all evaluation UI (create form, member detail, history expand) immediately reflects the updated labels, descriptions, and icons. |

### 2.12 Resource Utilization

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-UTIL-01 | As a **user**, I want to see each team member's utilization percentage, so that I can identify who is overloaded or under-utilized. | Utilization = `MIN(100, ROUND((allocatedHours / maxMonthlyHours) × 100))`. Allocated hours = sum of estimated hours on all assigned tasks. Max monthly hours = `maxHoursPerWeek × 4`. |
| US-UTIL-02 | As a **user**, I want to see utilization status categories, so that I can quickly triage resource issues. | Overloaded: > 90%. Optimal: 50–90%. Under-utilized: < 50%. Visual badges on each member. |
| US-UTIL-03 | As a **user**, I want to see summary statistics for the whole team, so that I can assess overall capacity. | Cards: average utilization %, total allocated hours, total logged hours, total available hours. |
| US-UTIL-04 | As a **user**, I want to see per-member project allocation breakdown, so that I can understand where time is going. | Each member row expands to show hours per project and efficiency (logged vs. allocated). |
| US-UTIL-05 | As a **user**, I want overloaded members highlighted with alerts, so that I am warned about capacity risks. | Overloaded members flagged with a distinct badge/icon. Alert shown in utilization page and dashboard risk section. |

### 2.13 Dashboard

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-DASH-01 | As a **user**, I want to see a personalized greeting on the dashboard, so that the experience feels friendly. | Greeting changes by time of day: Good Morning / Good Afternoon / Good Evening. Shows the user's name. |
| US-DASH-02 | As a **user**, I want to see summary stat cards, so that I can get an at-a-glance system overview. | Cards: Active Projects count, Completion Rate %, Overdue Tasks count, Average Utilization %. |
| US-DASH-03 | As a **user**, I want to see a task status distribution pie chart, so that I can visualize the work pipeline. | Pie chart segments: To Do, In Progress, In Review, Done with counts. |
| US-DASH-04 | As a **user**, I want to see an hours comparison bar chart, so that I can compare estimated vs. logged hours per project. | Grouped bar chart with one bar pair per project. |
| US-DASH-05 | As a **user**, I want to see risk alerts for overdue tasks and overloaded members, so that I'm aware of blockers. | Risk section lists overdue tasks and members with > 90% utilization. |
| US-DASH-06 | As a **user**, I want to see recent tasks on the dashboard, so that I know what was last worked on. | Recent tasks feed sorted by `createdAt` desc, limited to 5 items. |
| US-DASH-07 | As a **user**, I want to see a team capacity overview, so that I can check the team's workload snapshot. | Shows up to 6 team members with their workload bars. |
| US-DASH-08 | As a **user**, I want quick-action links on the dashboard, so that I can navigate to key pages with one click. | Quick links to Projects, Tasks, Team, Utilization, and Settings pages. |

### 2.14 Global Search

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-SRCH-01 | As a **user**, I want to open a global search dialog with Ctrl+K, so that I can quickly find anything. | Keyboard shortcut `Ctrl+K` (Windows) / `Cmd+K` (macOS) opens a modal search bar. Escape closes it. |
| US-SRCH-02 | As a **user**, I want to search across projects, tasks, and team members simultaneously, so that I get unified results. | Results grouped by entity type (Projects, Tasks, Team Members). Max 12 results. Case-insensitive. |
| US-SRCH-03 | As a **user**, I want to navigate search results with keyboard arrows and Enter, so that I can use it hands-free. | Arrow Up/Down moves selection. Enter navigates to selected item's detail page. |
| US-SRCH-04 | As a **user**, I want to see contextual subtitles on search results, so that I can distinguish between matches. | Projects show status, budget, progress. Tasks show project name, status, assignee. Members show role, department, email. |

### 2.15 Notifications

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-NOTIF-01 | As a **user**, I want to see a notification bell in the header with a badge count, so that I know when there are items needing attention. | Bell icon shows count of overdue + due-soon tasks. |
| US-NOTIF-02 | As a **user**, I want to see overdue tasks in the notification dropdown, so that I can act on late items. | Overdue tasks listed with red badge. Max 5 shown. Each links to `/tasks`. |
| US-NOTIF-03 | As a **user**, I want to see "due soon" tasks in the notification dropdown, so that I can plan ahead. | Tasks due within 0–3 days listed with amber badge. Max 5 shown. Each links to `/tasks`. |

### 2.16 Settings & Configuration

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-SET-01 | As a **user**, I want to edit my profile (name, email, avatar), so that my identity is accurate across the system. | Profile tab available to all users. Avatar auto-generated from name initials if modified. Avatar max 3 characters. |
| US-SET-02 | As an **admin**, I want to configure application settings, so that I can customize the system behavior. | App Settings tab: Application Name, Default View (dashboard/projects/tasks), Date Format, Default Hours/Week, Notifications toggle. Fields disabled for non-admin. |
| US-SET-03 | As an **admin**, I want a User Management tab in Settings, so that I can manage accounts without leaving the settings page. | Tab shows all users with CRUD. Hidden for non-admin roles. |
| US-SET-04 | As a **user**, I want toast notifications for settings changes, so that I get confirmation of my actions. | Success toast auto-dismisses after 3 seconds. Supports success/error/info/warning types. |

### 2.17 Data Management

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-DATA-01 | As a **manager**, I want to export all data as JSON, so that I can create backups. | Export downloads JSON with teamMembers, projects, tasks, activityLogs, projectNotes. Requires `export_data` permission. |
| US-DATA-02 | As an **admin**, I want to import data from a JSON file, so that I can restore or migrate data. | Upload validates structure (must contain teamMembers, projects, tasks). Requires `import_data` permission. |
| US-DATA-03 | As an **admin**, I want to reset data to defaults, so that I can restore the demo/seed state. | Confirmation dialog required. Resets to original seed data. Requires `reset_data` permission. |
| US-DATA-04 | As an **admin**, I want to clear all data, so that I can start fresh. | Destructive confirmation dialog. Removes all records. |

### 2.18 UI & Navigation

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| US-UI-01 | As a **user**, I want a responsive sidebar navigation, so that I can access all pages from any device. | Sidebar: 260px on desktop (collapsible to 70px), full overlay on mobile. Hover tooltips in collapsed mode. |
| US-UI-02 | As a **user**, I want sidebar badges showing active project count and overdue task count, so that I'm notified of key metrics. | Projects badge: count of active projects. Tasks badge: count of overdue tasks (red). |
| US-UI-03 | As a **user**, I want accessible keyboard navigation, so that I can use the app without a mouse. | `focus-visible` outlines on interactive elements. Modals trap focus and close on Escape. |
| US-UI-04 | As a **user**, I want toast notifications for CRUD operations, so that I receive feedback on my actions. | Toast types: success (green), error (red), info (blue), warning (amber). Auto-dismiss after 4 seconds. Manual dismiss via close button. |
| US-UI-05 | As a **user**, I want the application to work offline with local data, so that I can use it without a backend connection. | State persists to localStorage. Falls back to seed data when no API token is present. Optimistic UI updates. |
| US-UI-06 | As a **user**, I want a 404 page when I navigate to an unknown URL, so that I get a clear error message. | Catch-all route renders NotFound page. |
| US-UI-07 | As a **user**, I want an error boundary wrapping the app, so that unexpected errors don't crash the entire interface. | `ErrorBoundary` catches React rendering errors and displays a fallback UI. |
| US-UI-08 | As a **user**, I want pages to load lazily with a spinner, so that the initial bundle is small and load time is fast. | All page components use `React.lazy()`. `<Suspense>` shows `<LoadingSpinner />` during code-split chunk loading. |

---

## 3. Authentication & Authorization

### 3.1 Login Flow

1. User submits **username** + **password**.
2. Backend performs **case-insensitive** username lookup in `users` table.
3. Password is compared using `bcryptjs.compare()`.
4. If account is **inactive** (`is_active = 0`), login is rejected with **403**.
5. On success, `last_login` is updated and a **JWT token** (24 h TTL) is returned.
6. Token is stored in `localStorage('ptm-token')` and attached as `Authorization: Bearer <token>` on every API call.

### 3.2 Token Validation (Middleware)

- Every protected route passes through `authMiddleware`.
- Middleware decodes the JWT and attaches `{ id, username, role }` to `req.user`.
- Returns **401** for missing, malformed, or expired tokens.

### 3.3 Password Change

| Rule | Detail |
|------|--------|
| Old password | Must match current hash |
| Min length | 6 characters |
| Hashing | bcryptjs, 10 salt rounds |

---

## 4. Role-Based Access Control (RBAC)

Four roles with a strict permission hierarchy:

```
admin (12 permissions) > manager (8) > member (3) > viewer (1)
```

### Permission Matrix

| Permission | Admin | Manager | Member | Viewer |
|------------|:-----:|:-------:|:------:|:------:|
| `manage_users` | ✔ | | | |
| `manage_settings` | ✔ | | | |
| `create_project` | ✔ | ✔ | | |
| `edit_project` | ✔ | ✔ | | |
| `delete_project` | ✔ | | | |
| `create_task` | ✔ | ✔ | ✔ | |
| `edit_task` | ✔ | ✔ | ✔ | |
| `delete_task` | ✔ | ✔ | | |
| `manage_team` | ✔ | ✔ | | |
| `view_utilization` | ✔ | ✔ | ✔ | ✔ |
| `export_data` | ✔ | ✔ | | |
| `import_data` | ✔ | | | |
| `reset_data` | ✔ | | | |

### Enforcement Points

- **Routes:** `<ProtectedRoute permission="...">` redirects to `/` when denied.
- **Sidebar:** Nav items hidden when role lacks required permission.
- **UI elements:** Create / Edit / Delete buttons conditionally rendered or disabled.
- **Backend:** Admin-only endpoints explicitly check `req.user.role === 'admin'`.

---

## 5. User Management

> Accessible only by **admin** role.

### Business Rules

| Operation | Rules |
|-----------|-------|
| **Create user** | Username must be unique (case-insensitive). Password hashed with bcryptjs (10 rounds). ID auto-generated as `user-{timestamp}`. |
| **Edit user** | Admin can edit any user. Non-admin can only edit **own** profile (name, email, avatar, password). Only admin can change `role`. |
| **Delete user** | Admin only. Cannot delete **yourself**. |
| **Toggle active** | Admin only. Cannot deactivate **yourself**. Toggles `is_active` (0 ↔ 1). Inactive users are blocked from login. |

### User Fields

| Field | Type | Constraints |
|-------|------|-------------|
| `id` | TEXT PK | Auto-generated |
| `username` | TEXT | Unique, not null |
| `password` | TEXT | Hashed, not null |
| `name` | TEXT | Required |
| `email` | TEXT | Required |
| `role` | TEXT | admin / manager / member / viewer (default: member) |
| `avatar` | TEXT | 2-letter initials |
| `is_active` | INTEGER | 0 or 1 (default: 1) |
| `created_at` | TEXT | ISO timestamp |
| `last_login` | TEXT | ISO timestamp, updated on login |

---

## 6. Team Member Management

> Requires `manage_team` permission (admin, manager).

### Business Rules

| Operation | Rules |
|-----------|-------|
| **Create** | `name` and `email` required. Avatar auto-generated from name initials (first letters, uppercase, max 2 chars). Max hours default 40 (range 1–80). ID = `tm-{timestamp}`. |
| **Update** | Partial updates allowed on all fields. |
| **Delete** | Cascading cleanup in a transaction: removes from `project_members`, sets `assignee_id = NULL` on all assigned tasks, then deletes the member. |

### Team Member Fields

| Field | Type | Constraints |
|-------|------|-------------|
| `id` | TEXT PK | Auto-generated |
| `name` | TEXT | Required |
| `email` | TEXT | Required |
| `role` | TEXT | Job title (e.g., "Senior Developer") |
| `department` | TEXT | Engineering, Design, QA, Product, Management |
| `avatar` | TEXT | 2-letter initials |
| `max_hours_per_week` | INTEGER | Default 40, range 1–80 |

---

## 7. Project Management

### Business Rules

| Operation | Rules |
|-----------|-------|
| **Create** | `name` required. Defaults: status = planning, budget = 0, progress = 0, color = #3b82f6. Team member assignment via `teamMemberIds` array. ID = `proj-{timestamp}`. Uses DB transaction for member links. |
| **Update** | Partial updates. If `teamMemberIds` is provided (even empty), existing members are deleted and re-inserted atomically. |
| **Delete** | Cascades via FK: deletes tasks, activity logs, project notes, project-member links. Requires `delete_project` (admin only). |

### Status Lifecycle

```
planning → active → on-hold → completed
            ↕         ↕
         on-hold    active
```

All four statuses may be set directly (no enforced transition order).

### Progress Calculation

- **If milestones exist:** `progress = (completedMilestones / totalMilestones) × 100`
- **If no milestones:** Manual slider (0–100%).
- Progress is stored on the project record and can be updated by milestone toggling or manual override.

### Project Fields

| Field | Type | Constraints |
|-------|------|-------------|
| `id` | TEXT PK | Auto-generated |
| `name` | TEXT | Required |
| `description` | TEXT | Optional |
| `status` | TEXT | planning / active / on-hold / completed |
| `start_date` | TEXT | ISO date |
| `end_date` | TEXT | ISO date |
| `budget` | REAL | Default 0 |
| `progress` | INTEGER | 0–100 |
| `color` | TEXT | Hex (#3b82f6), 8 predefined options |
| `created_at` | TEXT | ISO timestamp |
| `teamMemberIds` | M:N | Via `project_members` join table |

---

## 8. Task Management

### Business Rules

| Operation | Rules |
|-----------|-------|
| **Create** | `title` and `projectId` required. `assigneeId` optional (can be null for unassigned). Tags stored as JSON array string. ID = `task-{timestamp}`. |
| **Update** | Partial updates. Tags converted between array ↔ JSON string. `assigneeId` can be set to null to unassign. |
| **Delete** | Removes the task. Confirmation dialog warns user. |

### Status Values

| Status | Label | Color |
|--------|-------|-------|
| `todo` | To Do | Gray/Slate |
| `in-progress` | In Progress | Blue |
| `in-review` | In Review | Amber |
| `done` | Done | Green |

### Priority Values

| Priority | Color (Hex) | Badge Style |
|----------|-------------|-------------|
| `low` | #10b981 | Green |
| `medium` | #f59e0b | Amber |
| `high` | #f97316 | Orange |
| `critical` | #ef4444 | Red |

### Overdue Detection

A task is **overdue** when:
```
status !== 'done' AND new Date(dueDate) < new Date()
```
Overdue tasks show a red warning icon and count in the sidebar badge.

### Hours Tracking

- `estimatedHours` — planned effort.
- `loggedHours` — actual hours spent.
- Visual progress bar turns **red** when `loggedHours > estimatedHours`.

### Task Fields

| Field | Type | Constraints |
|-------|------|-------------|
| `id` | TEXT PK | Auto-generated |
| `title` | TEXT | Required |
| `description` | TEXT | Optional |
| `project_id` | TEXT FK | Required → projects |
| `assignee_id` | TEXT FK | Optional → team_members (SET NULL on member delete) |
| `status` | TEXT | todo / in-progress / in-review / done |
| `priority` | TEXT | low / medium / high / critical |
| `estimated_hours` | REAL | Default 0 |
| `logged_hours` | REAL | Default 0 |
| `due_date` | TEXT | ISO date |
| `created_at` | TEXT | ISO timestamp |
| `tags` | TEXT | JSON array as string |

---

## 9. Milestone Management

Milestones are managed **per project** and directly affect project progress.

### Business Rules

- Milestone fields: `title` (required), `description`, `dueDate`, `completed`, `order`.
- Toggling a milestone's `completed` flag recalculates the parent project's `progress`.
- When all milestones are completed → project progress = 100%.
- Manual progress slider is **hidden** when milestones exist.

### Milestone Fields

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT PK | Auto-generated |
| `projectId` | TEXT FK | Parent project |
| `title` | TEXT | Required |
| `description` | TEXT | Optional |
| `dueDate` | TEXT | ISO date |
| `completed` | BOOLEAN | Default false |
| `completedAt` | TEXT | ISO timestamp, set on toggle |
| `order` | NUMBER | Sort order |
| `createdAt` | TEXT | ISO timestamp |

---

## 10. Activity Logging

Activities are automatically recorded within a project's scope.

### Tracked Activity Types

| Type | Trigger |
|------|---------|
| `task_created` | New task added to project |
| `task_updated` | Task fields changed |
| `task_completed` | Task status set to "done" |
| `task_deleted` | Task removed |
| `member_added` | Team member assigned to project |
| `member_removed` | Team member unassigned from project |
| `status_changed` | Project status updated |
| `note_added` | New project note created |
| `progress_updated` | Project progress changed |

### Activity Fields

| Field | Type |
|-------|------|
| `id` | TEXT PK |
| `project_id` | TEXT FK → projects |
| `type` | TEXT (one of the types above) |
| `message` | TEXT (human-readable description) |
| `timestamp` | TEXT (ISO) |
| `user_id` | TEXT FK → users |

---

## 11. Project Notes

- Any authenticated user can **add** a follow-up note to a project.
- Notes contain free-text `content` and are stamped with `authorName` and `createdAt`.
- Notes can be **deleted** (no edit).
- Cascade: notes are deleted when the parent project is deleted.

---

## 12. Performance Evaluations

### Business Rules

| Rule | Detail |
|------|--------|
| **Rating scale** | 1–5 per criterion (default 3) |
| **Criteria count** | 5 per evaluation: quality, timeliness, collaboration, communication, initiative |
| **Overall rating** | Auto-calculated: `(quality + timeliness + collaboration + communication + initiative) / 5` |
| **Periods** | Q1 2026, Q2 2026, Q3 2026, Q4 2026, Annual 2026 |
| **Permissions** | Create / Delete requires `manage_team` (admin, manager) |

### Role-Specific Criteria Labels

The **same 5 rating keys** are used for all roles, but their **labels and descriptions** change based on the team member's job title:

| Role Category | Matching Keywords | Quality Label | Initiative Label |
|---------------|-------------------|---------------|------------------|
| **Engineering** | developer, programmer, frontend, backend, fullstack, software engineer, mobile | Code Quality | Problem Solving |
| **Design** | designer, ux, ui | Design Quality | Creativity & Innovation |
| **QA** | qa, quality, tester, test engineer | Test Coverage | Process Improvement |
| **Management** | manager, lead, director, head, scrum, agile, project | Planning Quality | Strategic Initiative |
| **Business / Analysis** | analyst, product, owner, business | Requirements Quality | Analytical Thinking |
| **DevOps** | devops, sre, infrastructure, platform, cloud | Infrastructure Quality | Automation & Innovation |
| **General** | (fallback) | Quality of Work | Initiative |

### Criteria Customization

- Managers and admins can **customize** the label, description, and icon of each criterion per role category via the "Manage Criteria" modal on the Evaluations page.
- Custom criteria are persisted in `localStorage` under key `ptm-custom-criteria`.
- The 5 rating **keys** (`quality`, `timeliness`, `collaboration`, `communication`, `initiative`) are fixed and always map to the same database columns. Only display metadata (label, description, icon) is customizable.
- A "Reset to Defaults" button restores the built-in criteria for any role category.
- A small amber dot indicator on each role tab shows which categories have been customized.

### Rating Badge Colors

| Range | Color |
|-------|-------|
| ≥ 4.0 | Green |
| ≥ 3.0 | Blue |
| ≥ 2.0 | Amber |
| < 2.0 | Red |

### Summary Aggregation (per member)

- `evaluationCount` — total evaluations
- `avgRating` — average of overall ratings (1 decimal)
- `avgQuality`, `avgTimeliness`, `avgCollaboration`, `avgCommunication`, `avgInitiative` — per-criterion averages
- Displayed in radar chart and comparison bar chart.

### Evaluation Fields

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT PK | |
| `member_id` | TEXT FK | → team_members (CASCADE) |
| `evaluator_name` | TEXT | Name of person evaluating |
| `period` | TEXT | e.g., "Q1 2026" |
| `quality` | INTEGER | 1–5, default 3 |
| `timeliness` | INTEGER | 1–5, default 3 |
| `collaboration` | INTEGER | 1–5, default 3 |
| `communication` | INTEGER | 1–5, default 3 |
| `initiative` | INTEGER | 1–5, default 3 |
| `overall_rating` | REAL | Computed average |
| `strengths` | TEXT | Free text |
| `improvements` | TEXT | Free text |
| `comments` | TEXT | Free text |
| `created_at` | TEXT | ISO timestamp |

---

## 13. Resource Utilization & Analytics

> Requires `view_utilization` permission (all roles).

### Utilization Calculation (per team member)

```
allocatedHours  = SUM(estimatedHours) for all tasks assigned to member
loggedHours     = SUM(loggedHours) for all tasks assigned to member
maxHours        = member.maxHoursPerWeek × 4   (monthly capacity)
availableHours  = MAX(0, maxHours − allocatedHours)
utilizationPercent = MIN(100, ROUND((allocatedHours / maxHours) × 100))
```

### Status Categories

| Category | Condition |
|----------|-----------|
| **Overloaded** | `utilizationPercent > 90%` |
| **Optimal** | 50% – 90% |
| **Under-utilized** | < 50% |

### Displayed Metrics

- Average utilization across all members.
- Total allocated / logged / available hours.
- Per-member breakdown with project allocation.
- Overloaded member alerts.
- Member efficiency: `loggedHours / allocatedHours`.

---

## 14. Dashboard & Reporting

The dashboard is a **read-only** aggregation page (all authenticated users).

### Widgets

| Widget | Calculation |
|--------|-------------|
| **Active Projects** | Count where status ∈ {planning, active, on-hold} |
| **Completion Rate** | `(done tasks / total tasks) × 100` |
| **Overdue Tasks** | Count where `status ≠ done AND dueDate < today` |
| **Average Utilization** | `SUM(utilizationPercent) / memberCount` |
| **Average Project Progress** | `SUM(progress) / projectCount` |
| **Budget Summary** | Sum of all project budgets |

### Charts

- **Task Status Distribution** — pie chart (todo, in-progress, in-review, done).
- **Hours Comparison** — bar chart (estimated vs. logged per project).
- **Project Progress** — area / bar chart.
- **Team Capacity** — shows first 6 members' workload.

### Risk Alerts

- Overdue tasks list.
- Overloaded team members (`utilization > 90%`).

### Greeting Logic

- Time-of-day personalized greeting (Good Morning / Afternoon / Evening).

---

## 15. Global Search

Keyboard shortcut: **Ctrl + K** (Windows) / **Cmd + K** (macOS).

### Searchable Entities

| Entity | Searched Fields |
|--------|----------------|
| Projects | name, description |
| Tasks | title, description, tags |
| Team Members | name, role, email, department |

### Behavior

- Case-insensitive matching.
- Results grouped by type with headers.
- Maximum **12 results** returned.
- Keyboard navigation (↑ / ↓ arrows, Enter to select, Escape to close).
- Selecting a result navigates to the relevant page/detail view.

---

## 16. Notifications

Header notification bell shows:

| Category | Condition | Badge Color |
|----------|-----------|-------------|
| **Overdue tasks** | `status ≠ done AND dueDate < today` | Red |
| **Due soon** | `status ≠ done AND dueDate within 0–3 days` | Amber |

- Maximum 5 items displayed per category.
- Each item links to `/tasks`.

---

## 17. Settings & Configuration

### Profile Tab (all users)

- Edit own name, email, avatar initials (max 3 chars).
- Change password (old + new + confirm; min 6 chars).

### App Settings Tab (admin only)

| Setting | Type | Default |
|---------|------|---------|
| Application Name | Text | "PTM" |
| Default View | Select | dashboard |
| Date Format | Select | "MMM dd, yyyy" |
| Default Hours/Week | Number | 40 |
| Notifications | Toggle | Enabled |

### User Management Tab (admin only)

- CRUD operations on system users (see §5).
- Role assignment and active/inactive toggling.

---

## 18. Data Import / Export / Reset

| Operation | Permission | Description |
|-----------|-----------|-------------|
| **Export** | `export_data` (admin, manager) | Downloads JSON containing teamMembers, projects, tasks, activityLogs, projectNotes |
| **Import** | `import_data` (admin only) | Uploads JSON; validates structure (must contain teamMembers, projects, tasks) |
| **Reset** | `reset_data` (admin only) | Resets to seed/default data |
| **Clear All** | Confirmation dialog | Deletes all data (destructive) |

---

## 19. Database Schema

**Engine:** SQLite3 (WAL mode, foreign keys enabled)
**File:** `server/ptm.db`

### Tables & Relationships

```
users
  └─ activity_logs.user_id (FK)

team_members
  ├─ project_members.member_id (FK, CASCADE)
  ├─ tasks.assignee_id (FK, SET NULL)
  └─ evaluations.member_id (FK, CASCADE)

projects
  ├─ project_members.project_id (FK, CASCADE)
  ├─ tasks.project_id (FK)
  ├─ activity_logs.project_id (FK, CASCADE)
  └─ project_notes.project_id (FK, CASCADE)
```

### Tables Summary

| Table | PK | Key FKs | Cascade Behavior |
|-------|----|---------|--------------------|
| `users` | id | — | — |
| `team_members` | id | — | Deletion cleans project_members, nulls task assignees, deletes evaluations |
| `projects` | id | — | Deletion cascades to project_members, tasks, activity_logs, project_notes |
| `project_members` | (project_id, member_id) | projects, team_members | CASCADE on both |
| `tasks` | id | projects, team_members | assignee SET NULL on member delete |
| `activity_logs` | id | projects, users | CASCADE on project delete |
| `project_notes` | id | projects | CASCADE on project delete |
| `evaluations` | id | team_members | CASCADE on member delete |

---

## 20. API Endpoints Reference

All endpoints prefixed with `/api`. Protected routes marked with 🔐.

### Auth

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| POST | `/auth/login` | — | Login, returns JWT + user |
| GET | `/auth/me` | 🔐 | Current user profile |
| GET | `/auth/users` | 🔐 | List all users |
| POST | `/auth/users` | 🔐 Admin | Create user |
| PUT | `/auth/users/:id` | 🔐 | Update user (admin: any; others: self) |
| DELETE | `/auth/users/:id` | 🔐 Admin | Delete user |
| PUT | `/auth/users/:id/toggle-active` | 🔐 Admin | Activate / deactivate |
| POST | `/auth/change-password` | 🔐 | Change own password |

### Projects

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/projects` | 🔐 | List all projects |
| GET | `/projects/:id` | 🔐 | Get project detail |
| POST | `/projects` | 🔐 | Create project |
| PUT | `/projects/:id` | 🔐 | Update project |
| DELETE | `/projects/:id` | 🔐 | Delete project (cascades) |

### Tasks

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/tasks` | 🔐 | List all tasks |
| GET | `/tasks/:id` | 🔐 | Get single task |
| POST | `/tasks` | 🔐 | Create task |
| PUT | `/tasks/:id` | 🔐 | Update task |
| DELETE | `/tasks/:id` | 🔐 | Delete task |

### Team

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/team` | 🔐 | List all team members |
| GET | `/team/:id` | 🔐 | Get single member |
| POST | `/team` | 🔐 | Add member |
| PUT | `/team/:id` | 🔐 | Update member |
| DELETE | `/team/:id` | 🔐 | Delete member (cascading cleanup) |

### Evaluations

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/evaluations` | 🔐 | List all evaluations |
| GET | `/evaluations/member/:memberId` | 🔐 | Evaluations for member |
| GET | `/evaluations/summary` | 🔐 | Aggregated per-member metrics |
| POST | `/evaluations` | 🔐 | Create evaluation |
| DELETE | `/evaluations/:id` | 🔐 | Delete evaluation |

### Misc

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/health` | — | Health check |
| GET | `/activities` | 🔐 | List activities (optional `?projectId=`) |
| POST | `/activities` | 🔐 | Create activity log |
| GET | `/notes` | 🔐 | List notes (optional `?projectId=`) |
| POST | `/notes` | 🔐 | Create note |
| DELETE | `/notes/:id` | 🔐 | Delete note |
| GET | `/dashboard/stats` | 🔐 | Dashboard statistics |

---

## 21. Seed / Demo Data

### Demo Accounts

| Username | Password | Role | Full Name |
|----------|----------|------|-----------|
| `admin` | `admin123` | admin | Mohamed Fayed |
| `manager` | `manager123` | manager | Ahmed Hassan |
| `sara` | `sara123` | member | Sara Mohamed |
| `viewer` | `viewer123` | viewer | Omar Ali |

### Team Members (8)

| ID | Name | Role | Department | Hours/Week |
|----|------|------|------------|:----------:|
| tm-1 | Ahmed Hassan | Senior Developer | Engineering | 40 |
| tm-2 | Sara Mohamed | UI/UX Designer | Design | 40 |
| tm-3 | Omar Ali | Full Stack Developer | Engineering | 40 |
| tm-4 | Fatima Khalil | QA Engineer | Quality Assurance | 40 |
| tm-5 | Youssef Ibrahim | DevOps Engineer | Engineering | 40 |
| tm-6 | Nour El-Din | Business Analyst | Product | 40 |
| tm-7 | Layla Mansour | Frontend Developer | Engineering | 35 |
| tm-8 | Khaled Mostafa | Project Manager | Management | 40 |

### Projects (5)

| ID | Name | Status | Progress | Budget |
|----|------|--------|:--------:|-------:|
| proj-1 | E-Commerce Platform | active | 45% | $150K |
| proj-2 | Mobile Banking App | active | 25% | $200K |
| proj-3 | HR Management System | planning | 10% | $80K |
| proj-4 | Data Analytics Dashboard | active | 65% | $60K |
| proj-5 | Cloud Migration | on-hold | 15% | $120K |

### Tasks (19)

Distributed across the 5 projects with realistic titles, statuses, priorities, hour estimates, due dates, assignees, and tags. Task statuses span all four states (todo, in-progress, in-review, done).

### Milestones

Pre-seeded milestones for E-Commerce Platform (4), Mobile Banking App (4), HR Management System, and Cloud Migration projects with varying completion states.

### Evaluations (5)

Pre-seeded evaluations for multiple team members with varied ratings across all 5 criteria.
