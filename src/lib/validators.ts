import { z } from "zod";

export const passwordRules = [
  { key: "length", label: "Minimum 8 characters", test: (value: string) => value.length >= 8 },
  { key: "number", label: "At least one number", test: (value: string) => /[0-9]/.test(value) },
  { key: "uppercase", label: "At least one uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
  { key: "special", label: "At least one special character", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
];

export const passwordSchema = z
  .string()
  .min(8, "Password too short")
  .regex(/[0-9]/, "Must include at least one number")
  .regex(/[A-Z]/, "Must include at least one uppercase letter")
  .regex(/[^A-Za-z0-9]/, "Must include at least one special character");

const optionalText = z.preprocess((value) => (value === "" ? undefined : value), z.string().optional());
export const registerSchema = z.object({
  email: z.email("Enter a valid email address"),
  username: z.string().min(3, "Username must be at least 3 characters").max(32),
  password: passwordSchema,
  confirmPassword: z.string().optional(),
  displayName: z.string().min(2, "Display name must be at least 2 characters").max(80),
  requestedPlan: z.enum(["free", "premium", "coach_pro"]).default("free"),
  billingDuration: z.enum(["monthly", "3_months", "6_months", "yearly"]).default("monthly"),
  subscriptionMessage: z.string().max(800).optional(),
}).refine((input) => !input.confirmPassword || input.password === input.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const profileSchema = z.object({
  email: z.email().optional(),
  username: z.string().min(3).max(32).optional(),
  displayName: z.string().min(2).optional(),
  dateOfBirth: z.string().optional(),
  biologicalSex: z.string().optional(),
  heightCm: z.coerce.number().positive().optional(),
  unitsPreference: z.string().optional(),
  timezone: z.string().optional(),
  trainingAgeYears: z.coerce.number().min(0).optional(),
  primaryGoal: z.string().optional(),
  experienceLevel: z.string().optional(),
  injuryNotes: z.string().optional(),
  availableDaysPerWeek: z.coerce.number().int().min(1).max(7).optional(),
  availableEquipment: z.array(z.string()).optional(),
  onboardingCompleted: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordSchema,
  confirmNewPassword: z.string().min(1, "Confirm new password is required"),
}).refine((input) => input.newPassword === input.confirmNewPassword, {
  message: "Passwords do not match",
  path: ["confirmNewPassword"],
}).refine((input) => input.currentPassword !== input.newPassword, {
  message: "New password cannot match current password",
  path: ["newPassword"],
});

export const athleticProfileOnboardingSchema = z.object({
  heightCm: z.coerce.number().positive("Height in cm is required"),
  currentWeightKg: z.coerce.number().positive("Current weight in kg is required"),
  primaryGoal: z.string().min(2, "Primary fitness goal is required"),
  experienceLevel: z.string().min(2, "Experience level is required"),
  availableDaysPerWeek: z.coerce.number().int().min(1).max(7),
  trainingAgeYears: z.coerce.number().min(0),
  biologicalSex: z.string().min(2, "Biological sex is required"),
  bodyFatPct: z.coerce.number().min(0).max(70).optional(),
  injuryNotes: optionalText,
  availableEquipment: z.array(z.string()).default([]),
  waistCm: z.coerce.number().positive().optional(),
  notes: optionalText,
});

export const bodyMetricSchema = z.object({
  recordedAt: z.string().optional(),
  weightKg: z.coerce.number().positive().optional(),
  bodyFatPct: z.coerce.number().min(0).max(70).optional(),
  leanMassKg: z.coerce.number().positive().optional(),
  waistCm: z.coerce.number().positive().optional(),
  notes: z.string().optional(),
  source: z.string().optional(),
});

export const foodSchema = z.object({
  name: z.string().min(2),
  brand: z.string().optional(),
  barcode: z.string().optional(),
  servingSizeG: z.coerce.number().positive().default(100),
  calories: z.coerce.number().min(0),
  proteinG: z.coerce.number().min(0),
  carbohydratesG: z.coerce.number().min(0),
  fatG: z.coerce.number().min(0),
  fiberG: z.coerce.number().min(0).optional(),
  sugarG: z.coerce.number().min(0).optional(),
  sodiumMg: z.coerce.number().min(0).optional(),
  notes: optionalText,
  mealCategory: optionalText,
  isVerified: z.boolean().optional(),
  isPublic: z.boolean().optional(),
  dataSource: z.string().optional(),
});

export const exerciseSchema = z.object({
  name: z.string().min(2),
  aliases: z.array(z.string()).default([]),
  primaryMuscle: z.string().min(2),
  secondaryMuscles: z.array(z.string()).default([]),
  equipment: z.string().min(2),
  movementPattern: z.string().min(2),
  isBilateral: z.boolean().default(true),
  forceType: z.string().min(2),
  demoVideoUrl: z.string().url().optional().or(z.literal("")),
  isPremium: z.boolean().default(false),
  isVerified: z.boolean().optional(),
  isPublic: z.boolean().optional(),
});

export const adminContentSchema = z.object({
  resource: z.enum(["food", "exercise"]),
  id: z.string().optional(),
  food: foodSchema.partial().optional(),
  exercise: exerciseSchema.partial().optional(),
});

export const targetSchema = z.object({
  effectiveDate: z.string(),
  caloriesTarget: z.coerce.number().positive(),
  proteinGTarget: z.coerce.number().positive(),
  carbsGTarget: z.coerce.number().positive(),
  fatGTarget: z.coerce.number().positive(),
  targetType: z.string().default("maintenance"),
});

export const nutritionLogSchema = z.object({
  logDate: z.string().min(1, "Meal date is required"),
  mealSlot: z.string().min(2),
  foodId: z.string().uuid(),
  quantityG: z.coerce.number().positive(),
  caloriesLogged: z.coerce.number().min(0).optional(),
  proteinLogged: z.coerce.number().min(0).optional(),
  carbsLogged: z.coerce.number().min(0).optional(),
  fatLogged: z.coerce.number().min(0).optional(),
  mealTime: optionalText,
  notes: optionalText,
});

export const nutritionLogUpdateSchema = nutritionLogSchema.partial();

export const startMesoSchema = z.object({
  templateId: z.string().uuid(),
  startDate: z.string().optional(),
  actionOnActive: z.enum(["pause", "complete", "cancel", "keep"]).optional(),
});

export const startSessionSchema = z.object({
  templateId: z.string().uuid().optional(),
  dayTemplateId: z.string().uuid().optional(),
  mesocycleWeek: z.coerce.number().int().optional(),
  sessionType: z.string().default("training"),
  title: optionalText,
  workoutType: optionalText,
  workoutDate: z.string().optional(),
  startTime: optionalText,
  notes: optionalText,
});

export const setSchema = z.object({
  exerciseId: z.string().uuid(),
  setNumber: z.coerce.number().int().positive(),
  repsCompleted: z.coerce.number().int().positive(),
  weightKg: z.coerce.number().min(0),
  bodyweightKg: z.coerce.number().min(0).optional(),
  rirActual: z.coerce.number().min(0).max(10).optional(),
  rpeActual: z.coerce.number().min(1).max(10).optional(),
  durationSeconds: z.coerce.number().int().min(0).optional(),
  restTakenSeconds: z.coerce.number().int().min(0).optional(),
  isWarmup: z.boolean().optional(),
  notes: optionalText,
});

export const completeSessionSchema = z.object({
  rpeOverall: z.coerce.number().min(1).max(10).optional(),
  notes: z.string().optional(),
});

export const standaloneWorkoutSchema = z.object({
  title: z.string().min(2, "Workout title is required"),
  workoutDate: z.string(),
  workoutType: z.enum(["strength", "hypertrophy", "cardio", "mobility", "recovery", "conditioning", "sport", "custom", "training"]),
  startTime: optionalText,
  notes: optionalText,
  status: z.enum(["in_progress", "completed"]).default("completed"),
  cardioActivity: optionalText,
  cardioDurationMinutes: z.coerce.number().positive().optional(),
  cardioDistanceKm: z.coerce.number().positive().optional(),
  cardioAverageHeartRate: z.coerce.number().positive().optional(),
  cardioCaloriesBurned: z.coerce.number().min(0).optional(),
  cardioIntensity: optionalText,
  sets: z.array(setSchema).default([]),
});

export const workoutSessionUpdateSchema = standaloneWorkoutSchema.partial().extend({
  status: z.enum(["in_progress", "completed", "archived", "cancelled"]).optional(),
  rpeOverall: z.coerce.number().min(1).max(10).optional(),
  durationSeconds: z.coerce.number().int().min(0).optional(),
});

export const mesocycleStatusSchema = z.object({
  status: z.enum(["active", "paused", "completed", "cancelled", "archived"]),
});

export const relationshipSchema = z.object({
  clientUserId: z.string().uuid(),
  clientConsent: z.boolean().default(true),
  accessNutrition: z.boolean().default(true),
  accessWorkouts: z.boolean().default(true),
  accessMetrics: z.boolean().default(true),
  planDurationLabel: optionalText,
  contractStartDate: z.string().optional(),
  contractEndDate: z.string().optional(),
});

export const coachNoteSchema = z.object({
  clientUserId: z.string().uuid(),
  content: z.string().min(2),
  isPrivate: z.boolean().default(true),
});

export const coachDietPlanSchema = z.object({
  clientUserId: z.string().uuid(),
  title: z.string().min(2).max(120),
  startDate: z.string(),
  endDate: z.string(),
  caloriesTarget: z.coerce.number().positive(),
  proteinGTarget: z.coerce.number().positive(),
  carbsGTarget: z.coerce.number().positive().optional(),
  fatGTarget: z.coerce.number().positive().optional(),
  completionThresholdPct: z.coerce.number().min(1).max(100).default(90),
  notes: optionalText,
  durationLabel: z.enum(["1 month", "3 months", "6 months", "custom"]).default("custom"),
});

const workoutTypeSchema = z.enum(["strength", "hypertrophy", "cardio", "mobility", "recovery", "conditioning", "sport", "custom"]);
const completionRuleSchema = z.enum(["exact_match", "minimum_sets", "minimum_duration", "minimum_distance", "manual_review"]);
const workoutPlanStatusSchema = z.enum(["assigned", "in_progress", "completed", "missed", "cancelled"]);

export const coachWorkoutPlanExerciseSchema = z.object({
  itemId: z.string().uuid().optional(),
  exerciseId: z.string().uuid().optional().nullable(),
  exerciseName: z.string().min(2),
  setsRequired: z.coerce.number().int().positive().default(1),
  repsMin: z.coerce.number().int().positive().optional(),
  repsMax: z.coerce.number().int().positive().optional(),
  repsTarget: z.coerce.number().int().positive().optional(),
  weightTargetKg: z.coerce.number().min(0).optional(),
  rirTarget: z.coerce.number().min(0).max(10).optional(),
  rpeTarget: z.coerce.number().min(1).max(10).optional(),
  restSecondsTarget: z.coerce.number().int().min(0).optional(),
  warmupAllowed: z.boolean().default(true),
  notes: optionalText,
});

export const coachWorkoutPlanCardioSchema = z.object({
  cardioId: z.string().uuid().optional(),
  activityType: z.string().min(2),
  durationTargetMinutes: z.coerce.number().positive(),
  distanceTargetKm: z.coerce.number().positive().optional(),
  intensityTarget: optionalText,
  caloriesBurnedTarget: z.coerce.number().min(0).optional(),
  averageHeartRateTarget: z.coerce.number().positive().optional(),
  setsOrRoundsTarget: z.coerce.number().int().positive().optional(),
  notes: optionalText,
});

const coachWorkoutPlanBaseSchema = z.object({
  clientUserId: z.string().uuid(),
  title: z.string().min(2).max(140),
  description: optionalText,
  assignedDate: z.string(),
  dueDate: z.string().optional().nullable(),
  workoutType: workoutTypeSchema,
  completionRule: completionRuleSchema.default("minimum_sets"),
  status: workoutPlanStatusSchema.default("assigned"),
  notes: optionalText,
  exercises: z.array(coachWorkoutPlanExerciseSchema).default([]),
  cardioItems: z.array(coachWorkoutPlanCardioSchema).default([]),
});

export const coachWorkoutPlanSchema = coachWorkoutPlanBaseSchema.refine((input) => {
  if (["strength", "hypertrophy", "conditioning", "sport", "custom"].includes(input.workoutType)) return input.exercises.length > 0;
  return input.cardioItems.length > 0 || input.exercises.length > 0;
}, {
  message: "Add at least one prescription item",
  path: ["exercises"],
});

export const coachWorkoutPlanUpdateSchema = coachWorkoutPlanBaseSchema.partial().extend({
  status: workoutPlanStatusSchema.optional(),
  exercises: z.array(coachWorkoutPlanExerciseSchema).optional(),
  cardioItems: z.array(coachWorkoutPlanCardioSchema).optional(),
});

export const assignedWorkoutCompleteSchema = standaloneWorkoutSchema.extend({
  sessionId: z.string().uuid().optional(),
  progressNotes: optionalText,
});

export const coachReportSchema = z.object({
  clientUserId: z.string().uuid(),
  title: z.string().min(2).max(140),
  reportType: z.string().min(2).default("progress"),
  summary: z.string().min(2),
  startDate: z.string(),
  endDate: z.string(),
  data: z.record(z.string(), z.unknown()).optional(),
});

export const coachReportUpdateSchema = coachReportSchema.partial();

export const subscriptionRequestSchema = z.object({
  requestedPlan: z.enum(["free", "premium", "coach_pro"]).default("premium"),
  billingDuration: z.enum(["monthly", "3_months", "6_months", "yearly"]).default("monthly"),
  userMessage: z.string().max(800).optional(),
});

export const adminSubscriptionRequestDecisionSchema = z.object({
  status: z.enum(["approved", "rejected", "cancelled"]),
  adminMessage: z.string().max(800).optional(),
});

export const approvalDecisionSchema = z.object({
  requestId: z.string().uuid(),
  status: z.enum(["approved", "denied"]),
  reviewNote: z.string().max(300).optional(),
});

export const adminCoachAssignmentSchema = z.object({
  coachUserId: z.string().uuid(),
  clientUserId: z.string().uuid(),
  status: z.string().default("active"),
  clientConsent: z.boolean().default(true),
  accessNutrition: z.boolean().default(true),
  accessWorkouts: z.boolean().default(true),
  accessMetrics: z.boolean().default(true),
  planDurationLabel: optionalText,
  contractStartDate: z.string().optional(),
  contractEndDate: z.string().optional(),
});

export const assignedTaskSchema = z.object({
  clientUserId: z.string().uuid(),
  taskType: z.enum(["exercise", "diet"]),
  title: z.string().min(2).max(120),
  description: z.string().max(1000).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
  startsAt: z.string().optional(),
  dueAt: z.string().optional(),
});

export const assignedTaskUpdateSchema = z.object({
  status: z.enum(["assigned", "in_progress", "completed", "archived"]).optional(),
  title: z.string().min(2).max(120).optional(),
  description: z.string().max(1000).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
  startsAt: z.string().optional(),
  dueAt: z.string().optional().nullable(),
});

export const adminUserCreateSchema = z.object({
  email: z.email(),
  username: z.string().min(3).max(32),
  password: passwordSchema,
  displayName: z.string().min(2).max(80),
  subscriptionPlanKey: z.string().default("free"),
  roleNames: z.array(z.string()).optional(),
  isActive: z.boolean().default(true),
  onboardingCompleted: z.boolean().default(true),
});

export const adminUserUpdateSchema = z.object({
  email: z.email().optional(),
  username: z.string().min(3).max(32).optional(),
  displayName: z.string().min(2).max(80).optional(),
  password: passwordSchema.optional(),
  subscriptionPlanKey: z.string().optional(),
  roleNames: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
});
