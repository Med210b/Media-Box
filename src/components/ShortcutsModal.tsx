import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Command, Keyboard } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const ShortcutsModal: React.FC = () => {
  const { isShortcutsModalOpen, setIsShortcutsModalOpen } = useApp();

  if (!isShortcutsModalOpen) return null;

  const isMac = typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const mod = isMac ? '⌘' : 'Ctrl';

  const shortcutGroups = [
    {
      title: 'General',
      shortcuts: [
        { keys: [mod, 'N'], description: 'New Folder' },
        { keys: [mod, 'U'], description: 'Upload Files' },
        { keys: ['?'], description: 'Show Keyboard Shortcuts' },
        { keys: ['Esc'], description: 'Close Modals / Deselect' },
      ]
    },
    {
      title: 'Navigation',
      shortcuts: [
        { keys: ['G', 'D'], description: 'Go to Dashboard' },
        { keys: ['G', 'F'], description: 'Go to My Files' },
        { keys: ['G', 'S'], description: 'Go to Settings' },
        { keys: ['/'], description: 'Focus Search Bar' },
      ]
    }
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsShortcutsModalOpen(false)}
          className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        />
        
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
        >
          <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl text-blue-600 dark:text-blue-400">
                <Keyboard size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tight leading-none">
                  Keyboard Shortcuts
                </h3>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                  Boost your productivity
                </p>
              </div>
            </div>
            <button 
              onClick={() => setIsShortcutsModalOpen(false)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400"
            >
              <X size={24} />
            </button>
          </div>

          <div className="p-8 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {shortcutGroups.map((group) => (
                <div key={group.title} className="space-y-6">
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400 opacity-80">
                    {group.title}
                  </h4>
                  <div className="space-y-4">
                    {group.shortcuts.map((shortcut) => (
                      <div key={shortcut.description} className="flex items-center justify-between group">
                        <span className="text-sm font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200 transition-colors">
                          {shortcut.description}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {shortcut.keys.map((key) => (
                            <kbd 
                              key={key}
                              className="min-w-[2.5rem] px-2 py-1 text-center bg-slate-50 dark:bg-slate-800 border-b-4 border-slate-200 dark:border-slate-950 rounded-lg text-xs font-black text-slate-500 dark:text-slate-400 shadow-sm"
                            >
                              {key}
                            </kbd>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-8 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
              <Command size={14} />
              Press <span className="text-blue-600">?</span> anytime to open this guide
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
