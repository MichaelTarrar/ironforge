# Schema Reference

All domain IDs use UUIDs except system `Role` and `Permission`, which use autoincrement integers. Dates use PostgreSQL timestamp/date columns through Prisma.

| Model | Purpose | Key Fields | Relations / Indexes |
| --- | --- | --- | --- |
| User | Account, subscription, onboarding, units, identity | userId, email, username, passwordHash, displayName, biologicalSex, heightCm, subscriptionStatus, onboardingCompleted, isActive | unique email/username; owns profile, roles, logs, metrics, sessions, PRs, mesocycles |
| Role | RBAC role catalog | roleId, roleName, description, isSystemRole | unique roleName; UserRole, RolePermission |
| Permission | Atomic permissions | permissionId, permissionKey, resource, action | unique permissionKey; RolePermission |
| SubscriptionPlan | Plan catalog and plan-to-role hierarchy | planId, planKey, name, roleName, tierRank, monthlyPriceCents, features, isActive | unique planKey; UserSubscription |
| UserSubscription | Active and historical user plan records | subscriptionId, userId, planId, status, startedAt, currentPeriodEnd, canceledAt, source | index userId+status and planId |
| UserRole | User-role assignment | userId, roleId, assignedBy, assignedAt, expiresAt | PK userId+roleId; index userId |
| RolePermission | Role-permission mapping | roleId, permissionId | PK roleId+permissionId |
| AthleteProfile | Training profile created at registration | profileId, userId, trainingAgeYears, primaryGoal, experienceLevel, injuryNotes, availableDaysPerWeek, availableEquipment | unique userId |
| BodyMetric | Bodyweight/composition tracking | metricId, userId, recordedAt, weightKg, bodyFatPct, leanMassKg, waistCm, source | unique userId+recordedAt; index userId+recordedAt |
| FoodItem | Food database | foodId, name, brand, barcode, servingSizeG, calories, proteinG, carbohydratesG, fatG, verified/public flags | unique barcode; index name; createdBy user |
| NutritionTarget | Daily macro goals | targetId, userId, effectiveDate, caloriesTarget, proteinGTarget, carbsGTarget, fatGTarget, targetType | unique userId+effectiveDate |
| DailyNutritionLog | Frozen macro meal entries | logId, userId, logDate, mealSlot, foodId, quantityG, caloriesLogged, proteinLogged, carbsLogged, fatLogged | index userId+logDate and foodId |
| Exercise | Exercise library | exerciseId, name, aliases, primaryMuscle, secondaryMuscles, equipment, movementPattern, forceType, isPremium | connects templates, sets, PRs |
| MesocycleTemplate | Program template | templateId, name, trainingGoal, durationWeeks, daysPerWeek, isPremium, isPublic, isRpOfficial, version | weeks, sessions, user mesocycles |
| MesocycleWeek | Week inside template | weekId, templateId, weekNumber, weekType, volumeModifier | unique templateId+weekNumber |
| WorkoutDayTemplate | Day inside week | dayTemplateId, weekId, dayNumber, dayLabel | unique weekId+dayNumber |
| TemplateExercise | Exercise prescription | templateExerciseId, dayTemplateId, exerciseId, sortOrder, sets, repsMin, repsMax, rirTarget, restSecondsMin/max | links day template to exercise |
| WorkoutSession | User workout instance | sessionId, userId, templateId, dayTemplateId, mesocycleWeek, status, startedAt, completedAt, durationSeconds, rpeOverall | index userId+startedAt |
| SessionSet | Logged working/warmup set | setId, sessionId, exerciseId, setNumber, repsCompleted, weightKg, bodyweightKg, rirActual, rpeActual, restTakenSeconds | index sessionId |
| PersonalRecord | Best values by exercise/type | prId, userId, exerciseId, prType, value, setId, achievedAt | unique userId+exerciseId+prType; index userId+exerciseId |
| UserMesocycle | Active/archive user block | userMesoId, userId, templateId, startDate, projectedEndDate, actualEndDate, status, currentWeek, totalWeeks | owns MuscleGroupVolume |
| MuscleGroupVolume | Weekly muscle volume tracking | volumeId, userId, userMesoId, muscleGroup, weekNumber, plannedSets, completedSets, avgRir, stimulusScore, recommendedSetsNextWeek | unique userId+userMesoId+muscleGroup+weekNumber; index userId+userMesoId+weekNumber |
| AlgorithmAdjustment | Adaptive recommendation record | adjustmentId, userId, sessionId, exerciseId, adjustmentType, oldValue, newValue, reason, appliedAt | created on workout completion |
| CoachClientRelationship | Consent-aware coach access | relationshipId, coachUserId, clientUserId, status, clientConsent, accessNutrition, accessWorkouts, accessMetrics | unique coachUserId+clientUserId; index coachUserId+status |
| CoachNote | Coach notes for clients | noteId, coachUserId, clientUserId, content, isPrivate, createdAt | links coach and client users |
