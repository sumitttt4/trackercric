import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...c: ClassValue[]) => twMerge(clsx(c));
export const SPRING = { type: "spring", stiffness: 380, damping: 30 } as const;
