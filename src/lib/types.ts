export const STATUS_OPTIONS = [
  "Yet to start",
  "Started",
  "In Progress",
  "Stuck",
  "Cancelled",
  "Done",
] as const;

export type TaskStatus = (typeof STATUS_OPTIONS)[number];

export const ACTIVE_STATUSES: TaskStatus[] = STATUS_OPTIONS.filter(
  (s) => s !== "Done" && s !== "Cancelled",
) as TaskStatus[];

export interface Task {
  id: number;
  task_name: string;
  owner_username: string;
  deadline: string; // YYYY-MM-DD
  status: TaskStatus;
  completion_note: string | null;
  created_at: string;
  updated_at: string;
  last_reminded_at: string | null;
}

export function normalizeStatus(input: string): TaskStatus | null {
  const cleaned = input.trim().toLowerCase();
  const match = STATUS_OPTIONS.find((s) => s.toLowerCase() === cleaned);
  return match ?? null;
}

export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@/, "");
}
