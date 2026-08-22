import React from 'react';
import { motion } from 'motion/react';
import { ImageIcon, Film, FileText, Music, MoreHorizontal } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const StorageUsage: React.FC = () => {
  const { files } = useApp();

  const categories = [
    { 
      id: 'images', 
      label: 'Images', 
      icon: ImageIcon, 
      color: 'bg-blue-500',
      extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg']
    },
    { 
      id: 'videos', 
      label: 'Videos', 
      icon: Film, 
      color: 'bg-purple-500',
      extensions: ['mp4', 'webm', 'ogg', 'mov', 'avi']
    },
    { 
      id: 'audio', 
      label: 'Audio', 
      icon: Music, 
      color: 'bg-pink-500',
      extensions: ['mp3', 'wav', 'ogg', 'm4a']
    },
    { 
      id: 'docs', 
      label: 'Documents', 
      icon: FileText, 
      color: 'bg-emerald-500',
      extensions: ['pdf', 'doc', 'docx', 'txt', 'csv', 'xlsx', 'pptx']
    },
  ];

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const totalCapacity = 100 * 1024 * 1024 * 1024; // 100 GB
  const totalUsed = files.reduce((acc, f) => acc + f.size, 0);

  const stats = categories.map(cat => {
    const size = files
      .filter(f => cat.extensions.includes(f.extension.toLowerCase()))
      .reduce((acc, f) => acc + f.size, 0);
    return { ...cat, size };
  });

  const otherSize = totalUsed - stats.reduce((acc, s) => acc + s.size, 0);
  const allStats = [
    ...stats,
    { id: 'others', label: 'Others', icon: MoreHorizontal, color: 'bg-slate-400', size: Math.max(0, otherSize) }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-3xl p-6 border border-slate-100 dark:border-slate-800">
        <div className="flex justify-between items-end mb-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Total Storage</p>
            <h4 className="text-xl font-black text-slate-800 dark:text-white leading-none">
              {formatSize(totalUsed)} <span className="text-slate-400 text-sm font-bold">/ 100 GB</span>
            </h4>
          </div>
          <p className="text-xs font-black text-blue-600 dark:text-blue-400">
            {Math.min((totalUsed / totalCapacity) * 100, 100).toFixed(1)}%
          </p>
        </div>

        <div className="flex w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mb-6">
          {allStats.map((stat, idx) => {
            const percentage = (stat.size / totalCapacity) * 100;
            if (percentage === 0) return null;
            return (
              <motion.div
                key={stat.id}
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                className={`${stat.color} h-full relative group`}
              >
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-900 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                  {stat.label}: {formatSize(stat.size)}
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-4">
          {allStats.filter(s => s.size > 0).map((stat) => (
            <div key={stat.id} className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${stat.color}`} />
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-tight">{stat.label}</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{formatSize(stat.size)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
