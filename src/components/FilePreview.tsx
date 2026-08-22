import React from 'react';
import { 
  X, 
  Download, 
  Share2, 
  Star, 
  Trash2, 
  ChevronLeft, 
  ChevronRight,
  Info,
  Calendar,
  Database,
  Tag,
  AlignLeft,
  User,
  Play,
  Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileMetadata } from '../types';
import { useApp } from '../contexts/AppContext';
import { triggerDownload } from '../utils/download';

interface FilePreviewProps {
  file: FileMetadata | null;
  isOpen: boolean;
  onClose: () => void;
}

export const FilePreview: React.FC = () => {
  const { 
    previewFiles, 
    setPreviewFiles, 
    currentPreviewIndex, 
    setCurrentPreviewIndex,
    toggleFavorite, 
    moveToTrash, 
    setIsShareModalOpen,
    setSelectedFile
  } = useApp();

  const isOpen = previewFiles.length > 0;
  const file = previewFiles[currentPreviewIndex];

  if (!isOpen || !file) return null;

  const onClose = () => setPreviewFiles([]);

  const handleNext = () => {
    setCurrentPreviewIndex((currentPreviewIndex + 1) % previewFiles.length);
  };

  const handlePrev = () => {
    setCurrentPreviewIndex((currentPreviewIndex - 1 + previewFiles.length) % previewFiles.length);
  };

  const handleDownload = () => {
    triggerDownload(file.url, file.name);
  };

  const handleShare = () => {
    setSelectedFile(file);
    setIsShareModalOpen(true);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-slate-900/90 backdrop-blur-md"
          onClick={onClose}
        />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-6xl h-full max-h-[85vh] bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden flex flex-col md:flex-row shadow-2xl"
        >
          {/* Main Preview Area */}
          <div className="flex-1 bg-slate-100 dark:bg-black/20 flex flex-col items-center justify-center relative p-6 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 group/preview">
            {previewFiles.length > 1 && (
              <>
                <button 
                  onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-4 rounded-full bg-black/20 hover:bg-black/40 text-white transition-all opacity-0 group-hover/preview:opacity-100 z-20"
                >
                  <ChevronLeft size={32} />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); handleNext(); }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-4 rounded-full bg-black/20 hover:bg-black/40 text-white transition-all opacity-0 group-hover/preview:opacity-100 z-20"
                >
                  <ChevronRight size={32} />
                </button>
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
                  {previewFiles.map((_, idx) => (
                    <div 
                      key={idx}
                      className={`w-2 h-2 rounded-full transition-all ${idx === currentPreviewIndex ? 'bg-blue-600 w-6' : 'bg-slate-300 dark:bg-slate-700'}`}
                    />
                  ))}
                </div>
              </>
            )}
            <button 
              onClick={onClose}
              className="absolute top-6 left-6 p-3 rounded-full bg-white/10 dark:bg-slate-800/50 hover:bg-white/20 text-slate-500 dark:text-slate-300 transition-all z-10 md:hidden"
            >
              <X size={20} />
            </button>

            <div className="absolute top-6 right-6 flex items-center gap-2 z-10">
              <button 
                onClick={handleDownload}
                className="p-3 rounded-full bg-white dark:bg-slate-800 text-slate-500 hover:text-blue-600 shadow-sm transition-all"
              >
                <Download size={20} />
              </button>
              <button 
                onClick={handleShare}
                className="p-3 rounded-full bg-white dark:bg-slate-800 text-slate-500 hover:text-blue-600 shadow-sm transition-all"
              >
                <Share2 size={20} />
              </button>
              <button 
                onClick={() => toggleFavorite(file.id)}
                className={`p-3 rounded-full bg-white dark:bg-slate-800 shadow-sm transition-all ${file.isFavorite ? 'text-amber-500' : 'text-slate-500 hover:text-amber-500'}`}
              >
                <Star size={20} fill={file.isFavorite ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="w-full h-full flex items-center justify-center">
              {file.type === 'image' && file.url ? (
                <img src={file.url} alt={file.name} className="max-w-full max-h-full object-contain rounded-xl shadow-lg" />
              ) : file.type === 'video' ? (
                <div className="relative group w-full h-full flex items-center justify-center">
                   <div className="aspect-video w-full max-w-2xl bg-slate-200 dark:bg-slate-800 rounded-3xl flex items-center justify-center relative overflow-hidden">
                      <img src={file.thumbnailUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-50 blur-sm" />
                      <button className="w-20 h-20 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-2xl relative z-10 transition-transform group-hover:scale-110">
                        <Play size={32} className="ml-1" />
                      </button>
                      <div className="absolute bottom-4 right-4 z-10">
                        <button className="p-2 bg-black/50 backdrop-blur-md text-white rounded-lg">
                          <Maximize2 size={16} />
                        </button>
                      </div>
                   </div>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <div className="w-32 h-32 rounded-3xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center mb-6">
                    <Database size={64} className="text-slate-400" />
                  </div>
                  <h4 className="text-xl font-bold text-slate-800 dark:text-white uppercase tracking-wider">{file.extension}</h4>
                  <p className="text-slate-500 dark:text-slate-400 mt-2">No interactive preview available</p>
                  <button 
                    onClick={handleDownload}
                    className="mt-6 px-8 py-3 bg-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all"
                  >
                    Download to View
                  </button>
                </div>
              )}
            </div>
            
            <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4 px-6 md:hidden">
               <button 
                onClick={handleDownload}
                className="flex-1 bg-blue-600 text-white py-3 rounded-2xl font-bold"
              >
                Download
              </button>
               <button 
                onClick={handleShare}
                className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 py-3 rounded-2xl font-bold"
              >
                Share
              </button>
            </div>
          </div>

          {/* Details Sidebar */}
          <div className="w-full md:w-[24rem] h-full bg-white dark:bg-slate-900 flex flex-col p-8 overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-bold text-slate-800 dark:text-white">Details</h3>
              <button 
                onClick={onClose}
                className="hidden md:flex p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-8">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">File Name</p>
                <h4 className="text-lg font-bold text-slate-800 dark:text-white break-all">{file.name}</h4>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <Database size={10} /> Type
                  </p>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase">{file.extension}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <Info size={10} /> Size
                  </p>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-500">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Created At</p>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{new Date(file.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-500">
                    <AlignLeft size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Description</p>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
                      {file.description || 'No description provided.'}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
                  <Tag size={10} /> Tags
                </p>
                <div className="flex flex-wrap gap-2">
                  {file.tags.map((tag, idx) => (
                    <span key={idx} className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg text-xs font-bold">
                      {tag}
                    </span>
                  ))}
                  <button className="px-3 py-1 border border-dashed border-slate-200 dark:border-slate-700 text-slate-400 rounded-lg text-xs font-bold hover:border-blue-500 hover:text-blue-500 transition-all">
                    + Add Tag
                  </button>
                </div>
              </div>

              <div className="mt-auto pt-8 border-t border-slate-100 dark:border-slate-800">
                <button 
                  onClick={() => { moveToTrash(file.id); onClose(); }}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/10 dark:text-red-400 dark:hover:bg-red-900/20 rounded-2xl font-bold transition-all"
                >
                  <Trash2 size={18} /> Move to Trash
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
