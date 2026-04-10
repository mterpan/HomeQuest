import { useState, useEffect } from 'react';
import { auth, signInWithGoogle, logout } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import Dashboard from './components/Dashboard';
import { LogIn, Home } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f2ed]">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-4 border-[#5A5A40] border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f2ed] text-[#1a1a1a] font-sans">
      <AnimatePresence mode="wait">
        {!user ? (
          <motion.div
            key="login"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="min-h-screen flex flex-col items-center justify-center p-6"
          >
            <div className="max-w-md w-full bg-white rounded-[32px] p-12 shadow-xl text-center">
              <div className="w-20 h-20 bg-[#5A5A40] rounded-full flex items-center justify-center mx-auto mb-8">
                <Home className="text-white w-10 h-10" />
              </div>
              <h1 className="text-4xl font-serif font-light mb-4 tracking-tight">HomeQuest</h1>
              <p className="text-[#5A5A40] mb-12 font-serif italic">Plan your move with precision and grace.</p>
              
              <button
                onClick={signInWithGoogle}
                className="w-full flex items-center justify-center gap-3 bg-[#1a1a1a] text-white py-4 px-6 rounded-full hover:bg-[#333] transition-all font-medium"
              >
                <LogIn className="w-5 h-5" />
                Sign in with Google
              </button>
            </div>
          </motion.div>
        ) : (
          <Dashboard key="dashboard" user={user} onLogout={logout} />
        )}
      </AnimatePresence>
    </div>
  );
}
