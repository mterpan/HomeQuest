import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { ChevronLeft, ChevronRight, Plus, X, Calendar as CalendarIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  parseISO
} from 'date-fns';
import { cn } from '../lib/utils';

interface Category {
  id: string;
  name: string;
  color: string;
}

interface Event {
  id: string;
  title: string;
  date: string;
  categoryId: string;
  userId: string;
}

export default function CalendarView({ user, sharedEvents, sharedCategories }: { 
  user: User, 
  sharedEvents: Event[], 
  sharedCategories: Category[] 
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const events = sharedEvents;
  const categories = sharedCategories;
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [newCategoryId, setNewCategoryId] = useState('');

  useEffect(() => {
    if (categories.length > 0 && !newCategoryId) {
      setNewCategoryId(categories[0].id);
    }
  }, [categories, newCategoryId]);

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newDate || !newCategoryId) return;

    try {
      await addDoc(collection(db, 'events'), {
        title: newTitle,
        date: newDate,
        categoryId: newCategoryId,
        userId: user.uid,
        createdAt: serverTimestamp()
      });
      setNewTitle('');
      setIsAdding(false);
    } catch (error) {
      console.error("Error adding event:", error);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'events', id));
    } catch (error) {
      console.error("Error deleting event:", error);
    }
  };

  const renderHeader = () => {
    return (
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <h2 className="text-3xl font-serif font-light">
            {format(currentMonth, 'MMMM')} <span className="italic text-[#5A5A40]/40">{format(currentMonth, 'yyyy')}</span>
          </h2>
          <div className="flex items-center bg-white rounded-full shadow-sm border border-[#1a1a1a]/5 p-1">
            <button 
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 hover:bg-[#f5f5f0] rounded-full transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 hover:bg-[#f5f5f0] rounded-full transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className={cn(
            "flex items-center gap-2 px-6 py-3 rounded-full transition-all text-[10px] font-bold uppercase tracking-widest shadow-lg",
            isAdding ? "bg-[#1a1a1a] text-white" : "bg-white text-[#1a1a1a] hover:bg-[#1a1a1a] hover:text-white"
          )}
        >
          {isAdding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {isAdding ? "Cancel" : "Add Event"}
        </button>
      </div>
    );
  };

  const renderDays = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return (
      <div className="grid grid-cols-7 mb-4">
        {days.map(day => (
          <div key={day} className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-[#5A5A40]/40 py-2">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const calendarDays = eachDayOfInterval({
      start: startDate,
      end: endDate
    });

    return (
      <div className="grid grid-cols-7 bg-[#1a1a1a]/5 gap-[1px] border border-[#1a1a1a]/5 rounded-[32px] overflow-hidden shadow-sm">
        {calendarDays.map(day => {
          const dayEvents = events.filter(event => isSameDay(parseISO(event.date), day));
          
          return (
            <div 
              key={day.toString()}
              className={cn(
                "min-h-[120px] bg-white p-3 transition-colors",
                !isSameMonth(day, monthStart) && "bg-[#fcfcfc] text-[#1a1a1a]/20"
              )}
            >
              <div className={cn(
                "text-sm font-serif mb-2 w-7 h-7 flex items-center justify-center rounded-full",
                isSameDay(day, new Date()) && "bg-[#5A5A40] text-white"
              )}>
                {format(day, 'd')}
              </div>
              <div className="space-y-1">
                {dayEvents.map(event => {
                  const category = categories.find(c => c.id === event.categoryId);
                  return (
                    <div 
                      key={event.id}
                      className="group relative flex items-center gap-1.5 px-2 py-1 rounded-md text-[9px] font-bold uppercase tracking-tight text-white shadow-sm"
                      style={{ backgroundColor: category?.color || '#5A5A40' }}
                    >
                      <span className="truncate flex-1">{event.title}</span>
                      <button 
                        onClick={() => handleDeleteEvent(event.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto">
      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-12"
          >
            <form onSubmit={handleAddEvent} className="bg-white p-8 rounded-[40px] border border-[#1a1a1a]/5 shadow-xl space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#5A5A40]/60 ml-2">Event Title</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g., Key Handover"
                    className="w-full px-6 py-4 bg-[#f5f5f0] border-none rounded-2xl focus:ring-2 focus:ring-[#5A5A40] transition-all font-serif"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#5A5A40]/60 ml-2">Date</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-6 py-4 bg-[#f5f5f0] border-none rounded-2xl focus:ring-2 focus:ring-[#5A5A40] transition-all font-serif"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#5A5A40]/60 ml-2">Category</label>
                  <select
                    required
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className="w-full px-6 py-4 bg-[#f5f5f0] border-none rounded-2xl focus:ring-2 focus:ring-[#5A5A40] transition-all font-serif appearance-none"
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                    {categories.length === 0 && <option value="">No categories yet</option>}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-4 bg-[#1a1a1a] text-white rounded-2xl font-bold uppercase tracking-[0.2em] text-xs hover:bg-[#2a2a2a] transition-all shadow-lg"
              >
                Create Event
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {renderHeader()}
      <div className="bg-white p-4 md:p-8 rounded-[48px] border border-[#1a1a1a]/5 shadow-sm">
        {renderDays()}
        {renderCells()}
      </div>

      {/* Legend */}
      <div className="mt-8 flex flex-wrap gap-4 px-4">
        {categories.map(cat => (
          <div key={cat.id} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }}></div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/60">{cat.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
