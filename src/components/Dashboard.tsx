import React from 'react';
import { 
  FileText, 
  Image as ImageIcon, 
  Film, 
  FileCode, 
  Users, 
  ArrowRight,
  Clock,
  ExternalLink,
  Star,
  MoreVertical,
  Upload
} from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../contexts/AppContext';

export const Dashboard: React.FC = () => {
  const { files, folders, setActiveCategory, setActiveSection } = useApp();

  const totalUsedSize = files.reduce((acc, f) => acc + f.size, 0);
  const formattedUsedSize = totalUsedSize > 1024 * 1024 * 1024 
    ? `${(totalUsedSize / (1024 * 1024 * 1024)).toFixed(1)} GB`
    : totalUsedSize > 1024 * 1024
    ? `${(totalUsedSize / (1024 * 1024)).toFixed(1)} MB`
    : `${(totalUsedSize / 1024).toFixed(1)} KB`;

  const stats = [
    { label: 'Total Files', value: files.length, icon: FileText, color: 'bg-blue-100 text-blue-600' },
    { label: 'Folders', value: folders.length, icon: FileCode, color: 'bg-indigo-100 text-indigo-600' },
    { label: 'Storage Used', value: formattedUsedSize, icon: ImageIcon, color: 'bg-purple-100 text-purple-600' },
    { label: 'Favorites', value: files.filter(f => f.isFavorite).length, icon: Star, color: 'bg-pink-100 text-pink-600' },
  ];

  const quickAccess = [
    { id: 'Images', label: 'Images', icon: ImageIcon, count: files.filter(f => f.category === 'Images').length, color: 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/10 dark:border-blue-900/30' },
    { id: 'Videos', label: 'Videos', icon: Film, count: files.filter(f => f.category === 'Videos').length, color: 'bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-900/10 dark:border-purple-900/30' },
    { id: 'PDFs', label: 'PDFs', icon: FileText, count: files.filter(f => f.category === 'PDFs').length, color: 'bg-red-50 text-red-600 border-red-100 dark:bg-red-900/10 dark:border-red-900/30' },
    { id: 'Documents', label: 'Documents', icon: FileCode, count: files.filter(f => f.category === 'Documents').length, color: 'bg-green-50 text-green-600 border-green-100 dark:bg-green-900/10 dark:border-green-900/30' },
    { id: 'Others', label: 'Others', icon: Users, count: files.filter(f => f.category === 'Others').length, color: 'bg-pink-50 text-pink-600 border-pink-100 dark:bg-pink-900/10 dark:border-pink-900/30' },
  ];

  const recentFiles = files.slice(0, 5);
  const { setIsUploadModalOpen } = useApp();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">Welcome back!</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Everything you need, organized in one place.</p>
        </div>
        <button 
          onClick={() => setIsUploadModalOpen(true)}
          className="sm:hidden w-full py-4 bg-blue-600 text-white font-bold rounded-2xl flex items-center justify-center gap-2"
        >
          <ImageIcon size={20} />
          Upload Files
        </button>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <motion.div
            key={idx}
            variants={itemVariants}
            className={`p-6 rounded-2xl border shadow-sm transition-all ${
              stat.label === 'Storage Used' 
              ? 'bg-blue-600 border-blue-700 shadow-blue-100 dark:shadow-none' 
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2.5 rounded-xl ${stat.label === 'Storage Used' ? 'bg-white/20 text-white' : stat.color}`}>
                <stat.icon size={20} />
              </div>
              <button className={`${stat.label === 'Storage Used' ? 'text-white/60' : 'text-slate-400'} hover:text-slate-600 dark:hover:text-slate-300`}>
                <MoreVertical size={18} />
              </button>
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${stat.label === 'Storage Used' ? 'text-blue-100' : 'text-slate-400'}`}>
              {stat.label}
            </p>
            <h3 className={`text-3xl font-black tracking-tight ${stat.label === 'Storage Used' ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
              {stat.value}
            </h3>
          </motion.div>
        ))}
      </div>

      {files.length === 0 ? (
        <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 p-12 text-center flex flex-col items-center shadow-sm">
          <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-full flex items-center justify-center mb-6">
            <Upload size={32} />
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Get Started</h3>
          <p className="text-slate-500 dark:text-slate-400 max-w-md mb-8">
            Your MediaBox is currently empty. Start by uploading your first images, videos, or documents.
          </p>
          <button 
            onClick={() => setIsUploadModalOpen(true)}
            className="px-8 py-4 bg-blue-600 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 dark:shadow-none flex items-center gap-3"
          >
            <Upload size={20} />
            Upload Your First File
          </button>
        </section>
      ) : (
        <>
          {/* Quick Access */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Quick Access</h3>
              <button 
                onClick={() => setActiveSection('files')}
                className="text-blue-600 hover:text-blue-700 text-sm font-bold flex items-center gap-1 group"
              >
                View all <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {quickAccess.map((item) => (
                <motion.button
                  key={item.id}
                  variants={itemVariants}
                  whileHover={{ y: -4, boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveCategory(item.id)}
                  className="p-5 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex flex-col items-start group transition-all text-left shadow-sm hover:border-blue-200"
                >
                  <div className={`p-3 rounded-lg ${item.color} mb-3 transition-all group-hover:scale-110`}>
                    <item.icon size={24} />
                  </div>
                  <p className="font-bold text-sm text-slate-800 dark:text-white mb-0.5">{item.label}</p>
                  <p className="text-xs text-slate-400 font-medium">{item.count} files</p>
                </motion.button>
              ))}
            </div>
          </section>

          {/* Recent Files Table */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Recent Files</h3>
              <button 
                onClick={() => setActiveSection('recent')}
                className="text-blue-600 hover:text-blue-700 text-sm font-bold"
              >
                Manage All
              </button>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-700">
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">File Name</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden sm:table-cell">Type</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:table-cell">Category</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Size</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden lg:table-cell">Modified</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {recentFiles.map((file) => (
                      <tr key={file.id} className="group hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors font-medium text-slate-700 dark:text-slate-300">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${
                              file.type === 'image' ? 'bg-orange-400' :
                              file.type === 'video' ? 'bg-blue-400' :
                              file.type === 'pdf' ? 'bg-red-400' : 'bg-slate-400'
                            }`} />
                            <p className="text-sm font-bold text-slate-800 dark:text-white truncate max-w-[200px]">{file.name}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 hidden sm:table-cell">
                          <span className="text-xs uppercase text-slate-400">{file.extension}</span>
                        </td>
                        <td className="px-6 py-4 hidden md:table-cell text-slate-400 text-xs">
                          {file.category}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          {(file.size / (1024 * 1024)).toFixed(1)} MB
                        </td>
                        <td className="px-6 py-4 hidden lg:table-cell text-xs text-slate-400">
                          {new Date(file.updatedAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button className="text-slate-300 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                            <MoreVertical size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      )}
    </motion.div>
  );
};
