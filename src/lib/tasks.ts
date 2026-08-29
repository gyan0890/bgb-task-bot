import { getSupabaseAdmin } from "./supabase";
import { ACTIVE_STATUSES, Task, TaskStatus } from "./types";

export async function createTask(input: {
  task_name: string;
  owner_username: string;
  deadline: string;
}): Promise<Task> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      task_name: input.task_name,
      owner_username: input.owner_username,
      deadline: input.deadline,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Task;
}

export async function listActiveTasks(): Promise<Task[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .in("status", ACTIVE_STATUSES)
    .order("deadline", { ascending: true });

  if (error) throw new Error(error.message);
  return data as Task[];
}

export async function listAllTasks(): Promise<Task[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data as Task[];
}

export async function getTask(id: number): Promise<Task | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("tasks").select("*").eq("id", id).maybeSingle();

  if (error) throw new Error(error.message);
  return data as Task | null;
}

export async function updateStatus(id: number, status: TaskStatus): Promise<Task> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tasks")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Task;
}

export async function markDone(id: number, completionNote: string): Promise<Task> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tasks")
    .update({ status: "Done", completion_note: completionNote })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Task;
}

export async function touchLastReminded(id: number): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("tasks")
    .update({ last_reminded_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw new Error(error.message);
}
