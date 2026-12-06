"use client";
import { useMemo } from "react";
import type { GoalData } from "@/lib/goals";
import { useStore } from "@/lib/store";

export function useGoalData(): GoalData {
  const habits = useStore((s) => s.habits);
  const habitLogs = useStore((s) => s.habitLogs);
  const checkins = useStore((s) => s.checkins);
  const pain = useStore((s) => s.pain);
  return useMemo(() => ({ habits, habitLogs, checkins, pain }), [habits, habitLogs, checkins, pain]);
}
