import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE_PATH = path.join(DATA_DIR, "tasks.json");

// Ensure the directory and file exist
function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(FILE_PATH)) {
    fs.writeFileSync(FILE_PATH, JSON.stringify([], null, 2), "utf8");
  }
}

export async function getTasks() {
  ensureDataFile();
  try {
    const data = fs.readFileSync(FILE_PATH, "utf8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading tasks file:", error);
    return [];
  }
}

export async function saveTasks(tasks) {
  ensureDataFile();
  try {
    fs.writeFileSync(FILE_PATH, JSON.stringify(tasks, null, 2), "utf8");
    return true;
  } catch (error) {
    console.error("Error writing tasks file:", error);
    return false;
  }
}

export async function addTask(taskData) {
  const tasks = await getTasks();
  const newTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    title: taskData.title || "Untitled Task",
    description: taskData.description || "",
    status: taskData.status || "todo",
    priority: taskData.priority || "medium",
    category: taskData.category || "General",
    dueDate: taskData.dueDate || new Date().toISOString().split("T")[0],
    createdAt: new Date().toISOString(),
  };
  tasks.push(newTask);
  await saveTasks(tasks);
  return newTask;
}

export async function updateTask(id, updatedFields) {
  const tasks = await getTasks();
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  tasks[index] = {
    ...tasks[index],
    ...updatedFields,
    // ID and createdAt should not be mutated
    id: tasks[index].id,
    createdAt: tasks[index].createdAt,
  };

  await saveTasks(tasks);
  return tasks[index];
}

export async function deleteTask(id) {
  const tasks = await getTasks();
  const filteredTasks = tasks.filter((t) => t.id !== id);
  if (tasks.length === filteredTasks.length) return false;
  await saveTasks(filteredTasks);
  return true;
}
