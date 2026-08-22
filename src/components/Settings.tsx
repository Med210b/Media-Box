import React from 'react';
import { 
  User, 
  Monitor, 
  Bell, 
  Shield, 
  Database, 
  Info,
  ChevronRight,
  Upload,
  Globe,
  Lock,
  Eye,
  SortAsc,
  Trash2
} from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../contexts/AppContext';

export const Settings: React.FC = () => {
  const { theme, setTheme, viewMode, setViewMode } = useApp();

  const sections = [
    {
      title: 'General',
      items: [
        { label: 'Appearance', icon: Monitor, value: theme.charAt(0).toUpperCase() + theme.slice(1), desc: 'Customize how MediaBox looks on your device' },
        { label: 'Language', icon: Globe, value: 'English (US)', desc: 'Set your preferred language' },
      ]
    },
    {
      title: 'File Management',
      items: [
        { label: 'Default View', icon: Eye, value: viewMode === 'grid' ? 'Grid' : 'List', desc: 'Choose your default view for file explorer' },
        { label: 'Sorting', icon: SortAsc, value: 'Name (A-Z)', desc: 'Set your default sorting preference' },
        { label: 'Upload Preferences', icon: Upload, value: 'Automatic', desc: 'Manage how your files are uploaded' },
      ]
    },
    {
      title: 'Storage',
      items: [
        { label: 'Storage Plan', icon: Database, value: 'Professional (100 GB)', desc: 'View and manage your storage capacity' },
        { label: 'Auto-Cleanup', icon: Trash2, value: 'Off', desc: 'Automatically delete files in trash after 30 days' },
      ]
    }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <header>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Settings</h2>
        <p className="text-slate-500 dark:text-slate-400">Manage your account preferences and application settings.</p>
      </header>

      <div className="space-y-6">
        {sections.map((section, idx) => (
          <div key={idx} className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-4">{section.title}</h3>
            <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
              {section.items.map((item, itemIdx) => (
                <button
                  key={itemIdx}
                  className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors border-b border-slate-100 dark:border-slate-700 last:border-0 text-left group"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-500 group-hover:text-blue-600 transition-colors">
                      <item.icon size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-white">{item.label}</p>
                      <p className="text-xs text-slate-400">{item.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.value}</span>
                    <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-500 transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="bg-blue-50 dark:bg-blue-900/10 rounded-[2rem] p-8 border border-blue-100 dark:border-blue-900/30 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <h4 className="text-lg font-bold text-blue-900 dark:text-blue-100">Need more storage?</h4>
            <p className="text-sm text-blue-700/70 dark:text-blue-300/70">Upgrade your plan to get up to 2 TB of storage and advanced collaboration tools.</p>
          </div>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-blue-200 dark:shadow-none transition-all whitespace-nowrap">
            Upgrade Plan
          </button>
        </div>

        <div className="flex items-center justify-center gap-4 pt-4 text-slate-400 text-xs font-medium">
          <button className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Terms of Service</button>
          <span>•</span>
          <button className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Privacy Policy</button>
          <span>•</span>
          <button className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Help Center</button>
        </div>
        <p className="text-center text-slate-300 dark:text-slate-600 text-[10px] font-bold uppercase tracking-widest pb-8">MediaBox v1.0.0 (Public Prototype)</p>
      </div>
    </motion.div>
  );
};
