/** Public demo logins, shown on the login page. They match the accounts created by prisma/seed.ts. */
export const demoPassword = "password123";

export const demoAccounts = [
  { key: "premium", role: "Premium athlete", email: "premium@ironforge.dev", copy: "A full log: meals, a six-week program, records and coach plans." },
  { key: "demo", role: "Free athlete", email: "demo@ironforge.dev", copy: "Meal logging, basic workouts and the free program." },
  { key: "coach", role: "Coach", email: "coach@ironforge.dev", copy: "Clients, assigned diets and workouts, notes and reports." },
  { key: "admin", role: "Admin", email: "admin@ironforge.dev", copy: "Users, roles, foods, exercises and plan requests." },
] as const;
