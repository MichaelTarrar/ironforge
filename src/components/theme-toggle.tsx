"use client";

import { Moon, Sun } from "lucide-react";
import { themeStorageKey } from "@/lib/theme";
import { Button } from "./ui/button";

/** Both icons are rendered and CSS shows the right one, so the server and browser output always match. */
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch {
      // Storage can be blocked. The theme still changes for this page.
    }
  }

  return (
    <Button type="button" variant="ghost" size="icon" aria-label="Switch between light and dark theme" title="Switch between light and dark theme" onClick={toggle}>
      <Moon className="h-5 w-5 dark:hidden" />
      <Sun className="hidden h-5 w-5 dark:block" />
    </Button>
  );
}
