import React from 'react';
import { 
  LayoutDashboard, 
  Files, 
  Star, 
  Clock, 
  Users, 
  Trash2, 
  Image as ImageIcon, 
  Film, 
  FileText, 
  FileCode, 
  Settings, 
  HelpCircle,
  ChevronRight,
  Menu,
  X,
  Keyboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';

import { StorageUsage } from './StorageUsage';

const LOGO_URL = 'https://res.cloudinary.com/dfjezzfhc/image/upload/v1787411173/17bc6a3e-c7f5-477f-aeda-9134e6db8ee2_afxwjq.png';

export const Sidebar: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { activeSection, setActiveSection, activeCategory, setActiveCategory, files, setIsShortcutsModalOpen } = useApp();

  const mainNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'files', label: 'My Files', icon: Files },
    { id: 'favorites', label: 'Favorites', icon: Star },
    { id: 'recent', label: 'Recent', icon: Clock },
    { id: 'shared', label: 'Shared', icon: Users },
    { id: 'trash', label: 'Trash', icon: Trash2 },
  ];

  const categories = [
    { id: 'Images', label: 'Images', icon: ImageIcon, color: 'text-blue-500' },
    { id: 'Videos', label: 'Videos', icon: Film, color: 'text-purple-500' },
    { id: 'PDFs', label: 'PDFs', icon: FileText, color: 'text-red-500' },
    { id: 'Documents', label: 'Documents', icon: FileCode, color: 'text-green-500' },
    { id: 'Social Media', label: 'Social Media', icon: Users, color: 'text-pink-500' },
  ];

  const totalStorage = 100 * 1024 * 1024 * 1024; // 100 GB
  const usedStorage = files.reduce((acc, f) => acc + f.size, 0);
  const storagePercentage = Math.min((usedStorage / totalStorage) * 100, 100);

  const NavItem = ({ item, isCategory = false }: { item: any; isCategory?: boolean }) => {
    const isActive = isCategory ? activeCategory === item.id : activeSection === item.id;
    const Icon = item.icon;

    return (
      <div className="w-full">
        <button
          onClick={() => {
            if (isCategory) {
              setActiveCategory(item.id);
            } else {
              setActiveSection(item.id);
            }
            if (window.innerWidth < 1024) onClose();
          }}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 group focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset ${
            isActive 
              ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 font-bold' 
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          {Icon && <Icon size={18} className={`${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 group-hover:text-blue-600 dark:group-hover:text-slate-300'}`} />}
          <span className="flex-1 text-left text-sm">{item.label}</span>
        </button>
      </div>
    );
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 px-4 py-6">
      {/* Logo */}
      <div className="flex items-center gap-3 px-3 mb-8">
        <img src={LOGO_URL} alt="MediaBox Logo" className="h-8 w-8 object-contain" />
        <h1 className="text-xl font-black tracking-tight text-blue-900 dark:text-white">
          MediaBox
        </h1>
        <button onClick={onClose} className="lg:hidden ml-auto text-slate-400 hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none rounded-lg">
          <X size={20} />
        </button>
      </div>

      {/* Main Navigation */}
      <div className="space-y-1 mb-8 overflow-y-auto custom-scrollbar">
        <p className="px-3 mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">Main Menu</p>
        {mainNav.map((item) => (
          <div key={item.id}>
            <NavItem item={item} />
          </div>
        ))}
      </div>

      {/* Categories */}
      <div className="space-y-1 mb-8">
        <p className="px-3 mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">Categories</p>
        {categories.map((item) => (
          <div key={item.id}>
            <NavItem item={{ ...item, icon: null }} isCategory />
          </div>
        ))}
      </div>

      <div className="mt-auto space-y-6">
        {/* Storage usage breakdown */}
        <div className="px-1">
          <StorageUsage />
        </div>

        {/* Bottom Menu */}
        <div className="space-y-1">
          <button 
            onClick={() => { setActiveSection('settings'); if (window.innerWidth < 1024) onClose(); }}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset ${
              activeSection === 'settings' 
                ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white font-medium' 
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Settings size={20} className="text-slate-400" />
            <span className="text-sm">Settings</span>
          </button>
          <button 
            onClick={() => setIsShortcutsModalOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset"
          >
            <Keyboard size={20} className="text-slate-400" />
            <span className="text-sm">Keyboard Shortcuts</span>
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset">
            <HelpCircle size={20} className="text-slate-400" />
            <span className="text-sm">Help & Support</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 h-screen sticky top-0 shrink-0">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-72 z-50 lg:hidden"
            >
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
