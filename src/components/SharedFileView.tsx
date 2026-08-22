
import React, { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { FileMetadata } from '../types';
import { Download, Share2, ArrowLeft, Shield, FileText, File as FileIcon, Image as ImageIcon, Video as VideoIcon, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';
import { fileService } from '../services/fileService';

export const SharedFileView: React.FC<{ shareId: string }> = ({ shareId }) => {
  const { files } = useApp();
  const [file, setFile] = useState<FileMetadata | null>(null);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);

  useEffect(() => {
    const foundFile = files.find(f => f.id === shareId);
    if (foundFile) {
      setFile(foundFile);
      
      const resolve = async () => {
        const url = await fileService.resolveFileUrl(foundFile);
        setResolvedUrl(url);
      };
      
      resolve();
    }
  }, [shareId, files]);

  if (!file) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950 p-6 text-center">
        <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-3xl flex items-center justify-center text-red-600 dark:text-red-400 mb-6 shadow-xl">
          <Shield size={40} />
        </div>
        <h1 className="text-2xl font-black text-slate-800 dark:text-white mb-3">Secure Link Expired</h1>
        <p className="text-slate-500 dark:text-slate-400 max-w-xs font-medium leading-relaxed">
          This secure sharing link is no longer active or the file has been moved.
        </p>
      </div>
    );
  }

  const handleDownload = () => {
    if (!resolvedUrl) return;
    const link = document.createElement('a');
    link.href = resolvedUrl;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans selection:bg-blue-100 dark:selection:bg-blue-900">
      {/* Ultra-minimal Header */}
      <header className="fixed top-0 left-0 right-0 z-50 p-6 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-2 pr-6 rounded-2xl border border-white/20 shadow-2xl pointer-events-auto">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
            <Share2 size={20} />
          </div>
          <div>
            <h2 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">MediaBox</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Shared Securely</p>
          </div>
        </div>
        
        <button 
          onClick={handleDownload}
          className="px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl text-sm font-black hover:scale-105 active:scale-95 transition-all shadow-2xl pointer-events-auto flex items-center gap-2"
        >
          <Download size={18} />
          Download File
        </button>
      </header>

      {/* Raw Preview Focus */}
      <main className="flex-1 flex items-center justify-center p-4 md:p-12 lg:p-24 pt-28">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-5xl aspect-square md:aspect-video bg-white dark:bg-slate-900 rounded-[3rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] dark:shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col relative"
        >
          <div className="flex-1 bg-slate-50 dark:bg-slate-800/30 flex items-center justify-center relative group">
            {resolvedUrl ? (
              <>
                {file.type === 'image' && (
                  <img 
                    src={resolvedUrl} 
                    alt={file.name} 
                    className="w-full h-full object-contain p-4 transition-transform duration-700 group-hover:scale-[1.02]" 
                  />
                )}
                {file.type === 'video' && (
                  <video 
                    src={resolvedUrl} 
                    controls 
                    className="w-full h-full"
                    autoPlay
                    muted
                  />
                )}
                {(file.type === 'pdf' || file.type === 'document' || file.type === 'other') && (
                  <div className="flex flex-col items-center gap-6 p-12 text-center">
                    <div className="w-32 h-32 rounded-[2.5rem] bg-white dark:bg-slate-800 flex items-center justify-center text-blue-500 shadow-2xl border border-slate-100 dark:border-slate-700">
                      {file.type === 'pdf' ? <FileText size={64} /> : <FileIcon size={64} />}
                    </div>
                    <div>
                      <p className="text-xl font-black text-slate-800 dark:text-white mb-2">No Visual Preview</p>
                      <p className="text-sm text-slate-400 font-medium">Use the download button to view this file locally.</p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="animate-pulse flex flex-col items-center gap-4">
                <div className="w-20 h-20 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
                <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded-full" />
              </div>
            )}
            
            {/* Overlay Info */}
            <div className="absolute bottom-0 left-0 right-0 p-8 pt-20 bg-gradient-to-t from-white dark:from-slate-900 to-transparent flex items-end justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center text-blue-500 border border-slate-100 dark:border-slate-700 shadow-xl">
                  {file.type === 'image' ? <ImageIcon size={24} /> : file.type === 'video' ? <VideoIcon size={24} /> : <FileText size={24} />}
                </div>
                <div>
                  <h1 className="text-lg font-black text-slate-900 dark:text-white truncate max-w-[200px] md:max-w-md">
                    {file.name}
                  </h1>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">
                      {file.extension}
                    </span>
                    <span className="w-1 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                <Shield size={14} className="text-blue-500" />
                <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Encrypted Preview</span>
              </div>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Footer Branding */}
      <footer className="p-8 flex flex-col items-center gap-4">
        <div className="flex items-center gap-2 opacity-30 grayscale brightness-0 dark:invert">
          <div className="w-6 h-6 bg-slate-900 rounded-lg flex items-center justify-center text-white">
            <ExternalLink size={14} />
          </div>
          <span className="text-xs font-black uppercase tracking-[0.3em]">MediaBox</span>
        </div>
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">
          End-to-End Secure File Transmission
        </p>
      </footer>
    </div>
  );
};

