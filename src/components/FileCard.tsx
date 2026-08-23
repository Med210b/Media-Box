import React from 'react';
import { 
  FileText, 
  Image as ImageIcon, 
  Film, 
  FileCode, 
  MoreVertical, 
  Download, 
  Share2, 
  Edit3, 
  FolderInput, 
  Copy, 
  Star, 
  Trash2, 
  Info,
  Eye,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileMetadata, ViewMode } from '../types';
import { useApp } from '../contexts/AppContext';
import { triggerDownload } from '../utils/download';

export const FileCard: React.FC<{ file: FileMetadata; viewMode: ViewMode; onSelect: () => void }> = ({ file, viewMode, onSelect }) => {
  const { 
    toggleFavorite, 
    moveToTrash,
    restoreFromFile,
    deletePermanently,
    renameFile,
    setSelectedFile,
    setIsShareModalOpen,
    setIsMoveToModalOpen,
    setMoveToModalConfig,
    setPreviewFiles,
    setCurrentPreviewIndex,
    selectedIds,
    toggleSelect
  } = useApp();

  const handlePreview = () => {
    setPreviewFiles([file]);
    setCurrentPreviewIndex(0);
  };

  const isSelected = selectedIds.includes(file.id);

  const [showMenu, setShowMenu] = React.useState(false);
  const [openUpwards, setOpenUpwards] = React.useState(false);
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);

  const toggleMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!showMenu && menuButtonRef.current) {
      const rect = menuButtonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const menuHeight = 350; // Approximate height of the menu
      setOpenUpwards(spaceBelow < menuHeight);
    }
    setShowMenu(!showMenu);
  };

  const getFileIcon = () => {
    switch (file.type) {
      case 'image': return <ImageIcon className="text-blue-500" size={24} />;
      case 'video': return <Film className="text-purple-500" size={24} />;
      case 'pdf': return <FileText className="text-red-500" size={24} />;
      case 'document': return <FileCode className="text-green-500" size={24} />;
      default: return <FileText className="text-slate-400" size={24} />;
    }
  };

  const handleDownload = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    triggerDownload(file.url, file.name);
  };

  const handleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleSelect(file.id);
  };

  const handleDragStart = (e: React.DragEvent) => {
    if (isSelected && selectedIds.length > 1) {
      e.dataTransfer.setData('fileIds', JSON.stringify(selectedIds));
    } else {
      e.dataTransfer.setData('fileId', file.id);
    }
    e.dataTransfer.effectAllowed = 'move';
    
    // Create a ghost element for multi-drag
    if (isSelected && selectedIds.length > 1) {
      const ghost = document.createElement('div');
      ghost.style.padding = '8px 16px';
      ghost.style.background = '#3b82f6';
      ghost.style.color = 'white';
      ghost.style.borderRadius = '12px';
      ghost.style.fontWeight = 'bold';
      ghost.style.fontSize = '12px';
      ghost.style.position = 'absolute';
      ghost.style.top = '-1000px';
      ghost.innerText = `Moving ${selectedIds.length} items`;
      document.body.appendChild(ghost);
      e.dataTransfer.setDragImage(ghost, 0, 0);
      setTimeout(() => document.body.removeChild(ghost), 0);
    }
  };

  const menuItems = [
    { label: 'Preview', icon: Eye, action: onSelect },
    { label: 'Download', icon: Download, action: handleDownload },
    { label: 'Share', icon: Share2, action: () => { setSelectedFile(file); setIsShareModalOpen(true); } },
    { label: 'Rename', icon: Edit3, action: () => {
      const newName = window.prompt('Enter a new file name', file.name);
      if (newName?.trim() && newName.trim() !== file.name) renameFile(file.id, newName.trim());
    } },
    { label: 'Move', icon: FolderInput, action: () => { setMoveToModalConfig({ fileIds: [file.id], mode: 'move' }); setIsMoveToModalOpen(true); } },
    { label: 'Copy', icon: Copy, action: () => { setMoveToModalConfig({ fileIds: [file.id], mode: 'copy' }); setIsMoveToModalOpen(true); } },
    { label: file.isFavorite ? 'Remove from Favorites' : 'Add to Favorites', icon: Star, action: () => toggleFavorite(file.id), active: file.isFavorite },
    { label: 'Details', icon: Info, action: handlePreview },
    ...(file.isDeleted ? [
      { label: 'Restore', icon: Edit3, action: () => restoreFromFile(file.id) },
      { label: 'Delete Permanently', icon: Trash2, action: () => deletePermanently(file.id), danger: true },
    ] : [
      { label: 'Delete', icon: Trash2, action: () => moveToTrash(file.id), danger: true },
    ])
  ];

  if (viewMode === 'list') {
    return (
      <div 
        className={`group flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors border-b border-slate-100 dark:border-slate-800 last:border-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:bg-blue-50/30 dark:focus-visible:bg-blue-900/10 first:rounded-t-[1.5rem] last:rounded-b-[1.5rem] ${isSelected ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}`} 
        onClick={onSelect}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); } }}
        draggable="true"
        onDragStart={handleDragStart}
        tabIndex={0}
      >
        <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button 
            onClick={handleSelect}
            className={`w-5 h-5 rounded border transition-all flex items-center justify-center focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600 hover:border-blue-400'}`}
          >
            {isSelected && <Check size={14} strokeWidth={3} />}
          </button>
          <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
            {file.thumbnailUrl ? (
              <img src={file.thumbnailUrl} alt="" className="w-full h-full object-cover" />
            ) : getFileIcon()}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">{file.name}</p>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{file.extension} • {(file.size / (1024 * 1024)).toFixed(1)} MB</p>
        </div>
        <div className="hidden md:block px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">
          {file.category}
        </div>
        <div className="hidden lg:block text-xs text-slate-400">
          {new Date(file.updatedAt).toLocaleDateString()}
        </div>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button 
            onClick={() => toggleFavorite(file.id)}
            className={`p-2 rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:opacity-100 ${file.isFavorite ? 'text-amber-400' : 'text-slate-300 hover:text-slate-400 opacity-0 group-hover:opacity-100'}`}
          >
            <Star size={18} fill={file.isFavorite ? 'currentColor' : 'none'} />
          </button>
          {file.isDeleted && (
            <button 
              onClick={() => deletePermanently(file.id)}
              className="p-2 text-red-500 hover:text-red-600 transition-colors focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none rounded-lg"
              title="Delete Permanently"
            >
              <Trash2 size={18} />
            </button>
          )}
          <div className="relative">
            <button 
              ref={menuButtonRef}
              onClick={toggleMenu}
              className="p-2 text-slate-300 hover:text-slate-600 dark:hover:text-slate-300 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none rounded-lg"
            >
              <MoreVertical size={18} />
            </button>
            
            <AnimatePresence>
              {showMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: openUpwards ? 10 : -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: openUpwards ? 10 : -10 }}
                    className={`absolute right-0 ${openUpwards ? 'bottom-full mb-2' : 'top-full mt-1'} w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-1 z-50 overflow-hidden`}
                  >
                    {menuItems.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={(e) => { e.stopPropagation(); item.action(); setShowMenu(false); }}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-xs rounded-xl transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset ${
                          item.danger 
                            ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10' 
                            : item.active
                            ? 'text-amber-600 bg-amber-50 dark:bg-amber-900/10'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                        }`}
                      >
                        <item.icon size={16} />
                        {item.label}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      layout
      whileHover={{ y: -4 }}
      draggable="true"
      onDragStartCapture={handleDragStart}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); } }}
      className={`group relative bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-xl p-3 shadow-sm transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${isSelected ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-50/30 dark:bg-blue-900/10' : 'border-slate-100 hover:border-blue-200'}`}
      onClick={onSelect}
      tabIndex={0}
    >
      <div className="relative aspect-[4/3] rounded-lg bg-slate-50 dark:bg-slate-900/50 flex items-center justify-center overflow-hidden mb-3 border border-slate-50 dark:border-slate-800">
        <div className="absolute top-2 left-2 z-10" onClick={(e) => e.stopPropagation()}>
          <button 
            onClick={handleSelect}
            className={`w-5 h-5 rounded border transition-all flex items-center justify-center shadow-sm focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:opacity-100 ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white/80 dark:bg-slate-900/80 border-slate-300 dark:border-slate-600 hover:border-blue-400 opacity-0 group-hover:opacity-100'}`}
          >
            {isSelected && <Check size={14} strokeWidth={3} />}
          </button>
        </div>
        {file.thumbnailUrl ? (
          <img src={file.thumbnailUrl} alt={file.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
        ) : (
          <div className="flex flex-col items-center gap-2">
            {getFileIcon()}
            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{file.extension}</span>
          </div>
        )}
        
        <div className="absolute top-2 right-2 flex flex-col gap-1 translate-x-12 group-hover:translate-x-0 transition-transform duration-300" onClick={(e) => e.stopPropagation()}>
          <button 
            onClick={() => toggleFavorite(file.id)}
            className={`p-2 rounded-lg backdrop-blur-md shadow-sm transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:opacity-100 focus-visible:translate-x-0 ${file.isFavorite ? 'bg-amber-400 text-white' : 'bg-white/80 dark:bg-slate-800/80 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
          >
            <Star size={14} fill={file.isFavorite ? 'currentColor' : 'none'} />
          </button>
          {file.isDeleted && (
            <button 
              onClick={() => deletePermanently(file.id)}
              className="p-2 rounded-lg backdrop-blur-md shadow-sm bg-red-500 text-white hover:bg-red-600 transition-all active:scale-90 focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:outline-none focus-visible:opacity-100 focus-visible:translate-x-0"
              title="Delete Permanently"
            >
              <Trash2 size={14} />
            </button>
          )}
          
          <div className="relative">
            <button 
              ref={menuButtonRef}
              onClick={toggleMenu}
              className="p-2 rounded-lg backdrop-blur-md bg-white/80 dark:bg-slate-800/80 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 shadow-sm transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:opacity-100 focus-visible:translate-x-0"
            >
              <MoreVertical size={14} />
            </button>
            
            <AnimatePresence>
              {showMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: openUpwards ? 10 : -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: openUpwards ? 10 : -10 }}
                    className={`absolute right-0 ${openUpwards ? 'bottom-full mb-2' : 'top-full mt-1'} w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-1 z-50 overflow-hidden`}
                  >
                    {menuItems.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={(e) => { e.stopPropagation(); item.action(); setShowMenu(false); }}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-xs rounded-xl transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset ${
                          item.danger 
                            ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10' 
                            : item.active
                            ? 'text-amber-600 bg-amber-50 dark:bg-amber-900/10'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                        }`}
                      >
                        <item.icon size={16} />
                        {item.label}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      
      <div className="px-1">
        <h4 className="text-sm font-bold text-slate-800 dark:text-white truncate mb-0.5">{file.name}</h4>
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
          <div className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-900 rounded-md text-[9px] font-black text-slate-400 uppercase tracking-tighter">
            {file.extension}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
