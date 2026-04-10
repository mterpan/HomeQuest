import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, orderBy, Timestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { Plus, Trash2, Calendar, Tag, CheckCircle2, Circle, Clock, Pencil, X, AlertCircle, FileText, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isAfter, isBefore, startOfDay } from 'date-fns';
import { cn } from '../lib/utils';

interface Category {
  id: string;
  name: string;
  color: string;
  userId: string;
}

interface Task {
  id: string;
  title: string;
  description: string;
  dueDate?: string;
  categoryId: string;
  status: 'todo' | 'in-progress' | 'done';
  userId: string;
  createdAt: any;
}

export default function TodoList({ user, sharedTasks, sharedCategories }: { 
  user: User, 
  sharedTasks: Task[], 
  sharedCategories: Category[] 
}) {
  const tasks = sharedTasks;
  const categories = sharedCategories;
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [view, setView] = useState<'list' | 'category' | 'timeline'>('list');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    dueDate: '',
    categoryId: '',
    status: 'todo' as const
  });

  const [newCategory, setNewCategory] = useState({
    name: '',
    color: '#5A5A40'
  });

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title) return;
    setErrorMessage(null);

    try {
      if (editingTaskId) {
        await updateDoc(doc(db, 'tasks', editingTaskId), {
          ...newTask,
          updatedAt: Timestamp.now()
        });
      } else {
        await addDoc(collection(db, 'tasks'), {
          ...newTask,
          userId: user.uid,
          createdAt: Timestamp.now()
        });
      }
      setNewTask({ title: '', description: '', dueDate: '', categoryId: '', status: 'todo' });
      setIsAddingTask(false);
      setEditingTaskId(null);
    } catch (error) {
      console.error("Error saving task:", error);
      setErrorMessage("Failed to save task. Please try again.");
    }
  };

  const handleEditTask = (task: Task) => {
    setNewTask({
      title: task.title,
      description: task.description || '',
      dueDate: task.dueDate,
      categoryId: task.categoryId || '',
      status: task.status
    });
    setEditingTaskId(task.id);
    setIsAddingTask(true);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.name) return;

    try {
      await addDoc(collection(db, 'categories'), {
        ...newCategory,
        userId: user.uid,
        createdAt: Timestamp.now()
      });
      setNewCategory({ name: '', color: '#5A5A40' });
      setIsAddingCategory(false);
    } catch (error) {
      console.error("Error adding category:", error);
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    const nextStatus: Task['status'] = task.status === 'todo' ? 'in-progress' : task.status === 'in-progress' ? 'done' : 'todo';
    await updateDoc(doc(db, 'tasks', task.id), { status: nextStatus });
  };

  const deleteTask = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', id));
      setDeleteConfirmId(null);
    } catch (error) {
      console.error("Error deleting task:", error);
      setErrorMessage("Failed to delete task.");
    }
  };

  const deleteCategory = async (id: string) => {
    if (confirm("Delete this category? Tasks in this category will remain but without a category.")) {
      await deleteDoc(doc(db, 'categories', id));
    }
  };

  const handleImportMarkdown = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const lines = content.split('\n');
      let currentCategoryId = '';
      
      try {
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          // Category match: # Category Name or ## Category Name
          const categoryMatch = trimmed.match(/^#+\s+(.+)$/);
          if (categoryMatch) {
            let categoryName = categoryMatch[1].replace(/==/g, '').trim();
            if (!categoryName) continue; // Skip empty categories like "## "

            // Find existing category
            const existingCat = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
            if (!existingCat) {
              const docRef = await addDoc(collection(db, 'categories'), {
                name: categoryName,
                color: '#5A5A40',
                userId: user.uid,
                createdAt: Timestamp.now()
              });
              currentCategoryId = docRef.id;
            } else {
              currentCategoryId = existingCat.id;
            }
            continue;
          }

          // Task match: - Task Name, * Task Name, or - [ ] Task Name
          const taskMatch = trimmed.match(/^[-*]\s+(?:\[[\sxX]\]\s+)?(.+)$/);
          if (taskMatch) {
            const taskTitle = taskMatch[1].trim();
            if (!taskTitle) continue;

            await addDoc(collection(db, 'tasks'), {
              title: taskTitle,
              description: '',
              dueDate: '',
              categoryId: currentCategoryId,
              status: 'todo',
              userId: user.uid,
              createdAt: Timestamp.now()
            });
          }
        }
      } catch (error) {
        console.error("Error importing tasks:", error);
        setErrorMessage("Failed to import tasks. Please check the file format.");
      }
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  return (
    <div className="space-y-12">
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-center justify-between gap-3 text-red-800 text-sm">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            {errorMessage}
          </div>
          <button onClick={() => setErrorMessage(null)}><XIcon className="w-4 h-4" /></button>
        </div>
      )}
      <div className="space-y-6 md:space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-3xl md:text-4xl font-serif font-light tracking-tight">To-Do List</h2>
            <p className="text-[#5A5A40]/60 font-serif italic text-sm">Organize your move step by step.</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex-1 md:flex-none flex items-center justify-center gap-3 bg-white text-[#5A5A40] border border-[#1a1a1a]/10 px-5 md:px-6 py-4 rounded-full hover:border-[#5A5A40] transition-all cursor-pointer text-[10px] font-bold uppercase tracking-[0.2em] shadow-sm whitespace-nowrap">
              <Upload className="w-4 h-4" />
              <span className="hidden sm:inline">Import Markdown</span>
              <span className="sm:hidden">Import</span>
              <input
                type="file"
                accept=".md,.txt"
                onChange={handleImportMarkdown}
                className="hidden"
              />
            </label>
            <button
              onClick={() => {
                if (isAddingTask) {
                  setEditingTaskId(null);
                  setNewTask({ title: '', description: '', dueDate: '', categoryId: '', status: 'todo' });
                }
                setIsAddingTask(!isAddingTask);
              }}
              className="flex-1 md:flex-none flex items-center justify-center gap-3 bg-[#1a1a1a] text-white px-6 md:px-8 py-4 rounded-full hover:bg-[#333] transition-all shadow-xl text-[10px] font-bold uppercase tracking-[0.2em] whitespace-nowrap"
            >
              {isAddingTask ? <XIcon className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {isAddingTask ? 'Cancel' : 'New Task'}
            </button>
          </div>
        </div>

        <div className="w-full md:max-w-md">
          <div className="flex bg-[#1a1a1a]/5 p-1 rounded-full gap-1 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => setView('list')}
              className={cn(
                "flex-1 px-4 md:px-6 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap",
                view === 'list' ? "bg-[#1a1a1a] text-white shadow-md" : "text-[#1a1a1a]/40 hover:text-[#1a1a1a]"
              )}
            >
              List
            </button>
            <button
              onClick={() => setView('category')}
              className={cn(
                "flex-1 px-4 md:px-6 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap",
                view === 'category' ? "bg-[#1a1a1a] text-white shadow-md" : "text-[#1a1a1a]/40 hover:text-[#1a1a1a]"
              )}
            >
              Category
            </button>
            <button
              onClick={() => setView('timeline')}
              className={cn(
                "flex-1 px-4 md:px-6 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap",
                view === 'timeline' ? "bg-[#1a1a1a] text-white shadow-md" : "text-[#1a1a1a]/40 hover:text-[#1a1a1a]"
              )}
            >
              Timeline
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isAddingTask && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-8">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsAddingTask(false);
                setEditingTaskId(null);
                setNewTask({ title: '', description: '', dueDate: '', categoryId: '', status: 'todo' });
              }}
              className="absolute inset-0 bg-[#1a1a1a]/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white p-6 md:p-10 rounded-[40px] border border-[#1a1a1a]/5 shadow-2xl space-y-8 md:space-y-10 max-w-2xl w-full max-h-[90vh] overflow-y-auto scrollbar-hide"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-[#5A5A40] uppercase tracking-[0.2em] text-[10px] font-bold">
                  <span className="w-8 h-[1px] bg-[#5A5A40]"></span>
                  {editingTaskId ? 'Edit Task' : 'Task Details'}
                </div>
                <button 
                  onClick={() => {
                    setIsAddingTask(false);
                    setEditingTaskId(null);
                    setNewTask({ title: '', description: '', dueDate: '', categoryId: '', status: 'todo' });
                  }}
                  className="p-2 hover:bg-[#f5f5f0] rounded-full transition-all text-[#5A5A40]"
                >
                  <XIcon className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddTask} className="space-y-8 md:space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Task Title</label>
                    <input
                      type="text"
                      required
                      value={newTask.title}
                      onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                      className="w-full bg-[#f5f5f0] border-none rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm placeholder:text-[#5A5A40]/30"
                      placeholder="e.g. Call utility company"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Due Date</label>
                      <input
                        type="date"
                        value={newTask.dueDate || ''}
                        onChange={e => setNewTask({ ...newTask, dueDate: e.target.value })}
                        className="w-full bg-[#f5f5f0] border-none rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm font-mono"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Category</label>
                      <select
                        value={newTask.categoryId}
                        onChange={e => setNewTask({ ...newTask, categoryId: e.target.value })}
                        className="w-full bg-[#f5f5f0] border-none rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm appearance-none"
                      >
                        <option value="">None</option>
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Description</label>
                  <textarea
                    value={newTask.description}
                    onChange={e => setNewTask({ ...newTask, description: e.target.value })}
                    className="w-full bg-[#f5f5f0] border-none rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm min-h-[100px] md:min-h-[120px] resize-none placeholder:text-[#5A5A40]/30"
                    placeholder="Details..."
                  />
                </div>

                <div className="flex flex-col-reverse md:flex-row justify-end gap-3 md:gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingTask(false);
                      setEditingTaskId(null);
                      setNewTask({ title: '', description: '', dueDate: '', categoryId: '', status: 'todo' });
                    }}
                    className="w-full md:w-auto px-10 py-5 rounded-2xl text-[#5A5A40] font-bold uppercase tracking-widest text-[10px] hover:bg-[#f5f5f0] transition-all"
                  >
                    Discard
                  </button>
                  <button
                    type="submit"
                    disabled={!newTask.title}
                    className="w-full md:w-auto bg-[#1a1a1a] text-white px-12 py-5 rounded-2xl hover:bg-[#333] transition-all shadow-2xl disabled:opacity-50 text-[10px] font-black uppercase tracking-[0.2em]"
                  >
                    {editingTaskId ? 'Update Task' : 'Create Task'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {view === 'list' && (
        <div className="space-y-4">
          {sortedTasks.map(task => {
            const category = categories.find(c => c.id === task.categoryId);
            return (
              <motion.div
                layout
                key={task.id}
                className={cn(
                  "group bg-white p-6 md:p-8 rounded-[32px] border border-[#1a1a1a]/5 hover:border-[#5A5A40]/20 transition-all hover:shadow-xl flex items-center gap-4 md:gap-8",
                  task.status === 'done' && "opacity-40"
                )}
              >
                <button
                  onClick={() => toggleTaskStatus(task)}
                  className={cn(
                    "flex-shrink-0 transition-all transform group-hover:scale-110",
                    task.status === 'done' ? "text-green-500" : task.status === 'in-progress' ? "text-blue-500" : "text-[#5A5A40]/20 hover:text-[#5A5A40]"
                  )}
                >
                  {task.status === 'done' ? <CheckCircle2 className="w-8 h-8 md:w-10 md:h-10" /> : task.status === 'in-progress' ? <Clock className="w-8 h-8 md:w-10 md:h-10" /> : <Circle className="w-8 h-8 md:w-10 md:h-10" />}
                </button>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                    <h3 className={cn("text-lg md:text-xl font-serif font-light leading-snug", task.status === 'done' && "line-through")}>
                      {task.title}
                    </h3>
                    {category && (
                      <span 
                        className="text-[9px] uppercase tracking-[0.2em] font-black px-3 py-1 rounded-full border"
                        style={{ color: category.color, borderColor: `${category.color}20`, backgroundColor: `${category.color}05` }}
                      >
                        {category.name}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-6 text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/60">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5" />
                      {task.dueDate ? format(new Date(task.dueDate), 'MMM d, yyyy') : 'No due date'}
                    </div>
                    {task.description && (
                      <p className="truncate italic font-serif lowercase tracking-normal normal-case opacity-70">
                        — {task.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleEditTask(task)}
                    className="md:opacity-0 md:group-hover:opacity-100 p-3 text-[#5A5A40] hover:text-[#1a1a1a] hover:bg-[#f5f5f0] rounded-full transition-all opacity-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteConfirmId(task.id)}
                    className="md:opacity-0 md:group-hover:opacity-100 p-3 text-[#5A5A40] hover:text-red-500 hover:bg-red-50 rounded-full transition-all opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {view === 'category' && (
        <div className="space-y-12">
          {categories.map(category => {
            const categoryTasks = tasks.filter(t => t.categoryId === category.id);
            if (categoryTasks.length === 0) return null;

            return (
              <div key={category.id} className="space-y-6">
                <div className="flex items-center gap-4 px-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                  <h3 className="text-xl font-serif font-light italic">{category.name}</h3>
                  <div className="flex-1 h-[1px] bg-[#1a1a1a]/5" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#5A5A40]/40">{categoryTasks.length} tasks</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categoryTasks.map(task => (
                    <motion.div
                      layout
                      key={task.id}
                      className={cn(
                        "bg-white p-6 rounded-[32px] border border-[#1a1a1a]/5 hover:border-[#5A5A40]/20 transition-all hover:shadow-lg flex items-center gap-4",
                        task.status === 'done' && "opacity-40"
                      )}
                    >
                      <button
                        onClick={() => toggleTaskStatus(task)}
                        className={cn(
                          "flex-shrink-0 transition-all",
                          task.status === 'done' ? "text-green-500" : task.status === 'in-progress' ? "text-blue-500" : "text-[#5A5A40]/20"
                        )}
                      >
                        {task.status === 'done' ? <CheckCircle2 className="w-6 h-6" /> : task.status === 'in-progress' ? <Clock className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <h4 className={cn("text-base font-serif font-light leading-snug", task.status === 'done' && "line-through")}>
                          {task.title}
                        </h4>
                        <div className="text-[9px] font-bold uppercase tracking-widest text-[#5A5A40]/40">
                          {task.dueDate ? format(new Date(task.dueDate), 'MMM d, yyyy') : 'No due date'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleEditTask(task)} className="p-2 text-[#5A5A40]/40 hover:text-[#1a1a1a]"><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setDeleteConfirmId(task.id)} className="p-2 text-[#5A5A40]/40 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
          {tasks.filter(t => !t.categoryId).length > 0 && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 px-2">
                <div className="w-3 h-3 rounded-full bg-[#5A5A40]/20" />
                <h3 className="text-xl font-serif font-light italic text-[#5A5A40]/40">Uncategorized</h3>
                <div className="flex-1 h-[1px] bg-[#1a1a1a]/5" />
                <span className="text-[10px] font-black uppercase tracking-widest text-[#5A5A40]/40">{tasks.filter(t => !t.categoryId).length} tasks</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tasks.filter(t => !t.categoryId).map(task => (
                  <motion.div
                    layout
                    key={task.id}
                    className={cn(
                      "bg-white p-6 rounded-[32px] border border-[#1a1a1a]/5 hover:border-[#5A5A40]/20 transition-all hover:shadow-lg flex items-center gap-4",
                      task.status === 'done' && "opacity-40"
                    )}
                  >
                    <button
                      onClick={() => toggleTaskStatus(task)}
                      className={cn(
                        "flex-shrink-0 transition-all",
                        task.status === 'done' ? "text-green-500" : task.status === 'in-progress' ? "text-blue-500" : "text-[#5A5A40]/20"
                      )}
                    >
                      {task.status === 'done' ? <CheckCircle2 className="w-6 h-6" /> : task.status === 'in-progress' ? <Clock className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <h4 className={cn("text-base font-serif font-light leading-snug", task.status === 'done' && "line-through")}>
                        {task.title}
                      </h4>
                      <div className="text-[9px] font-bold uppercase tracking-widest text-[#5A5A40]/40">
                        {task.dueDate ? format(new Date(task.dueDate), 'MMM d, yyyy') : 'No due date'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handleEditTask(task)} className="p-2 text-[#5A5A40]/40 hover:text-[#1a1a1a]"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDeleteConfirmId(task.id)} className="p-2 text-[#5A5A40]/40 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {view === 'timeline' && (
        <div className="relative pl-12 space-y-12 before:absolute before:left-[23px] before:top-2 before:bottom-2 before:w-[1px] before:bg-[#1a1a1a]/10">
          {sortedTasks.map((task, i) => {
            const category = categories.find(c => c.id === task.categoryId);
            const isPast = task.dueDate && isBefore(new Date(task.dueDate), startOfDay(new Date())) && task.status !== 'done';
            
            return (
              <div key={task.id} className="relative">
                <div className={cn(
                  "absolute -left-[35px] top-2 w-6 h-6 rounded-full border-4 border-[#f5f2ed] z-10 transition-colors shadow-sm",
                  task.status === 'done' ? "bg-green-500" : isPast ? "bg-red-500" : "bg-[#1a1a1a]"
                )} />
                
                <div className="bg-white p-6 md:p-10 rounded-[40px] shadow-sm border border-[#1a1a1a]/5 hover:shadow-xl transition-all">
                  <div className="flex justify-between items-start mb-6">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#5A5A40]/40">
                      {task.dueDate ? format(new Date(task.dueDate), 'EEEE, MMMM d') : 'No due date'}
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        {task.status === 'in-progress' && <span className="text-[9px] bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-black uppercase tracking-widest">In Progress</span>}
                        {task.status === 'done' && <span className="text-[9px] bg-green-50 text-green-600 px-3 py-1 rounded-full font-black uppercase tracking-widest">Done</span>}
                        {isPast && <span className="text-[9px] bg-red-50 text-red-600 px-3 py-1 rounded-full font-black uppercase tracking-widest">Overdue</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditTask(task)}
                          className="p-2 text-[#5A5A40]/40 hover:text-[#1a1a1a] transition-all"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(task.id)}
                          className="p-2 text-[#5A5A40]/40 hover:text-red-500 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <h3 className={cn("text-xl md:text-3xl font-serif font-light mb-4 leading-tight", task.status === 'done' && "line-through opacity-40")}>
                    {task.title}
                  </h3>
                  
                  <div className="flex items-center gap-6">
                    {category && (
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: category.color }} />
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#5A5A40]">{category.name}</span>
                      </div>
                    )}
                    {task.description && (
                      <p className="text-sm text-[#5A5A40]/60 italic font-serif">{task.description}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirmId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirmId(null)}
              className="absolute inset-0 bg-[#1a1a1a]/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white p-8 rounded-[32px] shadow-2xl max-w-sm w-full text-center space-y-6"
            >
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500">
                <Trash2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-light">Delete Task?</h3>
                <p className="text-[#5A5A40]/60 text-sm italic">This action cannot be undone.</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 px-6 py-4 rounded-2xl text-[#5A5A40] font-bold uppercase tracking-widest text-[10px] hover:bg-[#f5f5f0] transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteTask(deleteConfirmId)}
                  className="flex-1 bg-red-500 text-white px-6 py-4 rounded-2xl hover:bg-red-600 transition-all text-[10px] font-bold uppercase tracking-widest"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {tasks.length === 0 && !isAddingTask && (
        <div className="text-center py-32 bg-white rounded-[40px] border border-dashed border-[#1a1a1a]/10">
          <div className="w-20 h-20 bg-[#f5f5f0] rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckSquare className="w-8 h-8 text-[#5A5A40]/20" />
          </div>
          <h3 className="text-2xl font-serif font-light mb-2">No tasks planned</h3>
          <p className="text-[#5A5A40]/60 font-serif italic text-sm">Start organizing your move by adding tasks.</p>
        </div>
      )}
    </div>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
    </svg>
  );
}

function CheckSquare({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  );
}
