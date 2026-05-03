import { z } from "zod";

export const registerSchema = z.object({
  email: z.email(),
  username: z.string().min(3).max(32),
  password: z.string().min(8),
  displayName: z.string().min(2).max(80),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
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
});

export const startMesoSchema = z.object({
  templateId: z.string().uuid(),
  startDate: z.string().optional(),
});

export const startSessionSchema = z.object({
  templateId: z.string().uuid().optional(),
  dayTemplateId: z.string().uuid().optional(),
  mesocycleWeek: z.coerce.number().int().optional(),
  sessionType: z.string().default("training"),
});

export const setSchema = z.object({
  exerciseId: z.string().uuid(),
  setNumber: z.coerce.number().int().positive(),
  repsCompleted: z.coerce.number().int().positive(),
  weightKg: z.coerce.number().min(0),
  bodyweightKg: z.coerce.number().min(0).optional(),
  rirActual: z.coerce.number().min(0).max(10).optional(),
  rpeActual: z.coerce.number().min(1).max(10).optional(),
  restTakenSeconds: z.coerce.number().int().min(0).optional(),
  isWarmup: z.boolean().optional(),
});

export const completeSessionSchema = z.object({
  rpeOverall: z.coerce.number().min(1).max(10).optional(),
  notes: z.string().optional(),
});

export const relationshipSchema = z.object({
  clientUserId: z.string().uuid(),
  clientConsent: z.boolean().default(true),
  accessNutrition: z.boolean().default(true),
  accessWorkouts: z.boolean().default(true),
  accessMetrics: z.boolean().default(true),
});

export const coachNoteSchema = z.object({
  clientUserId: z.string().uuid(),
  content: z.string().min(2),
  isPrivate: z.boolean().default(true),
});

export const subscriptionRequestSchema = z.object({
  planKey: z.string().default("premium"),
  cardName: z.string().min(2).max(80),
  cardNumber: z.string().regex(/^[0-9 ]{12,23}$/),
  cardBrand: z.string().max(32).optional(),
  expiry: z.string().min(4).max(9),
  cvc: z.string().regex(/^[0-9]{3,4}$/),
  billingEmail: z.email().optional(),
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
  password: z.string().min(8),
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
  password: z.string().min(8).optional(),
  subscriptionPlanKey: z.string().optional(),
  roleNames: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
});
