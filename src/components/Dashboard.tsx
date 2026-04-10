import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import HouseTracker from './HouseTracker';
import TodoList from './TodoList';
import HomeDashboard from './HomeDashboard';
import CategoryManager from './CategoryManager';
import CalendarView from './CalendarView';
import { Home, CheckSquare, LogOut, LayoutDashboard, Tag, Calendar, Building2, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface DashboardProps {
  user: User;
  onLogout: () => void;
  key?: string;
}

type Tab = 'home' | 'houses' | 'tasks' | 'categories' | 'calendar';

export default function Dashboard({ user, onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [houses, setHouses] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [quotaError, setQuotaError] = useState(false);

  useEffect(() => {
    const qHouses = query(collection(db, 'houses'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubscribeHouses = onSnapshot(qHouses, (snapshot) => {
      setHouses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      if (error.message.includes('quota') || error.code === 'resource-exhausted') setQuotaError(true);
    });

    const qTasks = query(collection(db, 'tasks'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubscribeTasks = onSnapshot(qTasks, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      if (error.message.includes('quota') || error.code === 'resource-exhausted') setQuotaError(true);
    });

    const qCategories = query(collection(db, 'categories'), where('userId', '==', user.uid));
    const unsubscribeCategories = onSnapshot(qCategories, (snapshot) => {
      setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      if (error.message.includes('quota') || error.code === 'resource-exhausted') setQuotaError(true);
    });

    const qEvents = query(collection(db, 'events'), where('userId', '==', user.uid));
    const unsubscribeEvents = onSnapshot(qEvents, (snapshot) => {
      setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      if (error.message.includes('quota') || error.code === 'resource-exhausted') setQuotaError(true);
    });

    return () => {
      unsubscribeHouses();
      unsubscribeTasks();
      unsubscribeCategories();
      unsubscribeEvents();
    };
  }, [user.uid]);

  return (
    <div className="min-h-screen bg-[#f5f2ed] selection:bg-[#5A5A40] selection:text-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence>
          {quotaError && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8 bg-amber-50 border border-amber-200 p-6 rounded-[32px] flex items-start gap-4 text-amber-900 shadow-sm"
            >
              <div className="p-2 bg-amber-100 rounded-xl">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <div className="flex-1 space-y-1">
                <h3 className="font-serif font-bold text-lg">Database Quota Reached</h3>
                <p className="text-sm opacity-80 leading-relaxed">
                  The free daily limit for database reads has been reached. This usually resets every 24 hours. 
                  Some information might not be up to date until then.
                </p>
              </div>
              <button onClick={() => setQuotaError(false)} className="p-2 hover:bg-amber-100 rounded-full transition-colors">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Right Logout Button */}
        <button
          onClick={onLogout}
          className="absolute top-8 right-4 sm:right-6 lg:right-8 group flex items-center gap-3 text-[#5A5A40] hover:text-[#1a1a1a] transition-colors z-10"
          title="Logout"
        >
          <span className="hidden md:block text-[10px] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Sign Out</span>
          <div className="p-2.5 md:p-3 bg-white rounded-full shadow-sm border border-[#1a1a1a]/5 group-hover:shadow-md transition-all">
            <LogOut className="w-4 h-4" />
          </div>
        </button>

        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-8 mb-8 md:mb-16 border-b border-[#1a1a1a]/10 pb-6 md:pb-8">
          <div className="space-y-1">
            <div className="flex items-center gap-3 text-[#5A5A40] mb-2 uppercase tracking-[0.2em] text-[10px] font-bold">
              <span className="w-8 h-[1px] bg-[#5A5A40]"></span>
              HomeQuest Workspace
            </div>
            <h1 className="text-3xl md:text-6xl font-serif font-light tracking-tight leading-none">
              Welcome <span className="italic">Home</span>
            </h1>
            <p className="text-[#5A5A40]/60 font-serif text-xs md:text-sm">
              Managing move for <span className="text-[#1a1a1a] font-medium">{user.displayName || user.email}</span>
            </p>
          </div>
          
          <div className="flex items-center gap-6">
            <nav className="hidden md:flex bg-[#1a1a1a]/5 p-1 rounded-full gap-1">
              <button
                onClick={() => setActiveTab('home')}
                className={cn(
                  "flex items-center gap-2 px-6 py-2.5 rounded-full transition-all text-[10px] font-bold uppercase tracking-widest",
                  activeTab === 'home' ? "bg-[#1a1a1a] text-white shadow-xl" : "text-[#1a1a1a]/40 hover:text-[#1a1a1a]"
                )}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Home
              </button>
              <button
                onClick={() => setActiveTab('houses')}
                className={cn(
                  "flex items-center gap-2 px-6 py-2.5 rounded-full transition-all text-[10px] font-bold uppercase tracking-widest",
                  activeTab === 'houses' ? "bg-[#1a1a1a] text-white shadow-xl" : "text-[#1a1a1a]/40 hover:text-[#1a1a1a]"
                )}
              >
                <Building2 className="w-3.5 h-3.5" />
                Houses
              </button>
              <button
                onClick={() => setActiveTab('tasks')}
                className={cn(
                  "flex items-center gap-2 px-6 py-2.5 rounded-full transition-all text-[10px] font-bold uppercase tracking-widest",
                  activeTab === 'tasks' ? "bg-[#1a1a1a] text-white shadow-xl" : "text-[#1a1a1a]/40 hover:text-[#1a1a1a]"
                )}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                To-Do
              </button>
              <button
                onClick={() => setActiveTab('calendar')}
                className={cn(
                  "flex items-center gap-2 px-6 py-2.5 rounded-full transition-all text-[10px] font-bold uppercase tracking-widest",
                  activeTab === 'calendar' ? "bg-[#1a1a1a] text-white shadow-xl" : "text-[#1a1a1a]/40 hover:text-[#1a1a1a]"
                )}
              >
                <Calendar className="w-3.5 h-3.5" />
                Calendar
              </button>
              <button
                onClick={() => setActiveTab('categories')}
                className={cn(
                  "flex items-center gap-2 px-6 py-2.5 rounded-full transition-all text-[10px] font-bold uppercase tracking-widest",
                  activeTab === 'categories' ? "bg-[#1a1a1a] text-white shadow-xl" : "text-[#1a1a1a]/40 hover:text-[#1a1a1a]"
                )}
              >
                <Tag className="w-3.5 h-3.5" />
                Tags
              </button>
            </nav>
          </div>
        </header>

        {/* Bottom Navigation for Mobile */}
        <nav className="md:hidden fixed bottom-8 left-4 right-4 bg-[#1a1a1a] p-1.5 rounded-full shadow-2xl flex gap-1 z-50 border border-white/10 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => setActiveTab('home')}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-full transition-all min-w-[70px]",
              activeTab === 'home' ? "bg-white text-[#1a1a1a]" : "text-white/40"
            )}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span className="text-[8px] font-black uppercase tracking-widest">Home</span>
          </button>
          <button
            onClick={() => setActiveTab('houses')}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-full transition-all min-w-[70px]",
              activeTab === 'houses' ? "bg-white text-[#1a1a1a]" : "text-white/40"
            )}
          >
            <Building2 className="w-4 h-4" />
            <span className="text-[8px] font-black uppercase tracking-widest">Houses</span>
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-full transition-all min-w-[70px]",
              activeTab === 'tasks' ? "bg-white text-[#1a1a1a]" : "text-white/40"
            )}
          >
            <CheckSquare className="w-4 h-4" />
            <span className="text-[8px] font-black uppercase tracking-widest">To-Do</span>
          </button>
          <button
            onClick={() => setActiveTab('calendar')}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-full transition-all min-w-[70px]",
              activeTab === 'calendar' ? "bg-white text-[#1a1a1a]" : "text-white/40"
            )}
          >
            <Calendar className="w-4 h-4" />
            <span className="text-[8px] font-black uppercase tracking-widest">Calendar</span>
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-full transition-all min-w-[70px]",
              activeTab === 'categories' ? "bg-white text-[#1a1a1a]" : "text-white/40"
            )}
          >
            <Tag className="w-4 h-4" />
            <span className="text-[8px] font-black uppercase tracking-widest">Tags</span>
          </button>
        </nav>

        <main className="pb-24 md:pb-0">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'home' && (
              <HomeDashboard 
                user={user} 
                onNavigate={setActiveTab} 
                houses={houses}
                tasks={tasks}
              />
            )}
            {activeTab === 'houses' && <HouseTracker user={user} sharedHouses={houses} />}
            {activeTab === 'tasks' && <TodoList user={user} sharedTasks={tasks} sharedCategories={categories} />}
            {activeTab === 'calendar' && <CalendarView user={user} sharedEvents={events} sharedCategories={categories} />}
            {activeTab === 'categories' && <CategoryManager user={user} sharedCategories={categories} />}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
