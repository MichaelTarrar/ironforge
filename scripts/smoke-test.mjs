// End-to-end API check against a running, seeded app.
// Usage: npm run test:smoke   (BASE_URL defaults to http://localhost:3000)
import "dotenv/config";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const demoPassword = process.env.DEMO_PASSWORD;
if (!demoPassword) throw new Error("Set DEMO_PASSWORD to the value used when seeding");

let passed = 0;
const failures = [];
function check(name, condition, detail = "") {
  if (condition) passed++;
  else failures.push(`${name} ${typeof detail === "string" ? detail : JSON.stringify(detail).slice(0, 300)}`);
}

async function call(token, method, path, body, expected = method === "POST" ? [200, 201] : [200]) {
  const response = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  check(`${method} ${path}`, [expected].flat().includes(response.status), { status: response.status, data });
  return data;
}

async function page(token, path, location) {
  const response = await fetch(base + path, { redirect: "manual", headers: token ? { Cookie: `ironforge_token=${token}` } : {} });
  const target = response.headers.get("location") ?? "";
  check(`page ${path}`, location ? target.includes(location) : response.status === 200, `${response.status} ${target}`);
}

const login = async (name) => (await call(null, "POST", "/api/auth/login", { email: `${name}@ironforge.dev`, password: demoPassword })).token;
const day = (offset = 0) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const tag = `smoke${Date.now()}`;
const strongPassword = `Aa1!${crypto.randomUUID()}`;

const [demo, premium, coach, admin] = await Promise.all(["demo", "premium", "coach", "admin"].map(login));

async function publicChecks() {
  await call(null, "POST", "/api/auth/login", { email: "demo@ironforge.dev", password: "wrong" }, 401);
  await call(null, "GET", "/api/dashboard", null, 401);
  for (const path of ["/", "/login", "/register", "/coaching", "/subscriptions"]) await page(null, path);
  await page(null, "/dashboard", "/login");
}

async function athleteChecks() {
  const dashboard = await call(premium, "GET", "/api/dashboard");
  check("dashboard has today's calories", dashboard.nutrition?.totals?.calories > 0, dashboard.nutrition);
  check("dashboard has a target", dashboard.nutrition?.target?.caloriesTarget > 0);
  for (const path of ["/api/auth/me", "/api/profile", "/api/body-metrics", "/api/mesocycles/current", "/api/mesocycles/history", "/api/mesocycles/templates", "/api/nutrition/targets", "/api/personal-records", "/api/subscription/me", "/api/subscription/requests/me", "/api/training/assigned", "/api/workouts/history", "/api/adaptive/recommendations", "/api/analytics/training-volume", "/api/assigned-tasks?taskType=diet"]) await call(premium, "GET", path);
  for (const path of ["/dashboard", "/nutrition", "/training", "/training/new", "/training/assigned", "/analytics", "/assigned-diet", "/profile", "/profile/subscription"]) await page(premium, path);
  await page(premium, "/admin", "/dashboard");

  const { foods } = await call(premium, "GET", "/api/foods?query=CHICKEN");
  check("food search ignores case", foods?.some((food) => food.name === "Chicken breast"));
  const logDay = day(-40);
  const { log } = await call(premium, "POST", "/api/nutrition/logs", { logDate: `${logDay}T15:30:00.000Z`, mealSlot: "lunch", foodId: foods[0].foodId, quantityG: 200 });
  const summary = await call(premium, "GET", `/api/nutrition/summary?date=${logDay}`);
  check("meal logged with a time is found by day", summary.logs?.some((entry) => entry.logId === log?.logId), summary);
  await call(premium, "PATCH", `/api/nutrition/logs/${log?.logId}`, { quantityG: 100 });
  await call(premium, "DELETE", `/api/nutrition/logs/${log?.logId}`);
  const plan = await call(premium, "GET", "/api/nutrition/assigned-plan");
  check("assigned diet plan is active today", Boolean(plan.plan));
  await call(premium, "POST", "/api/nutrition/assigned-plan/complete", { date: day() });

  const target = { effectiveDate: day(-400), caloriesTarget: 2000, proteinGTarget: 150, carbsGTarget: 200, fatGTarget: 60 };
  const first = await call(premium, "POST", "/api/nutrition/targets", target);
  const second = await call(premium, "POST", "/api/nutrition/targets", { ...target, effectiveDate: `${target.effectiveDate}T09:00:00.000Z` });
  check("one target per day", first.target?.targetId && first.target.targetId === second.target?.targetId, [first, second]);

  const a = await call(premium, "POST", "/api/foods", { name: `${tag} A`, barcode: tag, calories: 1, proteinG: 1, carbohydratesG: 1, fatG: 1 });
  const b = await call(premium, "POST", "/api/foods", { name: `${tag} B`, calories: 1, proteinG: 1, carbohydratesG: 1, fatG: 1 });
  await call(premium, "POST", "/api/foods", { name: `${tag} C`, barcode: tag, calories: 1, proteinG: 1, carbohydratesG: 1, fatG: 1 }, 409);
  await call(demo, "PATCH", `/api/foods/${a.food?.foodId}`, { calories: 5 }, 403);
  for (const { food } of [a, b]) await call(premium, "DELETE", `/api/foods/${food?.foodId}`);

  const { exercises } = await call(premium, "GET", "/api/exercises?query=curl");
  const { session } = await call(premium, "POST", "/api/workouts/sessions/start", { title: tag, workoutDate: day() });
  const { set } = await call(premium, "POST", `/api/workouts/sessions/${session?.sessionId}/sets`, { exerciseId: exercises[0].exerciseId, setNumber: 1, repsCompleted: 5, weightKg: 10, rirActual: 2 });
  await call(premium, "PATCH", `/api/workouts/sets/${set?.setId}`, { repsCompleted: 6 });
  const done = await call(premium, "POST", `/api/workouts/sessions/${session?.sessionId}/complete`, { rpeOverall: 7 });
  check("workout produces a recommendation", JSON.stringify(done).includes("adjustment"), done);
  await call(premium, "GET", `/api/workouts/sessions/${session?.sessionId}`);
  await call(premium, "DELETE", `/api/workouts/sessions/${session?.sessionId}`);
  const cardio = await call(premium, "POST", "/api/workouts/standalone", { title: tag, workoutDate: day(), workoutType: "cardio", cardioActivity: "running", cardioDurationMinutes: 20 });
  if (cardio.session) await call(premium, "DELETE", `/api/workouts/sessions/${cardio.session.sessionId}`);

  const metric = await call(premium, "POST", "/api/body-metrics", { weightKg: 90, recordedAt: `${day(-300)}T08:00:00.000Z` });
  if (metric.metric) await call(premium, "DELETE", `/api/body-metrics/${metric.metric.metricId}`);
}

async function coachChecks() {
  await call(demo, "GET", "/api/coach/clients", null, 403);
  await call(coach, "GET", "/api/admin/users", null, 403);
  for (const path of ["/coach", "/coach/clients", "/coach/diet-plans", "/coach/workout-plans", "/coach/reports", "/coach/notes", "/coach/profile"]) await page(coach, path);
  const { clients } = await call(coach, "GET", "/api/coach/clients");
  check("coach sees two clients", clients?.length === 2, clients);
  const client = clients.find((entry) => entry.client?.email === "premium@ironforge.dev") ?? clients[0];
  const clientUserId = client.clientUserId;
  for (const path of ["", "/workout-plans"]) await call(coach, "GET", `/api/coach/clients/${clientUserId}${path}`);
  for (const path of ["notes", "reports", "diet-plans", "workout-plans", "tasks"]) await call(coach, "GET", `/api/coach/${path}`);
  const { exercises: library } = await call(coach, "GET", "/api/exercises");
  check("coach can pick exercises for a plan", library?.length > 0);
  const { note } = await call(coach, "POST", "/api/coach/notes", { clientUserId, content: tag });
  await call(coach, "PATCH", `/api/coach/notes/${note?.noteId}`, { content: `${tag} edited` });
  await call(coach, "DELETE", `/api/coach/notes/${note?.noteId}`);

  // Coaches must not be able to add clients themselves: only an admin assigns them.
  await call(coach, "POST", "/api/coach/relationships", { clientUserId, clientConsent: true }, 404);
  await call(coach, "POST", "/api/admin/coach-assignments", { coachUserId: clientUserId, clientUserId }, 403);

  const { exercises } = await call(premium, "GET", "/api/exercises?query=curl");
  const exercise = { exerciseId: exercises[0].exerciseId, exerciseName: exercises[0].name, setsRequired: 1, repsTarget: 5 };
  const { plan } = await call(coach, "POST", "/api/coach/workout-plans", { clientUserId, title: tag, assignedDate: day(), dueDate: day(2), workoutType: "strength", exercises: [exercise] });
  const edited = await call(coach, "PATCH", `/api/coach/workout-plans/${plan?.planId}`, { title: `${tag} edited`, exercises: [exercise, { ...exercise, repsTarget: 6 }] });
  check("plan edit replaces exercises", edited.plan?.exercises?.length === 2, edited);
  await call(premium, "GET", `/api/training/assigned/${plan?.planId}`);
  const sets = [1, 2].map((setNumber) => ({ exerciseId: exercise.exerciseId, setNumber, repsCompleted: 8, weightKg: 20 }));
  const result = await call(premium, "POST", `/api/training/assigned/${plan?.planId}/complete`, { title: tag, workoutDate: day(), workoutType: "strength", sets });
  check("assigned workout saves its sets", result.session?.sets?.length === 2, result);
  if (result.session) await call(premium, "DELETE", `/api/workouts/sessions/${result.session.sessionId}`);
  await call(coach, "DELETE", `/api/coach/workout-plans/${plan?.planId}`);
}

async function adminChecks() {
  for (const path of ["analytics", "approvals", "content", "exercises", "foods", "overview", "roles", "schema-summary", "subscription-requests", "users?query=PREMIUM", "users?role=coach", "coach-assignments"]) await call(admin, "GET", `/api/admin/${path}`);
  for (const path of ["/admin", "/admin/users", "/admin/roles", "/admin/permissions", "/admin/foods", "/admin/exercises", "/admin/subscriptions", "/admin/analytics", "/admin/schema", "/admin/profile"]) await page(admin, path);
  const { roles } = await call(admin, "GET", "/api/admin/roles");
  const moderator = roles.find((role) => role.roleName === "moderator");
  await call(admin, "GET", `/api/admin/roles/${moderator.roleId}`);
  const permissionKeys = moderator.rolePermissions.map((entry) => entry.permission.permissionKey);
  const saved = await call(admin, "PATCH", `/api/admin/roles/${moderator.roleId}/permissions`, { permissionKeys });
  check("role permissions survive a save", saved.role?.rolePermissions?.length === permissionKeys.length, saved);

  const { user } = await call(admin, "POST", "/api/admin/users", { email: `${tag}a@example.com`, username: `${tag}a`, password: strongPassword, displayName: "Smoke A" });
  const updated = await call(admin, "PATCH", `/api/admin/users/${user?.userId}`, { subscriptionPlanKey: "premium", roleNames: ["premium_user"] });
  check("upgrade changes the role", updated.user?.userRoles?.[0]?.role?.roleName === "premium_user", updated);

  const joined = await call(null, "POST", "/api/auth/register", { email: `${tag}b@example.com`, username: `${tag}b`, password: strongPassword, displayName: "Smoke B", requestedPlan: "premium" });
  check("new account gets permissions", joined.permissions?.includes("nutrition:log_food"), joined);
  await page(joined.token, "/dashboard", "/onboarding");
  await call(joined.token, "POST", "/api/onboarding/athletic-profile", { heightCm: 180, currentWeightKg: 80, primaryGoal: "strength", experienceLevel: "beginner", availableDaysPerWeek: 3, trainingAgeYears: 1, biologicalSex: "other" });
  await call(joined.token, "GET", "/api/dashboard");
  const { templates } = await call(joined.token, "GET", "/api/mesocycles/templates");
  const free = templates?.find((template) => !template.isPremium);
  await call(joined.token, "POST", "/api/mesocycles/start", { templateId: free?.templateId });
  const { requests } = await call(admin, "GET", "/api/admin/subscription-requests");
  const request = requests?.find((entry) => entry.userId === joined.user?.userId);
  await call(admin, "PATCH", `/api/admin/subscription-requests/${request?.requestId}`, { status: "approved" });
  const me = await call(joined.token, "GET", "/api/auth/me");
  check("approved request grants premium", me.user?.roles?.includes("premium_user"), me);
  for (const userId of [user?.userId, joined.user?.userId]) if (userId) await call(admin, "DELETE", `/api/admin/users/${userId}`);
  await call(joined.token, "GET", "/api/auth/me", null, 401);
}

const results = await Promise.allSettled([publicChecks(), athleteChecks(), coachChecks(), adminChecks()]);
for (const result of results) if (result.status === "rejected") failures.push(result.reason.stack);
console.log(`${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log(`FAIL ${failure}`);
process.exit(failures.length ? 1 : 0);
