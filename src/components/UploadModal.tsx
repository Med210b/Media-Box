import React, { useState, useCallback, useEffect, useRef } from 'react';
import { X, Upload, File, CheckCircle2, AlertCircle, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { useApp } from '../contexts/AppContext';

export const UploadModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { uploadFiles } = useApp();
  const [files, setFiles] = useState<{ id: string, name: string, size: number, status: 'uploading' | 'completed' | 'error', progress: number }[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const intervalsRef = useRef(new Map<string, ReturnType<typeof setInterval>>());

  const cancelUploads = useCallback(() => {
    intervalsRef.current.forEach(interval => clearInterval(interval));
    intervalsRef.current.clear();
  }, []);

  useEffect(() => cancelUploads, [cancelUploads]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files) {
      const droppedFiles = Array.from(e.dataTransfer.files) as File[];
      handleFiles(droppedFiles);
    }
  }, []);

  const handleFiles = (newFiles: File[]) => {
    const prepared = newFiles.map(f => ({
      id: Math.random().toString(36).substr(2, 9),
      name: f.name,
      size: f.size,
      status: 'uploading' as const,
      progress: 0
    }));

    setFiles(prev => [...prepared, ...prev]);

    // Simulate upload and then add to context
    prepared.forEach((f, index) => {
      let prog = 0;
      const interval = setInterval(() => {
        prog += Math.random() * 30;
        if (prog >= 100) {
          prog = 100;
          clearInterval(interval);
          intervalsRef.current.delete(f.id);
          setFiles(current => current.map(item => item.id === f.id ? { ...item, status: 'completed', progress: 100 } : item));
          
          // Actually "upload" it to our state
          uploadFiles([newFiles[index]]);
        } else {
          setFiles(current => current.map(item => item.id === f.id ? { ...item, progress: prog } : item));
        }
      }, 300);
      intervalsRef.current.set(f.id, interval);
    });
  };

  const handleClose = () => {
    cancelUploads();
    setFiles([]);
    onClose();
  };

  const handleFinish = () => {
    cancelUploads();
    setFiles([]);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={handleClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-white">Upload Files</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Add new assets to your MediaBox</p>
                </div>
                <button 
                  onClick={handleClose}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                className={`relative border-2 border-dashed rounded-[2rem] p-12 flex flex-col items-center justify-center text-center transition-all duration-300 ${
                  isDragging 
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 scale-[0.98]' 
                    : 'border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600'
                }`}
              >
                <div className={`p-6 rounded-3xl mb-4 transition-transform duration-500 ${isDragging ? 'bg-blue-500 text-white scale-110 rotate-6' : 'bg-blue-50 dark:bg-blue-900/20 text-blue-500'}`}>
                  <Upload size={48} />
                </div>
                <p className="text-lg font-bold text-slate-800 dark:text-white">Drag & drop files here</p>
                <p className="text-sm text-slate-400 mt-1">or browse from your device</p>
                
                <input 
                  type="file" 
                  multiple 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={(e) => e.target.files && handleFiles(Array.from(e.target.files))}
                />
              </div>

              {files.length > 0 && (
                <div className="mt-8 space-y-4 max-h-[16rem] overflow-y-auto custom-scrollbar pr-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Upload Queue ({files.length})</p>
                    <button onClick={() => { cancelUploads(); setFiles([]); }} className="text-[10px] font-bold text-red-500 uppercase tracking-widest hover:text-red-600">Clear All</button>
                  </div>
                  
                  {files.map((file) => (
                    <div key={file.id} className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <div className="p-2 rounded-xl bg-white dark:bg-slate-900 text-slate-400 shadow-sm">
                        <File size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-xs font-bold text-slate-800 dark:text-white truncate pr-2">{file.name}</p>
                          <span className="text-[10px] font-bold text-slate-400">{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                        </div>
                        <div className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${file.progress}%` }}
                            className={`h-full rounded-full ${file.status === 'error' ? 'bg-red-500' : 'bg-blue-600'}`}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {file.status === 'completed' ? (
                          <CheckCircle2 size={18} className="text-green-500" />
                        ) : file.status === 'error' ? (
                          <AlertCircle size={18} className="text-red-500" />
                        ) : (
                          <span className="text-[10px] font-bold text-blue-600">{Math.round(file.progress)}%</span>
                        )}
                        <button 
                          onClick={() => { const interval = intervalsRef.current.get(file.id); if (interval) clearInterval(interval); intervalsRef.current.delete(file.id); setFiles(prev => prev.filter(f => f.id !== file.id)); }}
                          className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-8 flex gap-4">
                <button 
                  onClick={handleClose}
                  className="flex-1 py-4 px-6 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleFinish}
                  className="flex-1 py-4 px-6 bg-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={files.some(f => f.status === 'uploading')}
                >
                  Finish
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
