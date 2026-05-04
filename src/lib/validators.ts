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
const optionalEmail = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.email("Enter a valid email address").optional(),
);
const optionalTrimmedText = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().optional(),
);
const cardDigits = z.preprocess(
  (value) => (typeof value === "string" ? value.replace(/\D/g, "") : value),
  z.string().optional(),
);

function hasValidExpiry(value?: string) {
  const match = value?.trim().match(/^(\d{1,2})\s*[/-]?\s*(\d{2}|\d{4})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = Number(match[2].length === 2 ? `20${match[2]}` : match[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const expiresAt = new Date(year, month, 0, 23, 59, 59, 999);
  return expiresAt >= now;
}

export const registerSchema = z.object({
  email: z.email("Enter a valid email address"),
  username: z.string().min(3, "Username must be at least 3 characters").max(32),
  password: passwordSchema,
  confirmPassword: z.string().optional(),
  displayName: z.string().min(2, "Display name must be at least 2 characters").max(80),
}).refine((input) => !input.confirmPassword || input.password === input.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const profileSchema = z.object({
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
  logDate: z.string(),
  mealSlot: z.string().min(2),
  foodId: z.string().uuid(),
  quantityG: z.coerce.number().positive(),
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

export const subscriptionRequestSchema = z.object({
  planKey: z.string().trim().min(1).default("premium"),
  paymentMethod: z.enum(["card", "paypal", "bank_transfer"]).default("card"),
  cardName: z.string().trim().min(2, "Name on payment method is required").max(80),
  cardNumber: cardDigits,
  cardBrand: optionalTrimmedText,
  expiry: optionalTrimmedText,
  cvc: cardDigits,
  billingEmail: optionalEmail,
}).superRefine((input, context) => {
  if (input.paymentMethod !== "card") {
    if (!input.billingEmail) {
      context.addIssue({
        code: "custom",
        message: "Billing email is required for this payment option",
        path: ["billingEmail"],
      });
    }
    return;
  }

  if (!/^\d{12,19}$/.test(input.cardNumber ?? "")) {
    context.addIssue({
      code: "custom",
      message: "Enter a valid card number",
      path: ["cardNumber"],
    });
  }
  if (!hasValidExpiry(input.expiry)) {
    context.addIssue({
      code: "custom",
      message: "Enter a valid future expiry date",
      path: ["expiry"],
    });
  }
  if (!/^\d{3,4}$/.test(input.cvc ?? "")) {
    context.addIssue({
      code: "custom",
      message: "Enter a valid CVC",
      path: ["cvc"],
    });
  }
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
