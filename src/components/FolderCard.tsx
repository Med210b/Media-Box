import React, { useState } from 'react';
import { Folder as FolderIcon, MoreVertical, Edit3, FolderInput, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Folder } from '../types';
import { useApp } from '../contexts/AppContext';

export const FolderCard: React.FC<{ folder: Folder; onClick: () => void }> = ({ folder, onClick }) => {
  const { moveFile, batchMove, moveFolder, renameFolder, deleteFolder } = useApp();
  const [showMenu, setShowMenu] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('folderId', folder.id);
    e.dataTransfer.effectAllowed = 'move';
    
    // Create a ghost element for folder drag
    const ghost = document.createElement('div');
    ghost.style.padding = '8px 16px';
    ghost.style.background = '#3b82f6';
    ghost.style.color = 'white';
    ghost.style.borderRadius = '12px';
    ghost.style.fontWeight = 'bold';
    ghost.style.fontSize = '12px';
    ghost.style.position = 'absolute';
    ghost.style.top = '-1000px';
    ghost.innerText = `Moving folder: ${folder.name}`;
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => document.body.removeChild(ghost), 0);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const fileIdsJson = e.dataTransfer.getData('fileIds');
    const fileId = e.dataTransfer.getData('fileId');
    const draggedFolderId = e.dataTransfer.getData('folderId');

    if (draggedFolderId) {
      if (draggedFolderId !== folder.id) {
        // Prevent moving folder into itself handled in moveFolder logic
        moveFolder(draggedFolderId, folder.id);
      }
    } else if (fileIdsJson) {
      try {
        const fileIds = JSON.parse(fileIdsJson);
        batchMove(fileIds, folder.id);
      } catch (err) {
        console.error('Failed to parse fileIds', err);
      }
    } else if (fileId) {
      moveFile(fileId, folder.id);
    }
  };

  return (
    <motion.div
      layout
      draggable
      onDragStartCapture={handleDragStart}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      className={`group relative border rounded-xl p-4 shadow-sm transition-all cursor-pointer flex items-center gap-4 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
        isDragOver 
          ? 'bg-blue-50 dark:bg-blue-900/40 border-blue-500 dark:border-blue-400 ring-4 ring-blue-100 dark:ring-blue-900/60 scale-[1.05] z-20 shadow-xl' 
          : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-blue-200'
      }`}
      onClick={onClick}
      tabIndex={0}
    >
      <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
        <FolderIcon size={24} fill="currentColor" fillOpacity={0.1} />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-bold text-slate-800 dark:text-white truncate">
          {folder.name}
        </h4>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          {new Date(folder.updatedAt).toLocaleDateString()}
        </p>
      </div>
      
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button 
          onClick={() => setShowMenu(!showMenu)}
          className="p-1 text-slate-300 hover:text-slate-600 dark:hover:text-slate-300 opacity-0 group-hover:opacity-100 transition-all"
        >
          <MoreVertical size={16} />
        </button>
        <AnimatePresence>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-1 z-50 overflow-hidden"
              >
                <button onClick={() => { const name = window.prompt('Enter a new folder name', folder.name); if (name) renameFolder(folder.id, name); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg">
                  <Edit3 size={14} /> Rename
                </button>
                <button onClick={() => { moveFolder(folder.id, null); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg">
                  <FolderInput size={14} /> Move
                </button>
                <button onClick={() => { if (window.confirm(`Delete “${folder.name}”? Files inside will be moved to My Files.`)) deleteFolder(folder.id); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 text-[10px] font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg">
                  <Trash2 size={14} /> Delete
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
