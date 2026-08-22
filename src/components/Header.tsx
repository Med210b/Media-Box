import React, { useState } from 'react';
import { Search, Bell, HelpCircle, User, LogOut, Settings, Menu, Moon, Sun, Monitor, Upload } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { InstallAppButton } from './InstallAppButton';

export const Header: React.FC<{ onMenuClick: () => void }> = ({ onMenuClick }) => {
  const { searchQuery, setSearchQuery, theme, setTheme, setIsUploadModalOpen } = useApp();
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  const themeOptions = [
    { id: 'light', icon: Sun, label: 'Light' },
    { id: 'dark', icon: Moon, label: 'Dark' },
    { id: 'system', icon: Monitor, label: 'System' },
  ];

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={onMenuClick}
          className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
        >
          <Menu size={24} />
        </button>

        <div className="relative max-w-xl w-full hidden md:block">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
          <input
            type="text"
            placeholder="Search files, folders, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-100 dark:bg-slate-800/50 border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-blue-500 transition-all outline-none font-medium focus-visible:ring-blue-500 focus-visible:ring-2"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <InstallAppButton />
        <button 
          onClick={() => setIsUploadModalOpen(true)}
          className="hidden sm:flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-black uppercase tracking-widest rounded-full hover:bg-blue-700 transition-all shadow-md shadow-blue-200 dark:shadow-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:outline-none"
        >
          <Upload size={14} />
          Upload
        </button>

        {/* Search for mobile */}
        <button className="md:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
          <Search size={20} />
        </button>

        <div className="relative">
          <button 
            onClick={() => setShowThemeMenu(!showThemeMenu)}
            className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
          >
            {theme === 'light' ? <Sun size={20} /> : theme === 'dark' ? <Moon size={20} /> : <Monitor size={20} />}
          </button>
          
          <AnimatePresence>
            {showThemeMenu && (
              <>
                <div className="fixed inset-0" onClick={() => setShowThemeMenu(false)} />
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-1 overflow-hidden"
                >
                  {themeOptions.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => { setTheme(opt.id as any); setShowThemeMenu(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-xs rounded-xl transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset ${
                        theme === opt.id 
                          ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400' 
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      <opt.icon size={16} />
                      {opt.label}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <button className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors relative focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
          <Bell size={20} />
          <span className="absolute top-2 right-2.5 w-2 h-2 bg-blue-600 border-2 border-white dark:border-slate-900 rounded-full"></span>
        </button>
      </div>
    </header>
  );
};
