import Link from "next/link";
import { Dumbbell } from "lucide-react";

export function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 font-display text-xl uppercase tracking-wide">
      <span className="bg-heat-orange grid h-9 w-9 -skew-x-6 place-items-center rounded-[4px] text-on-heat">
        <Dumbbell className="h-5 w-5" />
      </span>
      Iron Design
    </Link>
  );
}
