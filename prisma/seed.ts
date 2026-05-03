import "dotenv/config";
import bcrypt from "bcryptjs";
import { addDays, subDays } from "date-fns";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const roles = [
  "free_user",
  "premium_user",
  "coach",
  "content_creator",
  "moderator",
  "admin",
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
    "nutrition:log_food",
    "nutrition:view_history",
    "nutrition:set_targets",
    "workout:access_basic",
    "workout:access_premium",
    "workout:log_session",
    "workout:view_analytics",
    "adaptive:access_engine",
    "coach:manage_clients",
    "coach:view_client_logs",
    "coach:assign_programs",
  ],
  content_creator: ["content:submit_food", "content:submit_exercise", "workout:create_template"],
  moderator: ["mod:approve_food", "mod:approve_exercise"],
  admin: permissionKeys,
};

const foods = [
  ["Chicken breast", "IronForge", 100, 165, 31, 0, 3.6],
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

async function main() {
  await prisma.coachNote.deleteMany();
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
  await prisma.userRole.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  const roleRecords = new Map<string, { roleId: number }>();
  for (const roleName of roles) {
    const role = await prisma.role.create({
      data: { roleName, description: `${roleName.replace("_", " ")} system role` },
    });
    roleRecords.set(roleName, role);
  }

  const permissionRecords = new Map<string, { permissionId: number }>();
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

  const passwordHash = await bcrypt.hash("password123", 12);
  const demoUsers = await Promise.all(
    [
      ["demo@ironforge.dev", "demo", "Demo Free Athlete", "free_user", "free"],
      ["premium@ironforge.dev", "premium", "Premium Powerbuilder", "premium_user", "premium"],
      ["coach@ironforge.dev", "coach", "Coach Morgan Steel", "coach", "premium"],
      ["admin@ironforge.dev", "admin", "Admin Forge", "admin", "premium"],
    ].map(([email, username, displayName, roleName, subscriptionStatus]) =>
      prisma.user.create({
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
        },
      }),
    ),
  );
  const [demo, premium, coach] = demoUsers;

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
    for (let weekNumber = 1; weekNumber <= durationWeeks; weekNumber++) {
      const week = await prisma.mesocycleWeek.create({
        data: {
          templateId: template.templateId,
          weekNumber,
          weekType: weekNumber === durationWeeks ? "deload" : "accumulation",
          volumeModifier: weekNumber === durationWeeks ? 0.65 : 0.9 + weekNumber * 0.05,
        },
      });
      for (let dayNumber = 1; dayNumber <= daysPerWeek; dayNumber++) {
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
      }
    }
    return template;
  }

  const hypertrophyTemplate = await makeTemplate("IronForge Upper/Lower Hypertrophy 6 Week", 6, 4, true);
  await makeTemplate("Beginner Full Body Strength 4 Week", 4, 3, false);

  for (const user of [demo, premium]) {
    await prisma.nutritionTarget.create({
      data: {
        userId: user.userId,
        effectiveDate: subDays(new Date(), 7),
        caloriesTarget: user.userId === premium.userId ? 2850 : 2300,
        proteinGTarget: user.userId === premium.userId ? 190 : 160,
        carbsGTarget: user.userId === premium.userId ? 330 : 245,
        fatGTarget: user.userId === premium.userId ? 80 : 70,
        targetType: "lean_gain",
      },
    });
    for (let index = 14; index >= 0; index--) {
      await prisma.bodyMetric.create({
        data: {
          userId: user.userId,
          recordedAt: subDays(new Date(), index * 2),
          weightKg: (user.userId === premium.userId ? 89 : 78) + (14 - index) * 0.08,
          bodyFatPct: user.userId === premium.userId ? 14.5 : 18.2,
          waistCm: user.userId === premium.userId ? 84 : 87,
          source: "demo",
        },
      });
    }
  }

  const seededFoods = await prisma.foodItem.findMany({ take: 8 });
  for (const food of seededFoods) {
    await prisma.dailyNutritionLog.create({
      data: {
        userId: premium.userId,
        logDate: new Date(new Date().toISOString().slice(0, 10)),
        mealSlot: food.name.includes("Whey") ? "post-workout" : "lunch",
        foodId: food.foodId,
        quantityG: food.servingSizeG,
        caloriesLogged: food.calories,
        proteinLogged: food.proteinG,
        carbsLogged: food.carbohydratesG,
        fatLogged: food.fatG,
      },
    });
  }

  const userMeso = await prisma.userMesocycle.create({
    data: {
      userId: premium.userId,
      templateId: hypertrophyTemplate.templateId,
      startDate: subDays(new Date(), 9),
      projectedEndDate: addDays(new Date(), 33),
      status: "active",
      currentWeek: 2,
      totalWeeks: 6,
    },
  });

  const dayTemplate = await prisma.workoutDayTemplate.findFirst({
    where: { week: { templateId: hypertrophyTemplate.templateId, weekNumber: 1 } },
    include: { templateExercises: { include: { exercise: true }, orderBy: { sortOrder: "asc" } } },
  });
  const session = await prisma.workoutSession.create({
    data: {
      userId: premium.userId,
      templateId: hypertrophyTemplate.templateId,
      dayTemplateId: dayTemplate!.dayTemplateId,
      mesocycleWeek: 1,
      status: "completed",
      startedAt: subDays(new Date(), 2),
      completedAt: subDays(new Date(), 2),
      durationSeconds: 4320,
      rpeOverall: 8,
      notes: "Strong pressing day.",
    },
  });
  for (const templateExercise of dayTemplate!.templateExercises.slice(0, 4)) {
    for (let setNumber = 1; setNumber <= 3; setNumber++) {
      const set = await prisma.sessionSet.create({
        data: {
          sessionId: session.sessionId,
          exerciseId: templateExercise.exerciseId,
          setNumber,
          repsCompleted: 8 + setNumber,
          weightKg: 40 + setNumber * 5 + templateExercise.sortOrder * 7,
          rirActual: 2,
          rpeActual: 8,
          restTakenSeconds: 130,
        },
      });
      if (setNumber === 3) {
        await prisma.personalRecord.upsert({
          where: {
            userId_exerciseId_prType: {
              userId: premium.userId,
              exerciseId: templateExercise.exerciseId,
              prType: "estimated_1rm",
            },
          },
          update: { value: set.weightKg * (1 + set.repsCompleted / 30), setId: set.setId },
          create: {
            userId: premium.userId,
            exerciseId: templateExercise.exerciseId,
            prType: "estimated_1rm",
            value: set.weightKg * (1 + set.repsCompleted / 30),
            setId: set.setId,
          },
        });
      }
    }
  }

  await prisma.muscleGroupVolume.createMany({
    data: [
      { userId: premium.userId, userMesoId: userMeso.userMesoId, muscleGroup: "chest", weekNumber: 1, plannedSets: 12, completedSets: 12, avgRir: 2, stimulusScore: 36, recommendedSetsNextWeek: 13 },
      { userId: premium.userId, userMesoId: userMeso.userMesoId, muscleGroup: "lats", weekNumber: 1, plannedSets: 10, completedSets: 9, avgRir: 3, stimulusScore: 18, recommendedSetsNextWeek: 11 },
      { userId: premium.userId, userMesoId: userMeso.userMesoId, muscleGroup: "quads", weekNumber: 1, plannedSets: 14, completedSets: 14, avgRir: 1.5, stimulusScore: 49, recommendedSetsNextWeek: 13 },
    ],
  });
  await prisma.algorithmAdjustment.create({
    data: {
      userId: premium.userId,
      sessionId: session.sessionId,
      exerciseId: byName.get("Barbell Bench Press")!.exerciseId,
      adjustmentType: "load_increase",
      oldValue: { averageRir: 3.5, targetRir: 2 },
      newValue: { loadChangePercent: 2.5 },
      reason: "Bench work moved faster than target RIR; add load next exposure.",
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
