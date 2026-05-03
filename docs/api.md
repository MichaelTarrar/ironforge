# API Reference

All protected routes perform authentication, permission resolution, route guard, and ownership/coach-consent checks where relevant.

Page routes are also protected by `src/proxy.ts`. The proxy redirects anonymous users to `/login` and redirects authenticated users without the required route permission back to `/dashboard`.

| Method | Route | Permission | Body / Query | Response |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | public | email, username, password, displayName | token, user |
| POST | `/api/auth/login` | public | email, password | token, user |
| GET | `/api/auth/me` | authenticated | none | user, permissions |
| GET/PATCH | `/api/profile` | authenticated | profile fields | profile |
| GET/POST | `/api/body-metrics` | workout access/log | metric fields | metrics or metric |
| GET | `/api/foods?query=` | nutrition:log_food | search query | foods |
| POST | `/api/foods` | content:submit_food | food macro fields | food |
| GET | `/api/nutrition/targets` | nutrition:view_history | none | targets |
| POST | `/api/nutrition/targets` | nutrition:set_targets | calories/protein/carbs/fat targets | target |
| GET | `/api/nutrition/logs?date=` | nutrition:view_history | date | logs |
| POST | `/api/nutrition/logs` | nutrition:log_food | logDate, mealSlot, foodId, quantityG | frozen macro log |
| GET | `/api/nutrition/summary?date=` | nutrition:view_history | date | totals, target, logs |
| GET | `/api/exercises` | workout:access_basic | optional query | exercises |
| GET | `/api/mesocycles/templates` | workout:access_basic | none | templates with weeks/days/exercises |
| POST | `/api/mesocycles/start` | workout:access_basic | templateId, startDate | user mesocycle |
| GET | `/api/mesocycles/current` | workout:access_basic | none | active mesocycle |
| POST | `/api/workouts/sessions/start` | workout:log_session | templateId, dayTemplateId, mesocycleWeek | session |
| POST | `/api/workouts/sessions/[sessionId]/sets` | workout:log_session + owner | exerciseId, reps, weight, RIR, RPE | set |
| POST | `/api/workouts/sessions/[sessionId]/complete` | workout:log_session + owner | rpeOverall, notes | adjustments |
| GET | `/api/workouts/history` | workout:log_session | none | sessions |
| GET | `/api/personal-records` | workout:log_session | none | PRs |
| GET | `/api/adaptive/recommendations` | adaptive:access_engine | none | recommendations |
| GET | `/api/coach/clients` | coach:manage_clients | none | relationships |
| POST | `/api/coach/relationships` | coach:manage_clients | clientUserId, consent flags | relationship |
| GET | `/api/coach/clients/[clientUserId]/nutrition` | coach:view_client_logs + nutrition consent | client ID | logs |
| GET | `/api/coach/clients/[clientUserId]/workouts` | coach:view_client_logs + workout consent | client ID | sessions |
| POST | `/api/coach/notes` | coach:manage_clients + consent | clientUserId, content | note |
| GET | `/api/admin/users` | admin:view_all_users | none | users, roles, subscription plans |
| POST | `/api/admin/users` | admin:assign_roles | email, username, password, displayName, subscriptionPlanKey, roleNames[] | created user |
| PATCH | `/api/admin/users/[userId]` | admin:assign_roles | editable user fields, subscriptionPlanKey, roleNames[] | updated user |
| DELETE | `/api/admin/users/[userId]` | admin:assign_roles | user ID | deleted user |
| PATCH | `/api/admin/users/[userId]/roles` | admin:assign_roles | roleNames[] | assigned roles, filtered by active plan |
| GET | `/api/dashboard` | authenticated | none | dashboard aggregate |

Status codes: `401` unauthenticated, `403` missing permission or consent, `404` not found, `422` validation errors, `500` server errors.
