import { getTasks } from "./lib/db";
import TaskDashboard from "./components/TaskDashboard";

// Next.js page level options
export const dynamic = "force-dynamic";

export const metadata = {
  title: "TaskFlow | Modern Task Management Dashboard",
  description: "Manage your tasks and projects seamlessly using TaskFlow - a premium CRUD application built with Next.js 16, React Server Actions, and Tailwind CSS v4.",
};

export default async function Home() {
  // Fetch seed/saved tasks directly on the server
  const tasks = await getTasks();

  return (
    <main className="flex-1 w-full bg-background text-foreground transition-colors duration-300">
      <TaskDashboard initialTasks={tasks} />
    </main>
  );
}
