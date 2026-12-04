import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Class-name merge helper following shadcn/ui convention.
 * Uses clsx (MIT) and tailwind-merge (MIT).
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
