import "dotenv/config";
import bcrypt from "bcryptjs";
import { addDays, subDays } from "date-fns";
import { createPrismaClient } from "../src/lib/create-prisma-client";

const prisma = createPrismaClient();

const roles = [
  "free_user",
  "premium_user",
  "coach",
  "content_creator",
  "moderator",
  "admin",
];

const subscriptionPlans = [
  {
    planKey: "free",
    name: "Free Athlete",
    description: "Starter logging, basic workouts, and food submissions.",
    roleName: "free_user",
    tierRank: 0,
    monthlyPriceCents: 0,
    features: ["Nutrition logging", "Basic workout logging", "Community food and exercise submissions"],
  },
  {
    planKey: "premium",
    name: "Premium Athlete",
    description: "Full analytics, premium templates, and adaptive recommendations.",
    roleName: "premium_user",
    tierRank: 10,
    monthlyPriceCents: 1900,
    features: ["Macro targets", "Premium mesocycles", "Analytics", "Adaptive engine"],
  },
  {
    planKey: "coach_pro",
    name: "Coach Pro",
    description: "Premium athlete tooling plus consent-aware client management.",
    roleName: "coach",
    tierRank: 20,
    monthlyPriceCents: 4900,
    features: ["Client management", "Consent-gated client logs", "Program assignment", "Premium analytics"],
  },
  {
    planKey: "creator",
    name: "Content Creator",
    description: "Submit and maintain exercise and food database content.",
    roleName: "content_creator",
    tierRank: 30,
    monthlyPriceCents: 0,
    features: ["Food submissions", "Exercise submissions", "Template drafting"],
  },
  {
    planKey: "moderator",
    name: "Moderator",
    description: "Approve submitted foods and exercises.",
    roleName: "moderator",
    tierRank: 40,
    monthlyPriceCents: 0,
    features: ["Approve foods", "Approve exercises", "Content quality controls"],
  },
  {
    planKey: "admin_internal",
    name: "Admin Internal",
    description: "Internal operator plan with all administrative access.",
    roleName: "admin",
    tierRank: 100,
    monthlyPriceCents: 0,
    features: ["All permissions", "User administration", "Role assignment", "Food database management"],
  },
];

const permissionKeys = [
  "nutrition:log_food",
  "nutrition:view_history",
  "nutrition:set_targets",
  "workout:access_basic",
  "workout:access_premium",
  "workout:log_session",
  "workout:view_analytics",
  "workout:create_template",
  "adaptive:access_engine",
  "coach:manage_clients",
  "coach:view_client_logs",
  "coach:assign_programs",
  "content:submit_food",
  "content:submit_exercise",
  "mod:approve_food",
  "mod:approve_exercise",
  "admin:view_all_users",
  "admin:assign_roles",
  "admin:manage_food_db",
];

const rolePermissionMap: Record<string, string[]> = {
  free_user: [
    "nutrition:log_food",
    "nutrition:view_history",
    "workout:access_basic",
    "workout:log_session",
    "content:submit_food",
    "content:submit_exercise",
  ],
  premium_user: [
    "nutrition:log_food",
    "nutrition:view_history",
    "nutrition:set_targets",
    "workout:access_basic",
    "workout:access_premium",
    "workout:log_session",
    "workout:view_analytics",
    "adaptive:access_engine",
    "content:submit_food",
    "content:submit_exercise",
  ],
  coach: [
    "coach:manage_clients",
    "coach:view_client_logs",
    "coach:assign_programs",
  ],
  content_creator: ["content:submit_food", "content:submit_exercise", "workout:create_template"],
  moderator: ["mod:approve_food", "mod:approve_exercise"],
  admin: [
    "content:submit_food",
    "content:submit_exercise",
    "mod:approve_food",
    "mod:approve_exercise",
    "admin:view_all_users",
    "admin:assign_roles",
    "admin:manage_food_db",
  ],
};

const foods = [
  ["Chicken breast", "Iron Design", 100, 165, 31, 0, 3.6],
  ["Jasmine rice cooked", "Pantry", 100, 129, 2.7, 28, 0.3],
  ["Whey isolate vanilla", "Forge Fuel", 30, 110, 25, 1, 0.5],
  ["Greek yogurt 0%", "Dairy", 170, 100, 17, 6, 0],
  ["Rolled oats", "Pantry", 100, 389, 16.9, 66, 6.9],
  ["Whole egg", "Farm", 50, 72, 6.3, 0.4, 4.8],
  ["Egg whites", "Farm", 100, 52, 11, 0.7, 0.2],
  ["Banana", "Produce", 118, 105, 1.3, 27, 0.4],
  ["Blueberries", "Produce", 100, 57, 0.7, 14.5, 0.3],
  ["Peanut butter", "Pantry", 32, 190, 7, 7, 16],
  ["Salmon fillet", "Sea", 100, 208, 20, 0, 13],
  ["Lean ground beef 93%", "Butcher", 100, 172, 21, 0, 8],
  ["Sweet potato baked", "Produce", 100, 90, 2, 20.7, 0.2],
  ["Avocado", "Produce", 100, 160, 2, 8.5, 14.7],
  ["Olive oil", "Pantry", 14, 119, 0, 0, 14],
  ["Black beans cooked", "Pantry", 100, 132, 8.9, 23.7, 0.5],
  ["Cottage cheese low fat", "Dairy", 113, 90, 13, 5, 2.5],
  ["Tuna canned water", "Sea", 100, 116, 26, 0, 0.8],
  ["Protein bagel", "Bakery", 95, 250, 18, 38, 3],
  ["Almonds", "Pantry", 28, 164, 6, 6, 14],
  ["Turkey slices", "Deli", 100, 104, 17, 4, 2],
  ["Pasta cooked", "Pantry", 100, 158, 5.8, 30.9, 0.9],
];

const exercises = [
  ["Barbell Bench Press", "chest", "triceps,front delts", "barbell", "horizontal press"],
  ["Incline Dumbbell Press", "chest", "front delts,triceps", "dumbbell", "incline press"],
  ["Cable Fly", "chest", "front delts", "cable", "fly"],
  ["Back Squat", "quads", "glutes,adductors", "barbell", "squat"],
  ["Front Squat", "quads", "upper back,glutes", "barbell", "squat"],
  ["Romanian Deadlift", "hamstrings", "glutes,erectors", "barbell", "hinge"],
  ["Deadlift", "posterior chain", "hamstrings,glutes,back", "barbell", "hinge"],
  ["Leg Press", "quads", "glutes", "machine", "squat"],
  ["Lat Pulldown", "lats", "biceps,upper back", "cable", "vertical pull"],
  ["Pull Up", "lats", "biceps,upper back", "bodyweight", "vertical pull"],
  ["Chest Supported Row", "upper back", "lats,biceps", "machine", "horizontal pull"],
  ["Seated Cable Row", "upper back", "lats,biceps", "cable", "horizontal pull"],
  ["Overhead Press", "shoulders", "triceps,upper chest", "barbell", "vertical press"],
  ["Dumbbell Lateral Raise", "side delts", "traps", "dumbbell", "isolation"],
  ["Rear Delt Cable Fly", "rear delts", "upper back", "cable", "isolation"],
  ["Barbell Curl", "biceps", "forearms", "barbell", "curl"],
  ["Cable Triceps Pressdown", "triceps", "forearms", "cable", "extension"],
  ["Hack Squat", "quads", "glutes", "machine", "squat"],
  ["Lying Leg Curl", "hamstrings", "calves", "machine", "knee flexion"],
  ["Standing Calf Raise", "calves", "soleus", "machine", "plantar flexion"],
  ["Hip Thrust", "glutes", "hamstrings", "barbell", "hinge"],
  ["Machine Crunch", "abs", "hip flexors", "machine", "trunk flexion"],
];

// Every write is a network round trip, so independent rows are written in parallel.
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

async function main() {
  const demoPassword = process.env.DEMO_PASSWORD;
  if (!demoPassword) throw new Error("Set DEMO_PASSWORD before seeding: it becomes the password of the demo accounts");

  await prisma.assignedWorkoutCompletion.deleteMany();
  await prisma.coachWorkoutPlanExercise.deleteMany();
  await prisma.coachWorkoutPlanCardio.deleteMany();
  await prisma.coachWorkoutPlan.deleteMany();
  await prisma.coachReport.deleteMany();
  await prisma.dietPlanDayCompletion.deleteMany();
  await prisma.coachDietPlan.deleteMany();
  await prisma.coachNote.deleteMany();
  await prisma.coachAssignedTask.deleteMany();
  await prisma.subscriptionRequest.deleteMany();
  await prisma.subscriptionApprovalRequest.deleteMany();
  await prisma.coachClientRelationship.deleteMany();
  await prisma.algorithmAdjustment.deleteMany();
  await prisma.muscleGroupVolume.deleteMany();
  await prisma.personalRecord.deleteMany();
  await prisma.sessionSet.deleteMany();
  await prisma.workoutSession.deleteMany();
  await prisma.userMesocycle.deleteMany();
  await prisma.templateExercise.deleteMany();
  await prisma.workoutDayTemplate.deleteMany();
  await prisma.mesocycleWeek.deleteMany();
  await prisma.mesocycleTemplate.deleteMany();
  await prisma.exercise.deleteMany();
  await prisma.dailyNutritionLog.deleteMany();
  await prisma.nutritionTarget.deleteMany();
  await prisma.foodItem.deleteMany();
  await prisma.bodyMetric.deleteMany();
  await prisma.athleteProfile.deleteMany();
  await prisma.userSubscription.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  const roleRecords = new Map<string, { roleId: string }>();
  for (const roleName of roles) {
    const role = await prisma.role.create({
      data: { roleName, description: `${roleName.replace("_", " ")} system role` },
    });
    roleRecords.set(roleName, role);
  }

  const permissionRecords = new Map<string, { permissionId: string }>();
  for (const permissionKey of permissionKeys) {
    const [resource, action] = permissionKey.split(":");
    const permission = await prisma.permission.create({
      data: { permissionKey, resource, action, description: `${action} on ${resource}` },
    });
    permissionRecords.set(permissionKey, permission);
  }

  for (const [roleName, keys] of Object.entries(rolePermissionMap)) {
    await prisma.rolePermission.createMany({
      data: keys.map((key) => ({
        roleId: roleRecords.get(roleName)!.roleId,
        permissionId: permissionRecords.get(key)!.permissionId,
      })),
    });
  }

  const planRecords = new Map<string, { planId: string }>();
  for (const plan of subscriptionPlans) {
    const created = await prisma.subscriptionPlan.create({ data: plan });
    planRecords.set(plan.planKey, created);
  }

  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const demoUsers = await Promise.all(
    [
      ["demo@ironforge.dev", "demo", "Demo Free Athlete", "free_user", "free"],
      ["premium@ironforge.dev", "premium", "Premium Powerbuilder", "premium_user", "premium"],
      ["coach@ironforge.dev", "coach", "Coach Morgan Steel", "coach", "coach"],
      ["admin@ironforge.dev", "admin", "Admin Forge", "admin", "admin"],
    ].map(([email, username, displayName, roleName, subscriptionStatus]) => {
      const planKey =
        roleName === "admin" ? "admin_internal" : roleName === "coach" ? "coach_pro" : roleName === "premium_user" ? "premium" : "free";
      return prisma.user.create({
        data: {
          email,
          username,
          displayName,
          passwordHash,
          subscriptionStatus,
          onboardingCompleted: true,
          heightCm: username === "demo" ? 178 : 183,
          timezone: "Asia/Karachi",
          athleteProfile: {
            create: {
              trainingAgeYears: username === "demo" ? 1 : 5,
              primaryGoal: "hypertrophy",
              experienceLevel: username === "demo" ? "novice" : "advanced",
              availableDaysPerWeek: username === "demo" ? 3 : 5,
              availableEquipment: ["barbell", "dumbbell", "cable", "machine"],
            },
          },
          userRoles: { create: { roleId: roleRecords.get(roleName)!.roleId } },
          subscriptions: {
            create: {
              planId: planRecords.get(planKey)!.planId,
              status: "active",
              currentPeriodEnd: planKey === "free" ? null : addDays(new Date(), 365),
              source: "seed",
            },
          },
        },
      });
    }),
  );
  const [demo, premium, coach, admin] = demoUsers;

  await prisma.foodItem.createMany({
    data: foods.map(([name, brand, servingSizeG, calories, proteinG, carbohydratesG, fatG]) => ({
      name: String(name),
      brand: String(brand),
      servingSizeG: Number(servingSizeG),
      calories: Number(calories),
      proteinG: Number(proteinG),
      carbohydratesG: Number(carbohydratesG),
      fatG: Number(fatG),
      fiberG: 2,
      sugarG: 1,
      sodiumMg: 80,
      isVerified: true,
      isPublic: true,
      dataSource: "seed",
    })),
  });

  await prisma.exercise.createMany({
    data: exercises.map(([name, primaryMuscle, secondaryMuscles, equipment, movementPattern]) => ({
      name,
      aliases: [name.toLowerCase()],
      primaryMuscle,
      secondaryMuscles: secondaryMuscles.split(","),
      equipment,
      movementPattern,
      isBilateral: true,
      forceType: movementPattern.includes("pull") ? "pull" : "push",
      isPremium: false,
      isVerified: true,
      isPublic: true,
    })),
  });

  const exerciseRecords = await prisma.exercise.findMany();
  const byName = new Map(exerciseRecords.map((exercise) => [exercise.name, exercise]));

  async function makeTemplate(name: string, durationWeeks: number, daysPerWeek: number, premiumTemplate: boolean) {
    const template = await prisma.mesocycleTemplate.create({
      data: {
        name,
        description: premiumTemplate
          ? "A polished upper/lower hypertrophy block with progressive overload and RIR landmarks."
          : "A simple strength foundation plan for new lifters.",
        trainingGoal: premiumTemplate ? "hypertrophy" : "strength",
        durationWeeks,
        daysPerWeek,
        isPremium: premiumTemplate,
        isRpOfficial: premiumTemplate,
        createdBy: coach.userId,
      },
    });

    const upper = ["Barbell Bench Press", "Lat Pulldown", "Incline Dumbbell Press", "Seated Cable Row", "Dumbbell Lateral Raise"];
    const lower = ["Back Squat", "Romanian Deadlift", "Leg Press", "Lying Leg Curl", "Standing Calf Raise"];
    const full = ["Back Squat", "Barbell Bench Press", "Lat Pulldown", "Romanian Deadlift"];
    await Promise.all(range(1, durationWeeks).map(async (weekNumber) => {
      const week = await prisma.mesocycleWeek.create({
        data: {
          templateId: template.templateId,
          weekNumber,
          weekType: weekNumber === durationWeeks ? "deload" : "accumulation",
          volumeModifier: weekNumber === durationWeeks ? 0.65 : 0.9 + weekNumber * 0.05,
        },
      });
      await Promise.all(range(1, daysPerWeek).map(async (dayNumber) => {
        const day = await prisma.workoutDayTemplate.create({
          data: {
            weekId: week.weekId,
            dayNumber,
            dayLabel: premiumTemplate ? (dayNumber % 2 ? "Upper Forge" : "Lower Forge") : `Full Body ${dayNumber}`,
          },
        });
        const exerciseNames = premiumTemplate ? (dayNumber % 2 ? upper : lower) : full;
        await prisma.templateExercise.createMany({
          data: exerciseNames.map((exerciseName, index) => ({
            dayTemplateId: day.dayTemplateId,
            exerciseId: byName.get(exerciseName)!.exerciseId,
            sortOrder: index + 1,
            sets: premiumTemplate ? 3 + (weekNumber > 2 ? 1 : 0) : 3,
            repsMin: premiumTemplate ? 8 : 5,
            repsMax: premiumTemplate ? 12 : 8,
            rirTarget: weekNumber === durationWeeks ? 4 : Math.max(1, 4 - weekNumber),
            restSecondsMin: 90,
            restSecondsMax: 180,
            techniqueNotes: "Log honest RIR and keep reps smooth.",
          })),
        });
      }));
    }));
    return template;
  }

  const hypertrophyTemplate = await makeTemplate("Iron Design Upper/Lower Hypertrophy 6 Week", 6, 4, true);
  const beginnerTemplate = await makeTemplate("Beginner Full Body Strength 4 Week", 4, 3, false);
  const seededFoods = await prisma.foodItem.findMany({ orderBy: { name: "asc" } });

  await prisma.foodItem.create({
    data: {
      name: "Premium custom turkey chili",
      brand: "Home prep",
      servingSizeG: 300,
      calories: 420,
      proteinG: 42,
      carbohydratesG: 36,
      fatG: 12,
      fiberG: 8,
      sugarG: 6,
      sodiumMg: 620,
      notes: "Seeded custom food owned by the premium demo user.",
      isVerified: false,
      isPublic: false,
      dataSource: "user_custom",
      createdBy: premium.userId,
    },
  });

  async function seedAthleteDemo({
    user,
    template,
    baseWeight,
    targetCalories,
    proteinTarget,
    carbsTarget,
    fatTarget,
    currentWeek,
    trainingOffset,
  }: {
    user: typeof demo;
    template: typeof hypertrophyTemplate;
    baseWeight: number;
    targetCalories: number;
    proteinTarget: number;
    carbsTarget: number;
    fatTarget: number;
    currentWeek: number;
    trainingOffset: number;
  }) {
    await prisma.nutritionTarget.create({
      data: {
        userId: user.userId,
        effectiveDate: subDays(new Date(), 14),
        caloriesTarget: targetCalories,
        proteinGTarget: proteinTarget,
        carbsGTarget: carbsTarget,
        fatGTarget: fatTarget,
        targetType: targetCalories > 2500 ? "lean_gain" : "recomposition",
      },
    });

    await Promise.all(range(0, 20).map(async (index) => {
      await prisma.bodyMetric.create({
        data: {
          userId: user.userId,
          recordedAt: subDays(new Date(), index * 2),
          weightKg: Number((baseWeight + (20 - index) * 0.07 + Math.sin(index / 2) * 0.18).toFixed(2)),
          bodyFatPct: Number((baseWeight > 88 ? 14.2 : baseWeight > 82 ? 16.1 : 18.4).toFixed(1)),
          leanMassKg: Number((baseWeight * 0.82 + (20 - index) * 0.04).toFixed(2)),
          waistCm: Number((baseWeight > 88 ? 84 : baseWeight > 82 ? 82 : 87).toFixed(1)),
          notes: index % 5 === 0 ? "Morning fasted check-in" : null,
          source: "seed_demo",
        },
      });
    }));

    const todayMeals = [
      ["breakfast", "Greek yogurt 0%", 255],
      ["breakfast", "Blueberries", 120],
      ["lunch", "Chicken breast", 180],
      ["lunch", "Jasmine rice cooked", 260],
      ["pre-workout", "Banana", 118],
      ["post-workout", "Whey isolate vanilla", 30],
      ["dinner", baseWeight > 84 ? "Salmon fillet" : "Lean ground beef 93%", 160],
      ["dinner", "Sweet potato baked", 240],
      ["snack", "Almonds", 28],
    ] as const;

    await Promise.all(todayMeals.map(async ([mealSlot, foodName, quantityG]) => {
      const food = seededFoods.find((item) => item.name === foodName)!;
      const factor = quantityG / food.servingSizeG;
      await prisma.dailyNutritionLog.create({
        data: {
          userId: user.userId,
          logDate: new Date(new Date().toISOString().slice(0, 10)),
          mealSlot,
          foodId: food.foodId,
          quantityG,
          caloriesLogged: Number((food.calories * factor).toFixed(1)),
          proteinLogged: Number((food.proteinG * factor).toFixed(1)),
          carbsLogged: Number((food.carbohydratesG * factor).toFixed(1)),
          fatLogged: Number((food.fatG * factor).toFixed(1)),
          mealTime: mealSlot === "breakfast" ? "08:00" : mealSlot === "lunch" ? "13:00" : mealSlot === "dinner" ? "20:00" : undefined,
          notes: mealSlot === "post-workout" ? "Post-workout protein feeding" : undefined,
        },
      });
    }));

    await Promise.all(range(1, 6).map(async (day) => {
      const food = seededFoods[(day + trainingOffset) % seededFoods.length];
      await prisma.dailyNutritionLog.create({
        data: {
          userId: user.userId,
          logDate: subDays(new Date(new Date().toISOString().slice(0, 10)), day),
          mealSlot: "history",
          foodId: food.foodId,
          quantityG: food.servingSizeG * 2,
          caloriesLogged: food.calories * 2,
          proteinLogged: food.proteinG * 2,
          carbsLogged: food.carbohydratesG * 2,
          fatLogged: food.fatG * 2,
        },
      });
    }));

    const userMeso = await prisma.userMesocycle.create({
      data: {
        userId: user.userId,
        templateId: template.templateId,
        startDate: subDays(new Date(), 7 + trainingOffset),
        projectedEndDate: addDays(new Date(), template.durationWeeks * 7 - 7),
        status: "active",
        currentWeek,
        totalWeeks: template.durationWeeks,
      },
    });

    const dayTemplates = await prisma.workoutDayTemplate.findMany({
      where: { week: { templateId: template.templateId, weekNumber: 1 } },
      include: { templateExercises: { include: { exercise: true }, orderBy: { sortOrder: "asc" } } },
      orderBy: { dayNumber: "asc" },
      take: 3,
    });

    for (const [sessionIndex, dayTemplate] of dayTemplates.entries()) {
      const startedAt = subDays(new Date(), 5 - sessionIndex + trainingOffset);
      const session = await prisma.workoutSession.create({
        data: {
          userId: user.userId,
          templateId: template.templateId,
          dayTemplateId: dayTemplate.dayTemplateId,
          mesocycleWeek: currentWeek,
          status: "completed",
          startedAt,
          completedAt: new Date(startedAt.getTime() + (58 + sessionIndex * 7) * 60_000),
          durationSeconds: (58 + sessionIndex * 7) * 60,
          rpeOverall: 7 + sessionIndex * 0.5,
          notes: `${dayTemplate.dayLabel} completed with seed demo volume.`,
        },
      });

      await Promise.all(dayTemplate.templateExercises.slice(0, 5).map(async (templateExercise) => {
        for (let setNumber = 1; setNumber <= Math.min(4, templateExercise.sets); setNumber++) {
          const weightKg = Number((32 + templateExercise.sortOrder * 8 + setNumber * 3 + trainingOffset * 2 + sessionIndex * 2).toFixed(1));
          const repsCompleted = templateExercise.repsMin + setNumber + sessionIndex;
          const set = await prisma.sessionSet.create({
            data: {
              sessionId: session.sessionId,
              exerciseId: templateExercise.exerciseId,
              setNumber,
              repsCompleted,
              weightKg,
              rirActual: Math.max(1, templateExercise.rirTarget + (sessionIndex === 0 ? 1 : 0) - setNumber * 0.25),
              rpeActual: Math.min(9.5, 6.5 + setNumber * 0.6),
              restTakenSeconds: 95 + setNumber * 18,
            },
          });

          if (setNumber === Math.min(4, templateExercise.sets)) {
            const value = Number((set.weightKg * (1 + set.repsCompleted / 30)).toFixed(2));
            await prisma.personalRecord.upsert({
              where: {
                userId_exerciseId_prType: {
                  userId: user.userId,
                  exerciseId: templateExercise.exerciseId,
                  prType: "estimated_1rm",
                },
              },
              update: { value, setId: set.setId, achievedAt: set.loggedAt },
              create: {
                userId: user.userId,
                exerciseId: templateExercise.exerciseId,
                prType: "estimated_1rm",
                value,
                setId: set.setId,
                achievedAt: set.loggedAt,
              },
            });
          }
        }
      }));

      await prisma.algorithmAdjustment.create({
        data: {
          userId: user.userId,
          sessionId: session.sessionId,
          exerciseId: dayTemplate.templateExercises[0]!.exerciseId,
          adjustmentType: sessionIndex === 0 ? "load_increase" : sessionIndex === 1 ? "maintain" : "set_reduction",
          oldValue: { averageRir: sessionIndex === 0 ? 3.2 : sessionIndex === 1 ? 2.1 : 0.8, targetRir: 2 },
          newValue: { loadChangePercent: sessionIndex === 0 ? 2.5 : 0, setChange: sessionIndex === 2 ? -1 : 0 },
          reason:
            sessionIndex === 0
              ? "Top sets moved above target RIR; increase load next exposure."
              : sessionIndex === 1
                ? "Execution matched the target zone; hold progression."
                : "Fatigue exceeded target RIR; pull one set next week.",
        },
      });
    }

    const muscles = ["chest", "lats", "quads", "hamstrings", "side delts", "upper back"];
    await prisma.muscleGroupVolume.createMany({
      data: muscles.map((muscleGroup, index) => ({
        userId: user.userId,
        userMesoId: userMeso.userMesoId,
        muscleGroup,
        weekNumber: currentWeek,
        plannedSets: 8 + index,
        completedSets: 7 + index + (trainingOffset % 2),
        avgRir: Number((1.4 + index * 0.25).toFixed(1)),
        stimulusScore: Number(((7 + index) * (3.4 - index * 0.12)).toFixed(1)),
        recommendedSetsNextWeek: 8 + index + (index % 2 === 0 ? 1 : 0),
      })),
    });
  }

  await seedAthleteDemo({ user: demo, template: beginnerTemplate, baseWeight: 78, targetCalories: 2300, proteinTarget: 160, carbsTarget: 245, fatTarget: 70, currentWeek: 2, trainingOffset: 0 });
  await seedAthleteDemo({ user: premium, template: hypertrophyTemplate, baseWeight: 89, targetCalories: 2850, proteinTarget: 190, carbsTarget: 330, fatTarget: 80, currentWeek: 3, trainingOffset: 1 });

  await prisma.userMesocycle.create({
    data: {
      userId: premium.userId,
      templateId: beginnerTemplate.templateId,
      startDate: subDays(new Date(), 90),
      projectedEndDate: subDays(new Date(), 62),
      actualEndDate: subDays(new Date(), 62),
      status: "completed",
      currentWeek: 4,
      totalWeeks: beginnerTemplate.durationWeeks,
    },
  });
  await prisma.userMesocycle.create({
    data: {
      userId: premium.userId,
      templateId: hypertrophyTemplate.templateId,
      startDate: subDays(new Date(), 45),
      projectedEndDate: subDays(new Date(), 3),
      status: "paused",
      currentWeek: 2,
      totalWeeks: hypertrophyTemplate.durationWeeks,
    },
  });

  const standalone = await prisma.workoutSession.create({
    data: {
      userId: premium.userId,
      title: "Standalone Pull Strength",
      workoutType: "strength",
      workoutDate: subDays(new Date(), 2),
      startTime: "18:30",
      sessionType: "standalone",
      status: "completed",
      startedAt: subDays(new Date(), 2),
      completedAt: subDays(new Date(), 2),
      notes: "Seeded standalone workout outside the active mesocycle.",
    },
  });
  await prisma.sessionSet.createMany({
    data: [
      { sessionId: standalone.sessionId, exerciseId: byName.get("Deadlift")!.exerciseId, setNumber: 1, repsCompleted: 5, weightKg: 150, rirActual: 2, rpeActual: 8, restTakenSeconds: 180 },
      { sessionId: standalone.sessionId, exerciseId: byName.get("Deadlift")!.exerciseId, setNumber: 2, repsCompleted: 5, weightKg: 155, rirActual: 1.5, rpeActual: 8.5, restTakenSeconds: 210 },
      { sessionId: standalone.sessionId, exerciseId: byName.get("Chest Supported Row")!.exerciseId, setNumber: 3, repsCompleted: 10, weightKg: 70, rirActual: 2, rpeActual: 8, restTakenSeconds: 120 },
    ],
  });
  await prisma.workoutSession.create({
    data: {
      userId: premium.userId,
      title: "Zone 2 Bike",
      workoutType: "cardio",
      workoutDate: subDays(new Date(), 1),
      startTime: "07:15",
      sessionType: "standalone",
      status: "completed",
      startedAt: subDays(new Date(), 1),
      completedAt: subDays(new Date(), 1),
      cardioActivity: "cycling",
      cardioDurationMinutes: 35,
      cardioDistanceKm: 15.2,
      cardioAverageHeartRate: 136,
      cardioCaloriesBurned: 310,
      cardioIntensity: "easy",
      notes: "Seeded standalone cardio session.",
    },
  });

  await prisma.coachClientRelationship.create({
    data: {
      coachUserId: coach.userId,
      clientUserId: premium.userId,
      status: "active",
      clientConsent: true,
      accessNutrition: true,
      accessWorkouts: true,
      accessMetrics: true,
      planDurationLabel: "3 months",
      contractStartDate: subDays(new Date(), 14),
      contractEndDate: addDays(new Date(), 76),
    },
  });
  await prisma.coachClientRelationship.create({
    data: {
      coachUserId: coach.userId,
      clientUserId: demo.userId,
      status: "active",
      clientConsent: true,
      accessNutrition: true,
      accessWorkouts: true,
      accessMetrics: false,
    },
  });
  const premiumDietPlan = await prisma.coachDietPlan.create({
    data: {
      coachUserId: coach.userId,
      clientUserId: premium.userId,
      title: "Lean Gain Compliance Plan",
      startDate: subDays(new Date(), 7),
      endDate: addDays(new Date(), 83),
      caloriesTarget: 1800,
      proteinGTarget: 160,
      carbsGTarget: 240,
      fatGTarget: 60,
      completionThresholdPct: 90,
      durationLabel: "3 months",
      notes: "Complete only after logged food reaches the calorie and protein threshold.",
    },
  });
  await prisma.coachWorkoutPlan.create({
    data: {
      coachUserId: coach.userId,
      clientUserId: premium.userId,
      title: "Trackable Bench Prescription",
      description: "Bench press assignment that completes automatically when the client logs the prescribed sets and reps.",
      assignedDate: new Date(new Date().toISOString().slice(0, 10)),
      dueDate: addDays(new Date(new Date().toISOString().slice(0, 10)), 3),
      workoutType: "strength",
      completionRule: "exact_match",
      status: "assigned",
      notes: "Warmups are allowed, but three working sets must meet the target.",
      exercises: {
        create: {
          exerciseId: byName.get("Barbell Bench Press")!.exerciseId,
          exerciseName: "Barbell Bench Press",
          setsRequired: 3,
          repsMin: 8,
          repsMax: 10,
          repsTarget: 8,
          weightTargetKg: 80,
          rirTarget: 2,
          rpeTarget: 8,
          restSecondsTarget: 150,
          warmupAllowed: true,
          notes: "Three working sets at or above 8 reps.",
        },
      },
    },
  });
  await prisma.coachWorkoutPlan.create({
    data: {
      coachUserId: coach.userId,
      clientUserId: premium.userId,
      title: "Easy Run Recovery",
      description: "Cardio assignment that completes at 30 minutes or more.",
      assignedDate: new Date(new Date().toISOString().slice(0, 10)),
      dueDate: addDays(new Date(new Date().toISOString().slice(0, 10)), 5),
      workoutType: "cardio",
      completionRule: "minimum_duration",
      status: "assigned",
      cardioItems: {
        create: {
          activityType: "running",
          durationTargetMinutes: 30,
          distanceTargetKm: 3,
          intensityTarget: "easy",
          notes: "Keep it conversational.",
        },
      },
    },
  });
  const today = new Date(new Date().toISOString().slice(0, 10));
  const premiumToday = await prisma.dailyNutritionLog.aggregate({
    where: { userId: premium.userId, logDate: today },
    _sum: { caloriesLogged: true, proteinLogged: true, carbsLogged: true, fatLogged: true },
  });
  await prisma.dietPlanDayCompletion.create({
    data: {
      planId: premiumDietPlan.planId,
      clientUserId: premium.userId,
      logDate: today,
      caloriesLogged: premiumToday._sum.caloriesLogged ?? 0,
      proteinLogged: premiumToday._sum.proteinLogged ?? 0,
      carbsLogged: premiumToday._sum.carbsLogged ?? 0,
      fatLogged: premiumToday._sum.fatLogged ?? 0,
      thresholdMet: true,
      markedComplete: true,
      completedAt: new Date(),
    },
  });
  await prisma.coachNote.create({
    data: {
      coachUserId: coach.userId,
      clientUserId: premium.userId,
      content: "Keep chest volume stable; recovery markers look strong.",
      isPrivate: true,
    },
  });
  await prisma.coachNote.create({
    data: {
      coachUserId: coach.userId,
      clientUserId: demo.userId,
      content: "Free athlete is cleared for basic full-body progression; metric access is intentionally withheld.",
      isPrivate: false,
    },
  });
  await prisma.coachReport.create({
    data: {
      coachUserId: coach.userId,
      clientUserId: premium.userId,
      title: "Seeded Weekly Progress Report",
      reportType: "weekly_progress",
      summary: "Nutrition compliance is strong, training volume is trending up, and the next focus is bench prescription completion.",
      startDate: subDays(new Date(new Date().toISOString().slice(0, 10)), 7),
      endDate: new Date(new Date().toISOString().slice(0, 10)),
      data: {
        nutritionCompliancePct: 96,
        workoutPlansAssigned: 2,
        notes: "Demo report for View/Edit QA.",
      },
    },
  });
  await prisma.subscriptionRequest.create({
    data: {
      userId: demo.userId,
      requestedPlan: "premium",
      billingDuration: "monthly",
      status: "pending",
      userMessage: "Seeded request so admins can approve or reject a premium upgrade.",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
