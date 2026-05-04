import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const tables = [
  "User", "Role", "Permission", "UserRole", "RolePermission", "AthleteProfile", "BodyMetric", "FoodItem", "NutritionTarget", "DailyNutritionLog",
  "Exercise", "MesocycleTemplate", "MesocycleWeek", "WorkoutDayTemplate", "TemplateExercise", "WorkoutSession", "SessionSet", "PersonalRecord",
  "UserMesocycle", "MuscleGroupVolume", "AlgorithmAdjustment", "CoachClientRelationship", "CoachNote",
];

export default function SchemaPage() {
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <Badge>Database architecture</Badge>
      <h1 className="mt-3 text-4xl font-black">Schema</h1>
      <p className="mt-3 max-w-3xl text-zinc-400">The full field-level model reference lives in docs/schema.md. This runtime page gives a quick map of the production tables behind the workflows.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((table) => <Card key={table} className="p-4 font-semibold">{table}</Card>)}
      </div>
    </AppShell>
  );
}
