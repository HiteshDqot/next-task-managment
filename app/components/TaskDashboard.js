"use client";

import React, { useState, useEffect, useTransition } from "react";
import {
  createTaskAction,
  updateTaskAction,
  deleteTaskAction,
} from "../actions/taskActions";
import {
  PlusIcon,
  TrashIcon,
  EditIcon,
  SearchIcon,
  CalendarIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
  FilterIcon,
  GridIcon,
  ListIcon,
  TagIcon,
  CloseIcon,
  ClockIcon,
  AlertCircleIcon,
  LoaderIcon,
  CheckCircleIcon,
} from "./Icons";

export default function TaskDashboard({ initialTasks }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("dueDate");
  const [viewMode, setViewMode] = useState("kanban"); // "kanban" or "list"

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("create"); // "create" or "edit"
  const [selectedTask, setSelectedTask] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    category: "Development",
    dueDate: "",
  });

  // UI state
  const [isPending, startTransition] = useTransition();
  const [darkMode, setDarkMode] = useState(false);
  const [toast, setToast] = useState(null);

  // Theme setup
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    } else {
      setDarkMode(false);
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    if (darkMode) {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
      setDarkMode(false);
    } else {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
      setDarkMode(true);
    }
  };

  // Toast helper
  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Sync tasks when initialTasks updates (due to server revalidation)
  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  // Categories list
  const categories = ["Development", "Design", "Marketing", "Research", "Operations", "Finance", "Personal"];

  // Open Create Modal
  const handleOpenCreate = () => {
    setModalType("create");
    setFormData({
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
      category: "Development",
      dueDate: new Date().toISOString().split("T")[0],
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (task) => {
    setModalType("edit");
    setSelectedTask(task);
    setFormData({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      category: task.category,
      dueDate: task.dueDate,
    });
    setIsModalOpen(true);
  };

  // Handle Form Submission (Create or Edit)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast("Title is required", "error");
      return;
    }

    startTransition(async () => {
      if (modalType === "create") {
        const result = await createTaskAction(formData);
        if (result.success) {
          setTasks((prev) => [...prev, result.task]);
          showToast("Task created successfully!");
          setIsModalOpen(false);
        } else {
          showToast(result.error, "error");
        }
      } else {
        const result = await updateTaskAction(selectedTask.id, formData);
        if (result.success) {
          setTasks((prev) =>
            prev.map((t) => (t.id === selectedTask.id ? result.task : t))
          );
          showToast("Task updated successfully!");
          setIsModalOpen(false);
        } else {
          showToast(result.error, "error");
        }
      }
    });
  };

  // Quick status update
  const handleStatusChange = async (taskId, newStatus) => {
    const originalTasks = [...tasks];
    // Optimistic Update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    const result = await updateTaskAction(taskId, { status: newStatus });
    if (!result.success) {
      setTasks(originalTasks);
      showToast(result.error, "error");
    } else {
      showToast(`Task moved to ${newStatus.replace("_", " ")}`);
    }
  };

  // Toggle complete task
  const handleToggleComplete = async (task) => {
    const newStatus = task.status === "completed" ? "todo" : "completed";
    await handleStatusChange(task.id, newStatus);
  };

  // Delete Task
  const handleDeleteTask = async (taskId) => {
    if (!confirm("Are you sure you want to delete this task?")) return;

    const originalTasks = [...tasks];
    // Optimistic Update
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    const result = await deleteTaskAction(taskId);
    if (!result.success) {
      setTasks(originalTasks);
      showToast(result.error, "error");
    } else {
      showToast("Task deleted successfully!", "info");
    }
  };

  // Statistics computation
  const stats = React.useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completed").length;
    const inProgress = tasks.filter((t) => t.status === "in_progress").length;
    const todo = tasks.filter((t) => t.status === "todo").length;
    const highPriority = tasks.filter((t) => t.priority === "high" && t.status !== "completed").length;
    
    // Overdue tasks: dueDate < today and not completed
    const todayStr = new Date().toISOString().split("T")[0];
    const overdue = tasks.filter(
      (t) => t.dueDate < todayStr && t.status !== "completed"
    ).length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, inProgress, todo, highPriority, overdue, completionRate };
  }, [tasks]);

  // Filtering and Sorting logic
  const filteredTasks = React.useMemo(() => {
    return tasks
      .filter((task) => {
        const matchesSearch =
          task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          task.description.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === "all" || task.status === statusFilter;
        const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
        const matchesCategory = categoryFilter === "all" || task.category === categoryFilter;

        return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === "dueDate") {
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (sortBy === "title") {
          return a.title.localeCompare(b.title);
        }
        if (sortBy === "priority") {
          const weight = { high: 3, medium: 2, low: 1 };
          return weight[b.priority] - weight[a.priority];
        }
        if (sortBy === "createdAt") {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        return 0;
      });
  }, [tasks, searchQuery, statusFilter, priorityFilter, categoryFilter, sortBy]);

  // Group tasks by status for Kanban Board
  const kanbanColumns = {
    todo: { title: "To Do", tasks: [], color: "border-t-indigo-500", bg: "bg-indigo-50/40 dark:bg-indigo-950/10" },
    in_progress: { title: "In Progress", tasks: [], color: "border-t-sky-500", bg: "bg-sky-50/40 dark:bg-sky-950/10" },
    review: { title: "In Review", tasks: [], color: "border-t-purple-500", bg: "bg-purple-50/40 dark:bg-purple-950/10" },
    completed: { title: "Completed", tasks: [], color: "border-t-emerald-500", bg: "bg-emerald-50/40 dark:bg-emerald-950/10" },
  };

  filteredTasks.forEach((task) => {
    if (kanbanColumns[task.status]) {
      kanbanColumns[task.status].tasks.push(task);
    }
  });

  return (
    <div className="min-h-screen font-sans">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl border transition-all duration-300 animate-fade-in ${
            toast.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/90 dark:border-rose-900/50 dark:text-rose-100"
              : toast.type === "info"
              ? "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/90 dark:border-blue-900/50 dark:text-blue-100"
              : "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/90 dark:border-emerald-900/50 dark:text-emerald-100"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircleIcon className="w-5 h-5 text-rose-500" />
          ) : (
            <CheckCircleIcon className="w-5 h-5 text-emerald-500" />
          )}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        
        {/* Navigation & Header */}
        <header className="glass-panel rounded-2xl p-6 mb-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-bold text-xl tracking-tight">
              ✓
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-slate-900 via-violet-950 to-indigo-900 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
                TaskFlow
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Modern Workspace Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto justify-end">
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors shadow-sm"
              title="Toggle Light/Dark Theme"
              aria-label="Toggle Theme"
            >
              {darkMode ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
            </button>

            <button
              onClick={handleOpenCreate}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              <PlusIcon className="w-5 h-5" />
              <span>Add New Task</span>
            </button>
          </div>
        </header>

        {/* Dashboard Statistics */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {/* Card 1: Total Tasks */}
          <div className="glass-panel rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-colors" />
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
              Total Tasks
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {stats.total}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <ClockIcon className="w-3.5 h-3.5" />
              <span>Across all statuses</span>
            </div>
          </div>

          {/* Card 2: Progress */}
          <div className="glass-panel rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors" />
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
              Completion Rate
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {stats.completionRate}%
              </span>
            </div>
            {/* Custom visual progress bar */}
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-3.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-400 to-teal-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
          </div>

          {/* Card 3: In Progress */}
          <div className="glass-panel rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl group-hover:bg-sky-500/10 transition-colors" />
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
              In Progress
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {stats.inProgress}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-sky-600 dark:text-sky-400">
              <span className="inline-block w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
              <span>Actively working</span>
            </div>
          </div>

          {/* Card 4: Urgent Alert */}
          <div className="glass-panel rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-2xl group-hover:bg-rose-500/10 transition-colors" />
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
              Overdue & Actionable
            </span>
            <div className="flex items-baseline gap-2">
              <span className={`text-3xl font-extrabold tracking-tight ${stats.overdue > 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"}`}>
                {stats.overdue}
              </span>
              <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                / {stats.highPriority} High
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <AlertCircleIcon className={`w-3.5 h-3.5 ${stats.overdue > 0 ? "text-rose-500 animate-pulse" : "text-slate-400"}`} />
              <span>Requires attention</span>
            </div>
          </div>
        </section>

        {/* Filters and Controls */}
        <section className="glass-panel rounded-2xl p-5 mb-8 shadow-sm flex flex-col gap-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            
            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <SearchIcon className="w-5 h-5" />
              </span>
              <input
                type="text"
                placeholder="Search task title, details..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            {/* Quick Filters */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
              {/* Category Filter */}
              <div className="flex items-center gap-1.5">
                <TagIcon className="w-4 h-4 text-slate-400 hidden sm:inline" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Priority Filter */}
              <div className="flex items-center gap-1.5">
                <FilterIcon className="w-4 h-4 text-slate-400 hidden sm:inline" />
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Priorities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              {/* Sorting Select */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="dueDate">Sort: Due Date</option>
                <option value="priority">Sort: Priority</option>
                <option value="title">Sort: Alphabetical</option>
                <option value="createdAt">Sort: Created Date</option>
              </select>

              {/* Layout Switcher */}
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl shadow-inner border border-slate-200/50 dark:border-slate-800/50">
                <button
                  onClick={() => setViewMode("kanban")}
                  className={`p-1.5 rounded-lg transition-all ${
                    viewMode === "kanban"
                      ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  }`}
                  title="Board View"
                >
                  <GridIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-1.5 rounded-lg transition-all ${
                    viewMode === "list"
                      ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  }`}
                  title="List View"
                >
                  <ListIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        </section>

        {/* View Layout Render */}
        {viewMode === "kanban" ? (
          /* Kanban Board layout */
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
            {Object.entries(kanbanColumns).map(([columnId, column]) => (
              <div
                key={columnId}
                className={`rounded-2xl border border-slate-200 dark:border-slate-800/80 p-4 min-h-[500px] flex flex-col ${column.bg} transition-all duration-300`}
              >
                {/* Column Header */}
                <div className={`border-t-4 ${column.color} pt-2 pb-4 mb-4 flex items-center justify-between`}>
                  <h3 className="font-bold text-sm tracking-tight text-slate-800 dark:text-slate-200">
                    {column.title}
                  </h3>
                  <span className="text-xs px-2.5 py-0.5 font-bold rounded-full bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shadow-sm">
                    {column.tasks.length}
                  </span>
                </div>

                {/* Task Cards list */}
                <div className="flex-1 flex flex-col gap-3.5">
                  {column.tasks.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-12 border-2 border-dashed border-slate-200/60 dark:border-slate-800/50 rounded-xl">
                      <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                        No tasks here
                      </p>
                    </div>
                  ) : (
                    column.tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`glass-card rounded-xl p-4.5 shadow-sm hover:shadow-md hover:scale-[1.01] transition-all duration-200 animate-fade-in group relative ${
                          task.status === "completed" ? "sparkle-completed opacity-70" : ""
                        }`}
                      >
                        {/* Task Priority & Category badges */}
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span
                            className={`text-[10px] font-bold tracking-wide uppercase px-2 py-0.5 rounded-md ${
                              task.priority === "high"
                                ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
                                : task.priority === "medium"
                                ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                                : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                            {task.category}
                          </span>
                        </div>

                        {/* Title */}
                        <h4
                          className={`font-semibold text-slate-900 dark:text-white text-sm mb-1.5 leading-snug ${
                            task.status === "completed" ? "line-through text-slate-400 dark:text-slate-500" : ""
                          }`}
                        >
                          {task.title}
                        </h4>

                        {/* Description */}
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                          {task.description}
                        </p>

                        {/* Due Date & Action Bar */}
                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-auto">
                          {/* Due Date label */}
                          <div
                            className={`flex items-center gap-1 text-[11px] font-medium ${
                              task.status !== "completed" &&
                              task.dueDate < new Date().toISOString().split("T")[0]
                                ? "text-rose-500"
                                : "text-slate-400 dark:text-slate-500"
                            }`}
                          >
                            <CalendarIcon className="w-3.5 h-3.5" />
                            <span>{task.dueDate}</span>
                          </div>

                          {/* Quick Edit/Delete control panel */}
                          <div className="flex items-center gap-1.5 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* Complete Task toggle */}
                            <button
                              onClick={() => handleToggleComplete(task)}
                              className={`p-1.5 rounded-lg border hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 transition-colors ${
                                task.status === "completed"
                                  ? "border-emerald-500 text-emerald-500"
                                  : "border-slate-200 dark:border-slate-800"
                              }`}
                              title={task.status === "completed" ? "Mark incomplete" : "Mark complete"}
                            >
                              <CheckIcon className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit Button */}
                            <button
                              onClick={() => handleOpenEdit(task)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 transition-colors"
                              title="Edit Task"
                            >
                              <EditIcon className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-500 transition-colors"
                              title="Delete Task"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Move Status control menu (Mobile accessibility / direct buttons) */}
                        <div className="flex justify-between items-center gap-1 mt-2.5 pt-1.5 border-t border-slate-100/50 dark:border-slate-800/40">
                          <span className="text-[10px] text-slate-400">Move:</span>
                          <div className="flex gap-1">
                            {Object.keys(kanbanColumns).map((colId) => (
                              colId !== task.status && (
                                <button
                                  key={colId}
                                  onClick={() => handleStatusChange(task.id, colId)}
                                  className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/30 dark:hover:text-indigo-400 transition-colors"
                                >
                                  {colId === "in_progress" ? "In Progress" : colId === "todo" ? "To Do" : colId.charAt(0).toUpperCase() + colId.slice(1)}
                                </button>
                              )
                            ))}
                          </div>
                        </div>

                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* List View layout */
          <div className="glass-panel rounded-2xl overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800/80">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <th className="py-4 px-6 w-12"></th>
                    <th className="py-4 px-6">Task Name</th>
                    <th className="py-4 px-6 w-32">Status</th>
                    <th className="py-4 px-6 w-24">Priority</th>
                    <th className="py-4 px-6 w-32">Category</th>
                    <th className="py-4 px-6 w-32">Due Date</th>
                    <th className="py-4 px-6 w-28 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-slate-400 dark:text-slate-500 text-sm">
                        No tasks found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task) => (
                      <tr
                        key={task.id}
                        className={`hover:bg-slate-50/40 dark:hover:bg-slate-800/20 transition-colors text-sm ${
                          task.status === "completed" ? "opacity-75" : ""
                        }`}
                      >
                        {/* Checkbox toggle status */}
                        <td className="py-4 px-6 text-center">
                          <button
                            onClick={() => handleToggleComplete(task)}
                            className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                              task.status === "completed"
                                ? "bg-emerald-500 border-emerald-500 text-white"
                                : "border-slate-300 dark:border-slate-700 hover:border-slate-400"
                            }`}
                            aria-label="Toggle Complete"
                          >
                            {task.status === "completed" && <CheckIcon className="w-3.5 h-3.5" />}
                          </button>
                        </td>

                        {/* Title & Description */}
                        <td className="py-4 px-6">
                          <div>
                            <span
                              className={`font-semibold text-slate-950 dark:text-slate-50 ${
                                task.status === "completed" ? "line-through text-slate-400 dark:text-slate-500" : ""
                              }`}
                            >
                              {task.title}
                            </span>
                            <span className="block text-xs text-slate-400 dark:text-slate-500 mt-0.5 line-clamp-1 max-w-md">
                              {task.description}
                            </span>
                          </div>
                        </td>

                        {/* Status update select */}
                        <td className="py-4 px-6">
                          <select
                            value={task.status}
                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                            className={`text-xs font-semibold px-2 py-1 rounded-lg border bg-transparent ${
                              task.status === "completed"
                                ? "border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400"
                                : task.status === "in_progress"
                                ? "border-sky-200 dark:border-sky-900/50 text-sky-600 dark:text-sky-400"
                                : task.status === "review"
                                ? "border-purple-200 dark:border-purple-900/50 text-purple-600 dark:text-purple-400"
                                : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            <option value="todo" className="bg-white dark:bg-slate-900">To Do</option>
                            <option value="in_progress" className="bg-white dark:bg-slate-900">In Progress</option>
                            <option value="review" className="bg-white dark:bg-slate-900">In Review</option>
                            <option value="completed" className="bg-white dark:bg-slate-900">Completed</option>
                          </select>
                        </td>

                        {/* Priority Badge */}
                        <td className="py-4 px-6">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                              task.priority === "high"
                                ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
                                : task.priority === "medium"
                                ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                                : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                            }`}
                          >
                            {task.priority}
                          </span>
                        </td>

                        {/* Category */}
                        <td className="py-4 px-6 text-slate-500 dark:text-slate-400 font-medium">
                          {task.category}
                        </td>

                        {/* Due date with alert */}
                        <td className="py-4 px-6">
                          <div
                            className={`flex items-center gap-1.5 text-xs font-semibold ${
                              task.status !== "completed" &&
                              task.dueDate < new Date().toISOString().split("T")[0]
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            <CalendarIcon className="w-3.5 h-3.5" />
                            <span>{task.dueDate}</span>
                          </div>
                        </td>

                        {/* Edit and Delete options */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEdit(task)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                              title="Edit Task"
                            >
                              <EditIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/45 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                              title="Delete Task"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </td>

                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* Modal Dialog Form (Backdrop Blur and Glass panel) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-scale-in">
            {/* Modal Header */}
            <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {modalType === "create" ? "Create New Task" : "Edit Task Details"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                aria-label="Close"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              
              {/* Task Title */}
              <div>
                <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                  Task Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Code database integrations"
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-slate-400"
                />
              </div>

              {/* Task Description */}
              <div>
                <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows="3"
                  placeholder="Describe the task parameters, requirements or details..."
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-slate-400"
                />
              </div>

              {/* Category, Priority & Status columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Category Select */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Priority Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData((prev) => ({ ...prev, priority: e.target.value }))}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

              </div>

              {/* Status and Due Date inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Status Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">In Review</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                {/* Due Date picker */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.dueDate}
                    onChange={(e) => setFormData((prev) => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

              </div>

              {/* Action Buttons panel */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3 bg-slate-50/30 dark:bg-slate-900/10 -mx-6 -mb-6 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/15 transition-all disabled:opacity-50"
                >
                  {isPending && <LoaderIcon className="w-4 h-4 text-white animate-spin" />}
                  <span>{modalType === "create" ? "Create Task" : "Save Changes"}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
