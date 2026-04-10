import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, limit, orderBy } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { Home, CheckSquare, ArrowRight, Calendar, Bed, Bath, Building2, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';

export default function HomeDashboard({ user, onNavigate, houses, tasks }: { 
  user: User, 
  onNavigate: (tab: 'houses' | 'tasks' | 'categories' | 'calendar') => void,
  houses: any[],
  tasks: any[]
}) {
  const houseCount = houses.length;
  const pendingTasks = tasks.filter(t => t.status !== 'done');
  const taskCount = pendingTasks.length;
  
  const recentHouses = houses.slice(0, 3);
  const upcomingTasks = [...pendingTasks]
    .filter(t => t.dueDate)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 3);

  return (
    <div className="space-y-8 md:space-y-12">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <motion.div 
          whileHover={{ y: -4 }}
          onClick={() => onNavigate('houses')}
          className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] border border-[#1a1a1a]/5 shadow-sm cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-[#f5f5f0] rounded-xl md:rounded-2xl flex items-center justify-center text-[#5A5A40]">
              <Building2 className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <ArrowRight className="w-4 h-4 md:w-5 md:h-5 text-[#5A5A40]/20 group-hover:text-[#5A5A40] transition-colors" />
          </div>
          <div className="text-3xl md:text-4xl font-serif font-light mb-1">{houseCount}</div>
          <div className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] text-[#5A5A40]/60">Houses Tracked</div>
        </motion.div>

        <motion.div 
          whileHover={{ y: -4 }}
          onClick={() => onNavigate('tasks')}
          className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] border border-[#1a1a1a]/5 shadow-sm cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-[#f5f5f0] rounded-xl md:rounded-2xl flex items-center justify-center text-[#5A5A40]">
              <CheckSquare className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <ArrowRight className="w-4 h-4 md:w-5 md:h-5 text-[#5A5A40]/20 group-hover:text-[#5A5A40] transition-colors" />
          </div>
          <div className="text-3xl md:text-4xl font-serif font-light mb-1">{taskCount}</div>
          <div className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] text-[#5A5A40]/60">Pending Tasks</div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
        {/* Recent Houses */}
        <div className="space-y-4 md:space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-lg md:text-xl font-serif font-light italic">Recently Added</h3>
            <button onClick={() => onNavigate('houses')} className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-[#5A5A40] hover:underline">View All</button>
          </div>
          <div className="space-y-3 md:space-y-4">
            {recentHouses.map(house => (
              <div key={house.id} className="bg-white p-4 md:p-6 rounded-[24px] md:rounded-[32px] border border-[#1a1a1a]/5 flex gap-4 md:gap-6 items-center">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl md:rounded-2xl overflow-hidden bg-[#f5f5f0] flex-shrink-0">
                  {house.photos?.[0] ? (
                    <img src={house.photos[0]} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center opacity-20"><Building2 className="w-5 h-5 md:w-6 md:h-6" /></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-base md:text-lg font-serif font-light truncate mb-0.5 md:mb-1">{house.name}</h4>
                  {house.location && (
                    <div className="flex items-center gap-1 text-[8px] md:text-[9px] font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-1">
                      <MapPin className="w-2 h-2 md:w-2.5 md:h-2.5" /> {house.location}
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex gap-3 md:gap-4 text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/60">
                      <span className="flex items-center gap-1"><Bed className="w-2.5 h-2.5 md:w-3 md:h-3" /> {house.bedrooms}</span>
                      <span className="flex items-center gap-1"><Bath className="w-2.5 h-2.5 md:w-3 md:h-3" /> {house.bathrooms}</span>
                    </div>
                    {house.price > 0 && (
                      <div className="text-[10px] md:text-xs font-serif font-light text-[#5A5A40]">
                        ${house.price.toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {recentHouses.length === 0 && (
              <p className="text-center py-8 md:py-12 text-[#5A5A40]/40 font-serif italic text-sm bg-white rounded-[24px] md:rounded-[32px] border border-dashed border-[#1a1a1a]/10">No houses yet.</p>
            )}
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="space-y-4 md:space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-lg md:text-xl font-serif font-light italic">Upcoming Tasks</h3>
            <button onClick={() => onNavigate('tasks')} className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-[#5A5A40] hover:underline">View All</button>
          </div>
          <div className="space-y-3 md:space-y-4">
            {upcomingTasks.map(task => (
              <div key={task.id} className="bg-white p-4 md:p-6 rounded-[24px] md:rounded-[32px] border border-[#1a1a1a]/5 flex gap-4 md:gap-6 items-center">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-[#f5f5f0] rounded-xl md:rounded-2xl flex items-center justify-center text-[#5A5A40] flex-shrink-0">
                  <Calendar className="w-4 h-4 md:w-5 md:h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-base md:text-lg font-serif font-light truncate mb-0.5 md:mb-1">{task.title}</h4>
                  <div className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/60">
                    {task.dueDate ? `Due ${format(new Date(task.dueDate), 'MMM d, yyyy')}` : 'No due date'}
                  </div>
                </div>
              </div>
            ))}
            {upcomingTasks.length === 0 && (
              <p className="text-center py-8 md:py-12 text-[#5A5A40]/40 font-serif italic text-sm bg-white rounded-[24px] md:rounded-[32px] border border-dashed border-[#1a1a1a]/10">No pending tasks.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
