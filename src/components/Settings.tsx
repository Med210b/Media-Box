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
  Trash2,
  LogOut
} from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';

export const Settings: React.FC = () => {
  const { theme, setTheme, viewMode, setViewMode } = useApp();
  const { signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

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

        <div className="flex items-center justify-center gap-4 pt-4 text-slate-400 text-xs font-medium">
          <button className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Terms of Service</button>
          <span>•</span>
          <button className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Privacy Policy</button>
          <span>•</span>
          <button className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Help Center</button>
        </div>
        <p className="text-center text-slate-300 dark:text-slate-600 text-[10px] font-bold uppercase tracking-widest pb-8">MediaBox v1.0.0 (Public Prototype)</p>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="mx-auto flex items-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-bold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/20"
        >
          <LogOut size={17} />
          {isSigningOut ? 'Signing out...' : 'Log out'}
        </button>
      </div>
    </motion.div>
  );
};
