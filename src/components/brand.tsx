import Link from "next/link";
import { Dumbbell } from "lucide-react";

export function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 text-lg font-bold">
      <span className="grid h-9 w-9 place-items-center rounded-md bg-primary text-on-primary">
        <Dumbbell className="h-5 w-5" />
      </span>
      IronForge
    </Link>
  );
}
