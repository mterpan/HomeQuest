import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, deleteDoc, doc, Timestamp } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { Plus, X, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Category {
  id: string;
  name: string;
  color: string;
  userId: string;
}

export default function CategoryManager({ user, sharedCategories }: { user: User, sharedCategories: Category[] }) {
  const categories = sharedCategories;
  const [newCategory, setNewCategory] = useState({
    name: '',
    color: '#5A5A40'
  });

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
    } catch (error) {
      console.error("Error adding category:", error);
    }
  };

  const deleteCategory = async (id: string) => {
    if (confirm("Delete this category? Tasks in this category will remain but without a category.")) {
      await deleteDoc(doc(db, 'categories', id));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <div className="text-center space-y-2">
        <h2 className="text-4xl font-serif font-light tracking-tight">Manage Categories</h2>
        <p className="text-[#5A5A40]/60 font-serif italic text-sm">Organize your tasks with custom categories and colors.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
        {/* Form */}
        <div className="bg-white p-10 rounded-[40px] border border-[#1a1a1a]/5 shadow-sm space-y-8">
          <div className="flex items-center gap-3 text-[#5A5A40] uppercase tracking-[0.2em] text-[10px] font-bold">
            <Tag className="w-3 h-3" />
            New Category
          </div>
          
          <form onSubmit={handleAddCategory} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Name</label>
              <input
                type="text"
                required
                value={newCategory.name}
                onChange={e => setNewCategory({ ...newCategory, name: e.target.value })}
                className="w-full bg-[#f5f5f0] border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[#5A5A40] transition-all text-sm"
                placeholder="e.g. Packing"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-black text-[#5A5A40]">Color Accent</label>
              <div className="flex gap-4 items-center">
                <input
                  type="color"
                  value={newCategory.color}
                  onChange={e => setNewCategory({ ...newCategory, color: e.target.value })}
                  className="w-16 h-16 bg-transparent border-none p-0 cursor-pointer rounded-full overflow-hidden"
                />
                <div className="flex-1 text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/40">
                  Select a color that represents this category
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!newCategory.name}
              className="w-full bg-[#1a1a1a] text-white py-5 rounded-2xl hover:bg-[#333] transition-all shadow-xl disabled:opacity-50 text-xs font-bold uppercase tracking-[0.2em]"
            >
              Add Category
            </button>
          </form>
        </div>

        {/* List */}
        <div className="space-y-6">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/40 px-2">Existing Categories ({categories.length})</div>
          <div className="grid grid-cols-1 gap-4">
            <AnimatePresence>
              {categories.map(cat => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  key={cat.id} 
                  className="flex items-center justify-between p-6 bg-white rounded-[32px] border border-[#1a1a1a]/5 group hover:shadow-md transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-4 h-4 rounded-full shadow-inner" style={{ backgroundColor: cat.color }} />
                    <span className="text-lg font-serif font-light">{cat.name}</span>
                  </div>
                  <button 
                    onClick={() => deleteCategory(cat.id)}
                    className="p-3 text-[#5A5A40]/20 hover:text-red-500 hover:bg-red-50 rounded-full transition-all md:opacity-0 md:group-hover:opacity-100 opacity-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            {categories.length === 0 && (
              <div className="text-center py-20 bg-white rounded-[32px] border border-dashed border-[#1a1a1a]/10">
                <p className="text-[#5A5A40]/40 font-serif italic text-sm">No categories yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
