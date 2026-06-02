"use server";

import { revalidatePath } from "next/cache";
import { getTasks, addTask, updateTask, deleteTask } from "../lib/db";

export async function getTasksAction() {
  try {
    return { success: true, tasks: await getTasks() };
  } catch (error) {
    return { success: false, error: error.message || "Failed to load tasks." };
  }
}

export async function createTaskAction(taskData) {
  try {
    const newTask = await addTask(taskData);
    revalidatePath("/");
    return { success: true, task: newTask };
  } catch (error) {
    return { success: false, error: error.message || "Failed to create task." };
  }
}

export async function updateTaskAction(id, updatedFields) {
  try {
    const updated = await updateTask(id, updatedFields);
    if (!updated) {
      return { success: false, error: "Task not found." };
    }
    revalidatePath("/");
    return { success: true, task: updated };
  } catch (error) {
    return { success: false, error: error.message || "Failed to update task." };
  }
}

export async function deleteTaskAction(id) {
  try {
    const success = await deleteTask(id);
    if (!success) {
      return { success: false, error: "Task not found." };
    }
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message || "Failed to delete task." };
  }
}
