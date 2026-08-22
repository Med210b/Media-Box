import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, Download, X, CheckSquare, Square, FileArchive, Loader2, FolderInput, Copy, Eye } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const BatchActionBar: React.FC = () => {
  const { 
    selectedIds, 
    clearSelection, 
    batchDelete, 
    batchDownload,
    batchDownloadZip,
    isZipping,
    files,
    activeSection,
    currentFolderId,
    selectAll,
    setIsMoveToModalOpen,
    setMoveToModalConfig,
    openPreview
  } = useApp();

  if (selectedIds.length === 0) return null;

  const handlePreview = () => {
    const selectedFiles = files.filter(f => selectedIds.includes(f.id));
    openPreview(selectedFiles);
  };

  // Calculate current viewable files for "Select All"
  const currentViewFiles = files.filter(f => {
    if (activeSection === 'trash') return f.isDeleted;
    if (f.isDeleted) return false;
    if (activeSection === 'favorites') return f.isFavorite;
    if (activeSection === 'recent') return true; // Simple logic
    if (activeSection === 'files') return f.folderId === currentFolderId;
    return true;
  });

  const allSelected = currentViewFiles.length > 0 && currentViewFiles.every(f => selectedIds.includes(f.id));

  const handleSelectAll = () => {
    if (allSelected) {
      clearSelection();
    } else {
      selectAll(currentViewFiles.map(f => f.id));
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50"
      >
        <div className="w-[calc(100vw-2rem)] max-w-3xl bg-slate-900 text-white px-4 py-3 sm:px-6 sm:py-4 rounded-3xl shadow-2xl flex flex-wrap items-center gap-3 sm:gap-6">
          <div className="flex items-center gap-3 sm:gap-4 sm:pr-6 sm:border-r border-slate-700">
            <button 
              onClick={handleSelectAll}
              className="p-1 rounded hover:bg-slate-800 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
              title={allSelected ? "Deselect All" : "Select All"}
            >
              {allSelected ? <CheckSquare size={20} className="text-blue-400" /> : <Square size={20} />}
            </button>
            <div className="flex flex-col">
              <span className="text-sm font-bold">{selectedIds.length} items selected</span>
              <button 
                onClick={clearSelection}
                className="text-[10px] font-bold text-slate-400 hover:text-white uppercase tracking-widest text-left focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:outline-none rounded"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center gap-1 sm:gap-2">
            <button 
              onClick={handlePreview}
              className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-slate-800 transition-all text-sm font-bold focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
            >
              <Eye size={18} className="text-amber-400" />
              <span className="hidden lg:inline">Preview</span>
            </button>
            <button 
              onClick={batchDownload}
              className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-slate-800 transition-all text-sm font-bold focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
            >
              <Download size={18} />
              <span className="hidden lg:inline">Download</span>
            </button>
            <button 
              onClick={() => { setMoveToModalConfig({ fileIds: selectedIds, mode: 'move' }); setIsMoveToModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-slate-800 transition-all text-sm font-bold focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
            >
              <FolderInput size={18} className="text-blue-400" />
              <span className="hidden lg:inline">Move</span>
            </button>
            <button 
              onClick={() => { setMoveToModalConfig({ fileIds: selectedIds, mode: 'copy' }); setIsMoveToModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-slate-800 transition-all text-sm font-bold focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
            >
              <Copy size={18} className="text-green-400" />
              <span className="hidden lg:inline">Copy</span>
            </button>
            <button 
              onClick={batchDownloadZip}
              disabled={isZipping}
              className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-slate-800 transition-all text-sm font-bold focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isZipping ? <Loader2 size={18} className="animate-spin" /> : <FileArchive size={18} className="text-indigo-400" />}
              <span className="hidden lg:inline">{isZipping ? 'Zipping...' : 'Download Zip'}</span>
            </button>
            <button 
              onClick={batchDelete}
              className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-red-900/50 text-red-400 transition-all text-sm font-bold focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
            >
              <Trash2 size={18} />
              <span className="hidden lg:inline">{activeSection === 'trash' ? 'Delete Permanently' : 'Trash'}</span>
            </button>
          </div>

          <button 
            onClick={clearSelection}
            className="ml-auto p-2 rounded-xl hover:bg-slate-800 transition-colors text-slate-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
          >
            <X size={20} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
