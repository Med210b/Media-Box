import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  ArrowLeft,
  Upload, 
  LayoutGrid, 
  List, 
  ChevronRight, 
  Filter, 
  ArrowUpDown,
  Search,
  MoreVertical,
  FolderPlus,
  FileUp,
  X,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { FileCard } from './FileCard';
import { FolderCard } from './FolderCard';
import { BatchActionBar } from './BatchActionBar';
import { CheckSquare, Square } from 'lucide-react';
import { FileMetadata } from '../types';

export const FileManager: React.FC = () => {
  const { 
    files, 
    folders, 
    currentFolderId, 
    setCurrentFolderId, 
    viewMode, 
    setViewMode, 
    activeSection,
    activeCategory,
    setActiveSection,
    searchQuery,
    setSelectedFile,
    setIsUploadModalOpen,
    setIsCreateFolderModalOpen,
    emptyTrash,
    moveFile,
    moveFolder,
    batchMove,
    selectedIds,
    selectAll,
    clearSelection,
    openPreview
  } = useApp();

  const handleBreadcrumbDrop = (e: React.DragEvent, targetId: string | null) => {
    e.preventDefault();
    const fileIdsJson = e.dataTransfer.getData('fileIds');
    const fileId = e.dataTransfer.getData('fileId');
    const folderId = e.dataTransfer.getData('folderId');

    if (folderId) {
      moveFolder(folderId, targetId);
    } else if (fileIdsJson) {
      try {
        const fileIds = JSON.parse(fileIdsJson);
        batchMove(fileIds, targetId);
      } catch (err) {
        console.error('Failed to parse fileIds', err);
      }
    } else if (fileId) {
      moveFile(fileId, targetId);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [alphaFilter, setAlphaFilter] = useState<string | null>(null);
  const [showNewMenu, setShowNewMenu] = useState(false);

  const alphabet = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  // Breadcrumbs calculation
  const breadcrumbs = useMemo(() => {
    const crumbs = [{ id: null, name: 'My Files' }];
    if (activeSection === 'favorites') return [{ id: 'favorites', name: 'Favorites' }];
    if (activeSection === 'recent') return [{ id: 'recent', name: 'Recent' }];
    if (activeSection === 'shared') return [{ id: 'shared', name: 'Shared' }];
    if (activeSection === 'trash') return [{ id: 'trash', name: 'Trash' }];
    if (activeSection === 'category') return [{ id: 'category', name: activeCategory || 'Category' }];

    if (!currentFolderId) return crumbs;

    const path = [];
    let currentId = currentFolderId;
    while (currentId) {
      const folder = folders.find(f => f.id === currentId);
      if (folder) {
        path.unshift({ id: folder.id, name: folder.name });
        currentId = folder.parentId as any;
      } else {
        break;
      }
    }
    return [...crumbs, ...path];
  }, [currentFolderId, folders, activeSection, activeCategory]);

  const filteredFolders = useMemo(() => {
    if (activeSection !== 'files' && activeSection !== 'dashboard' && activeSection !== 'category') return [];
    
    return folders.filter(f => {
      const matchesParent = f.parentId === currentFolderId;
      const matchesCategory = activeSection === 'category' ? f.category === activeCategory : true;
      const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesAlpha = alphaFilter === '#' 
        ? !/^[a-zA-Z]/.test(f.name) 
        : alphaFilter 
        ? f.name.toUpperCase().startsWith(alphaFilter) 
        : true;
      
      return matchesParent && matchesCategory && matchesSearch && matchesAlpha;
    });
  }, [folders, currentFolderId, activeSection, activeCategory, searchQuery, alphaFilter]);

  const filteredFiles = useMemo(() => {
    let baseFiles = files.filter(f => !f.isDeleted);
    
    if (activeSection === 'favorites') {
      baseFiles = baseFiles.filter(f => f.isFavorite);
    } else if (activeSection === 'recent') {
      baseFiles = [...baseFiles].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 20);
    } else if (activeSection === 'trash') {
      baseFiles = files.filter(f => f.isDeleted);
    } else if (activeSection === 'category') {
      baseFiles = baseFiles.filter(f => f.category === activeCategory && f.folderId === currentFolderId);
    } else if (activeSection === 'files') {
      baseFiles = baseFiles.filter(f => f.folderId === currentFolderId);
    }

    return baseFiles.filter(f => {
      const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          f.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesAlpha = alphaFilter === '#' 
        ? !/^[a-zA-Z]/.test(f.name) 
        : alphaFilter 
        ? f.name.toUpperCase().startsWith(alphaFilter) 
        : true;
      
      return matchesSearch && matchesAlpha;
    }).sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') comparison = a.name.localeCompare(b.name);
      if (sortBy === 'date') comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      if (sortBy === 'size') comparison = a.size - b.size;
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [files, activeSection, activeCategory, currentFolderId, searchQuery, alphaFilter, sortBy, sortOrder]);

  const allSelected = filteredFiles.length > 0 && filteredFiles.every(f => selectedIds.includes(f.id));

  const handleSelectAllToggle = () => {
    if (allSelected) {
      clearSelection();
    } else {
      selectAll(filteredFiles.map(f => f.id));
    }
  };

  const handleBack = () => {
    if (!currentFolderId) return;
    const currentFolder = folders.find(folder => folder.id === currentFolderId);
    setCurrentFolderId(currentFolder?.parentId ?? null);
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          {currentFolderId && (
            <button
              onClick={handleBack}
              className="mt-1 shrink-0 p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
              aria-label="Go back to the previous folder"
              title="Back"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <div className="min-w-0">
          <nav className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={idx}>
                <button 
                  onClick={() => {
                    if (crumb.id === null || folders.some(f => f.id === crumb.id)) {
                      setCurrentFolderId(crumb.id);
                    } else if (crumb.id && ['favorites', 'recent', 'shared', 'trash'].includes(crumb.id)) {
                      setActiveSection(crumb.id as any);
                    }
                  }}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleBreadcrumbDrop(e, crumb.id)}
                  className={`hover:text-blue-600 transition-colors p-1 rounded focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${idx === breadcrumbs.length - 1 ? 'text-blue-600' : ''} hover:bg-blue-50 dark:hover:bg-blue-900/20`}
                >
                  {crumb.name}
                </button>
                {idx < breadcrumbs.length - 1 && <ChevronRight size={10} />}
              </React.Fragment>
            ))}
          </nav>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {breadcrumbs[breadcrumbs.length - 1].name}
          </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={handleSelectAllToggle}
            className={`p-2 rounded-xl transition-all flex items-center gap-2 text-sm font-bold focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${allSelected ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
            title="Select All"
          >
            {allSelected ? <CheckSquare size={18} /> : <Square size={18} />}
            <span className="hidden md:inline">Select All</span>
          </button>

          {activeSection === 'trash' && filteredFiles.length > 0 && (
            <button 
              onClick={emptyTrash}
              className="bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 px-5 py-2.5 rounded-full font-bold text-sm flex items-center gap-2 hover:bg-red-100 transition-all shadow-sm active:scale-95 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
            >
              <Trash2 size={18} /> Empty Trash
            </button>
          )}

          <div className="relative">
            <button 
              onClick={() => setShowNewMenu(!showNewMenu)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-full font-bold text-sm flex items-center gap-2 shadow-sm transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:outline-none"
            >
              <Plus size={18} /> New
            </button>
            <AnimatePresence>
              {showNewMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowNewMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-2 z-50 overflow-hidden"
                  >
                    <button 
                      onClick={() => { setIsCreateFolderModalOpen(true); setShowNewMenu(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-xl transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset"
                    >
                      <FolderPlus size={18} className="text-blue-500" />
                      New Folder
                    </button>
                    <button 
                      onClick={() => { setIsUploadModalOpen(true); setShowNewMenu(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-xl transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset"
                    >
                      <FileUp size={18} className="text-indigo-500" />
                      Upload File
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
          
          <button 
            onClick={() => setIsUploadModalOpen(true)}
            className="bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 px-5 py-2.5 rounded-full font-bold text-sm flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
          >
            <Upload size={18} /> Upload
          </button>
        </div>
      </div>

      {/* Filters & Navigation */}
      <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide no-scrollbar">
            <button 
              onClick={() => setAlphaFilter(null)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${alphaFilter === null ? 'bg-blue-600 text-white' : 'bg-transparent text-slate-400 hover:text-slate-600'}`}
            >
              All
            </button>
            {alphabet.map(letter => (
              <button
                key={letter}
                onClick={() => setAlphaFilter(letter)}
                className={`px-2 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${alphaFilter === letter ? 'text-blue-600' : 'text-slate-400 hover:text-blue-600'}`}
              >
                {letter}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <div className="flex items-center bg-slate-100 dark:bg-slate-900 rounded-full p-1">
              <button 
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-full transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${viewMode === 'grid' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <LayoutGrid size={16} />
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-full transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${viewMode === 'list' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <List size={16} />
              </button>
            </div>
            
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>
            
            <button className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors font-bold text-xs flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none rounded-lg">
              <Filter size={16} /> <span className="hidden sm:inline uppercase tracking-widest">Filter</span>
            </button>
            <button className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors font-bold text-xs flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none rounded-lg">
              <ArrowUpDown size={16} /> <span className="hidden sm:inline uppercase tracking-widest">Sort</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <AnimatePresence mode="wait">
        {filteredFolders.length === 0 && filteredFiles.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 text-slate-300">
              <Search size={48} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">Your MediaBox is empty</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
              Upload your first file or create a folder to get started with your digital asset management.
            </p>
            <button 
              onClick={() => setIsUploadModalOpen(true)}
              className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-2xl font-bold shadow-lg shadow-blue-200 dark:shadow-none transition-all focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:outline-none"
            >
              Upload File
            </button>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-8"
          >
            {/* Folders Section */}
            {filteredFolders.length > 0 && (
              <section>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Folders</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredFolders.map(folder => (
                    <FolderCard 
                      key={folder.id} 
                      folder={folder} 
                      onClick={() => setCurrentFolderId(folder.id)} 
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Files Section */}
            {filteredFiles.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Files</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{filteredFiles.length} items</p>
                </div>
                <div className={viewMode === 'grid' 
                  ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6" 
                  : "bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm"
                }>
                  {filteredFiles.map(file => (
                    <FileCard 
                      key={file.id} 
                      file={file} 
                      viewMode={viewMode} 
                      onSelect={() => openPreview([file])} 
                    />
                  ))}
                </div>
              </section>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
