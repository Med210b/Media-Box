import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import { AppState, FileMetadata, Folder, User, ViewMode, ActiveSection } from '../types';
import { mockFiles, mockFolders } from '../data/mockData';
import { get, set, del, entries } from 'idb-keyval';
import { blobToBase64 } from '../utils/fileUtils';

interface AppContextType extends AppState {
  setFiles: React.Dispatch<React.SetStateAction<FileMetadata[]>>;
  setFolders: React.Dispatch<React.SetStateAction<Folder[]>>;
  setViewMode: (mode: ViewMode) => void;
  setActiveSection: (section: ActiveSection) => void;
  setActiveCategory: (category?: string) => void;
  setCurrentFolderId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  selectedFile: FileMetadata | null;
  setSelectedFile: (file: FileMetadata | null) => void;
  previewFiles: FileMetadata[];
  setPreviewFiles: (files: FileMetadata[]) => void;
  currentPreviewIndex: number;
  setCurrentPreviewIndex: (index: number) => void;
  openPreview: (filesToPreview: FileMetadata[], index?: number) => void;
  isUploadModalOpen: boolean;
  setIsUploadModalOpen: (isOpen: boolean) => void;
  isCreateFolderModalOpen: boolean;
  setIsCreateFolderModalOpen: (isOpen: boolean) => void;
  isShareModalOpen: boolean;
  setIsShareModalOpen: (isOpen: boolean) => void;
  isMoveToModalOpen: boolean;
  setIsMoveToModalOpen: (isOpen: boolean) => void;
  isShortcutsModalOpen: boolean;
  setIsShortcutsModalOpen: (isOpen: boolean) => void;
  moveToModalConfig: { fileIds: string[], mode: 'move' | 'copy' };
  setMoveToModalConfig: (config: { fileIds: string[], mode: 'move' | 'copy' }) => void;
  toggleFavorite: (fileId: string) => void;
  moveToTrash: (fileId: string) => void;
  restoreFromFile: (fileId: string) => void;
  deletePermanently: (fileId: string) => void;
  createFolder: (name: string, parentId: string | null, description?: string) => void;
  renameFolder: (folderId: string, newName: string) => void;
  deleteFolder: (folderId: string) => void;
  renameFile: (fileId: string, newName: string) => void;
  moveFile: (fileId: string, targetFolderId: string | null) => void;
  moveFolder: (folderId: string, targetFolderId: string | null) => void;
  copyFile: (fileId: string, targetFolderId: string | null) => void;
  batchMove: (fileIds: string[], targetFolderId: string | null) => void;
  batchCopy: (fileIds: string[], targetFolderId: string | null) => void;
  addTag: (fileId: string, tag: string) => void;
  removeTag: (fileId: string, tag: string) => void;
  uploadFiles: (newFiles: File[]) => void;
  emptyTrash: () => void;
  toggleSelect: (id: string) => void;
  clearSelection: () => void;
  selectAll: (ids: string[]) => void;
  batchDelete: () => void;
  batchDownload: () => void;
  batchDownloadZip: () => Promise<void>;
  isZipping: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [files, setFiles] = useState<FileMetadata[]>(mockFiles);
  const [folders, setFolders] = useState<Folder[]>(mockFolders);
  const [viewMode, setViewModeState] = useState<ViewMode>('grid');
  const [activeSection, setActiveSectionState] = useState<ActiveSection>('dashboard');
  const [activeCategory, setActiveCategoryState] = useState<string | undefined>(undefined);
  const [currentFolderId, setCurrentFolderIdState] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setThemeState] = useState<'light' | 'dark' | 'system'>('light');
  const [selectedFile, setSelectedFile] = useState<FileMetadata | null>(null);
  const [previewFiles, setPreviewFiles] = useState<FileMetadata[]>([]);
  const [currentPreviewIndex, setCurrentPreviewIndex] = useState(0);
  
  const openPreview = (filesToPreview: FileMetadata[], index: number = 0) => {
    setPreviewFiles(filesToPreview);
    setCurrentPreviewIndex(index);
  };

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isMoveToModalOpen, setIsMoveToModalOpen] = useState(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [moveToModalConfig, setMoveToModalConfig] = useState<{ fileIds: string[], mode: 'move' | 'copy' }>({ fileIds: [], mode: 'move' });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isZipping, setIsZipping] = useState(false);
  const hasLoadedStorage = useRef(false);

  const namesMatch = (first: string, second: string) => first.trim().localeCompare(second.trim(), undefined, { sensitivity: 'accent' }) === 0;
  const getCopyName = (file: FileMetadata, targetFolderId: string | null, currentFiles: FileMetadata[] = files) => {
    const extension = file.extension ? `.${file.extension}` : '';
    const baseName = extension && file.name.toLowerCase().endsWith(extension.toLowerCase())
      ? file.name.slice(0, -extension.length)
      : file.name;
    let copyNumber = 1;
    let candidate = `${baseName} (copy)${extension}`;
    while (currentFiles.some(item => item.folderId === targetFolderId && namesMatch(item.name, candidate))) {
      copyNumber += 1;
      candidate = `${baseName} (copy ${copyNumber})${extension}`;
    }
    return candidate;
  };

  // Load from localStorage on mount
  useEffect(() => {
    const initializeStorage = async () => {
      try {
      const savedFiles = localStorage.getItem('mediaBox_files');
      if (savedFiles) {
        const parsedFiles: FileMetadata[] = JSON.parse(savedFiles);
        // Regenerate blob URLs from IndexedDB
        const fileBlobs = await entries();
        const blobMap = new Map(fileBlobs);
        
        const restoredFiles = parsedFiles.map(file => {
          const blob = blobMap.get(file.id) as Blob;
          if (blob) {
            const url = URL.createObjectURL(blob);
            return { 
              ...file, 
              url, 
              thumbnailUrl: file.type === 'image' ? url : file.thumbnailUrl 
            };
          }
          return file;
        });
        setFiles(restoredFiles);
      }

      const savedFolders = localStorage.getItem('mediaBox_folders');
      if (savedFolders) setFolders(JSON.parse(savedFolders));

      const savedViewMode = localStorage.getItem('mediaBox_viewMode') as ViewMode;
      if (savedViewMode === 'grid' || savedViewMode === 'list') setViewModeState(savedViewMode);

      const savedTheme = localStorage.getItem('mediaBox_theme') as 'light' | 'dark' | 'system';
      if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') setThemeState(savedTheme);
      } catch (error) {
        console.error('Unable to restore saved MediaBox data:', error);
      } finally {
        hasLoadedStorage.current = true;
      }
    };

    initializeStorage();
  }, []);

  // Save to localStorage when state changes
  useEffect(() => {
    if (!hasLoadedStorage.current) return;
    localStorage.setItem('mediaBox_files', JSON.stringify(files));
  }, [files]);

  useEffect(() => {
    if (!hasLoadedStorage.current) return;
    localStorage.setItem('mediaBox_folders', JSON.stringify(folders));
  }, [folders]);

  const setViewMode = (mode: ViewMode) => {
    setViewModeState(mode);
    localStorage.setItem('mediaBox_viewMode', mode);
  };

  const setTheme = (theme: 'light' | 'dark' | 'system') => {
    setThemeState(theme);
    localStorage.setItem('mediaBox_theme', theme);
  };

  const setActiveSection = (section: ActiveSection) => {
    setActiveSectionState(section);
    if (section !== 'files' && section !== 'category') {
      setCurrentFolderIdState(null);
      setActiveCategoryState(undefined);
    }
    setSelectedIds([]); // Clear selection when changing section
  };

  const setActiveCategory = (category?: string) => {
    setActiveCategoryState(category);
    setActiveSectionState('category');
    setCurrentFolderIdState(null);
    setSelectedIds([]); // Clear selection
  };

  const setCurrentFolderId = (id: string | null) => {
    setCurrentFolderIdState(id);
    const folderCategory = id ? folders.find(folder => folder.id === id)?.category : activeCategory;
    if (folderCategory) {
      setActiveSectionState('category');
      setActiveCategoryState(folderCategory);
    } else {
      setActiveSectionState('files');
      setActiveCategoryState(undefined);
    }
    setSelectedIds([]); // Clear selection
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const clearSelection = () => setSelectedIds([]);
  const selectAll = (ids: string[]) => setSelectedIds(ids);

  const batchDelete = async () => {
    const toDelete = files.filter(f => selectedIds.includes(f.id));
    if (activeSection === 'trash') {
      // Permanent delete
      for (const file of toDelete) {
        await del(file.id);
      }
      setFiles(prev => prev.filter(f => !selectedIds.includes(f.id)));
    } else {
      // Move to trash
      setFiles(prev => prev.map(f => 
        selectedIds.includes(f.id) ? { ...f, isDeleted: true } : f
      ));
    }
    clearSelection();
  };

  const batchDownload = () => {
    const toDownload = files.filter(f => selectedIds.includes(f.id));
    toDownload.forEach(file => {
      if (file.url) {
        const link = document.createElement('a');
        link.href = file.url;
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    });
  };

  const batchDownloadZip = async () => {
    const toDownload = files.filter(f => selectedIds.includes(f.id));
    if (toDownload.length === 0) return;

    setIsZipping(true);
    const zip = new JSZip();

    try {
      for (const file of toDownload) {
        if (file.url) {
          const response = await fetch(file.url);
          const blob = await response.blob();
          zip.file(file.name, blob);
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `mediabox-archive-${new Date().getTime()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      clearSelection();
    } catch (error) {
      console.error('Error creating zip:', error);
    } finally {
      setIsZipping(false);
    }
  };

  const toggleFavorite = (fileId: string) => {
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, isFavorite: !f.isFavorite } : f));
  };

  const moveToTrash = (fileId: string) => {
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, isDeleted: true } : f));
  };

  const restoreFromFile = (fileId: string) => {
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, isDeleted: false } : f));
  };

  const deletePermanently = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
    del(fileId); // Remove from IndexedDB
  };

  const emptyTrash = () => {
    const trashFiles = files.filter(f => f.isDeleted);
    trashFiles.forEach(f => del(f.id));
    setFiles(prev => prev.filter(f => !f.isDeleted));
  };

  const createFolder = (name: string, parentId: string | null, description?: string) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    if (folders.some(folder => folder.parentId === parentId && namesMatch(folder.name, cleanName))) {
      window.alert('A folder with this name already exists here. Choose a different name.');
      return;
    }
    const parentCategory = parentId ? folders.find(folder => folder.id === parentId)?.category : activeCategory;
    const newFolder: Folder = {
      id: `f-${Date.now()}`,
      name: cleanName,
      parentId,
      category: parentCategory,
      description,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setFolders(prev => [...prev, newFolder]);
  };

  const renameFolder = (folderId: string, newName: string) => {
    const name = newName.trim();
    if (!name) return;
    const folder = folders.find(item => item.id === folderId);
    if (!folder) return;
    if (folders.some(item => item.id !== folderId && item.parentId === folder.parentId && namesMatch(item.name, name))) {
      window.alert('A folder with this name already exists here. Choose a different name.');
      return;
    }
    setFolders(prev => prev.map(folder => folder.id === folderId
      ? { ...folder, name, updatedAt: new Date().toISOString() }
      : folder));
  };

  const deleteFolder = (folderId: string) => {
    const removedFolderIds = new Set<string>([folderId]);
    let foundChild = true;
    while (foundChild) {
      foundChild = false;
      folders.forEach(folder => {
        if (folder.parentId && removedFolderIds.has(folder.parentId) && !removedFolderIds.has(folder.id)) {
          removedFolderIds.add(folder.id);
          foundChild = true;
        }
      });
    }
    setFolders(prev => prev.filter(folder => !removedFolderIds.has(folder.id)));
    setFiles(prev => prev.map(file => removedFolderIds.has(file.folderId ?? '')
      ? { ...file, folderId: null, updatedAt: new Date().toISOString() }
      : file));
    if (currentFolderId && removedFolderIds.has(currentFolderId)) setCurrentFolderId(null);
  };

  const renameFile = (fileId: string, newName: string) => {
    const name = newName.trim();
    const file = files.find(item => item.id === fileId);
    if (!file || !name) return;
    if (files.some(item => item.id !== fileId && item.folderId === file.folderId && namesMatch(item.name, name))) {
      window.alert('A file with this name already exists in this folder. Choose a different name.');
      return;
    }
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, name, updatedAt: new Date().toISOString() } : f));
  };

  const moveFile = (fileId: string, targetFolderId: string | null) => {
    const file = files.find(item => item.id === fileId);
    if (!file) return;
    if (files.some(item => item.id !== fileId && item.folderId === targetFolderId && namesMatch(item.name, file.name))) {
      window.alert('A file with this name already exists in the destination folder.');
      return;
    }
    const targetCategory = targetFolderId ? folders.find(folder => folder.id === targetFolderId)?.category : undefined;
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, folderId: targetFolderId, category: targetCategory ?? f.category, updatedAt: new Date().toISOString() } : f));
  };

  const moveFolder = (folderId: string, targetFolderId: string | null) => {
    // Recursive check to prevent moving a folder into its own descendant
    const isDescendant = (parent: string, child: string | null): boolean => {
      if (!child) return false;
      const childFolder = folders.find(f => f.id === child);
      if (!childFolder) return false;
      if (childFolder.parentId === parent) return true;
      return isDescendant(parent, childFolder.parentId);
    };

    if (folderId === targetFolderId || isDescendant(folderId, targetFolderId)) {
      console.warn('Cannot move a folder into itself or its own descendant');
      return;
    }

    setFolders(prev => prev.map(f => f.id === folderId ? { ...f, parentId: targetFolderId, updatedAt: new Date().toISOString() } : f));
  };

  const copyFile = async (fileId: string, targetFolderId: string | null) => {
    const original = files.find(f => f.id === fileId);
    if (!original) return;

    const id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newFile: FileMetadata = {
      ...original,
      id,
      name: getCopyName(original, targetFolderId),
      folderId: targetFolderId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isFavorite: false,
    };

    // Copy blob in IndexedDB
    const blob = await get(fileId);
    if (blob) {
      await set(id, blob);
    }

    setFiles(prev => [...prev, newFile]);
  };

  const batchMove = (fileIds: string[], targetFolderId: string | null) => {
    setFiles(prev => prev.map(f => 
      fileIds.includes(f.id) ? { ...f, folderId: targetFolderId, updatedAt: new Date().toISOString() } : f
    ));
    clearSelection();
  };

  const batchCopy = async (fileIds: string[], targetFolderId: string | null) => {
    const toCopy = files.filter(f => fileIds.includes(f.id));
    const newFiles: FileMetadata[] = [];

    for (const original of toCopy) {
      const id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newFile: FileMetadata = {
        ...original,
        id,
        name: getCopyName(original, targetFolderId, [...files, ...newFiles]),
        folderId: targetFolderId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isFavorite: false,
      };

      const blob = await get(original.id);
      if (blob) {
        await set(id, blob);
      }
      newFiles.push(newFile);
    }

    setFiles(prev => [...prev, ...newFiles]);
    clearSelection();
  };

  const addTag = (fileId: string, tag: string) => {
    setFiles(prev => prev.map(f => f.id === fileId && !f.tags.includes(tag) ? { ...f, tags: [...f.tags, tag] } : f));
  };

  const removeTag = (fileId: string, tag: string) => {
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, tags: f.tags.filter(t => t !== tag) } : f));
  };

  const uploadFiles = async (newFiles: File[]) => {
    const existingNames = new Set(files.filter(file => file.folderId === currentFolderId).map(file => file.name.trim().toLocaleLowerCase()));
    const acceptedFiles = newFiles.filter(file => {
      const name = file.name.trim().toLocaleLowerCase();
      if (existingNames.has(name)) return false;
      existingNames.add(name);
      return true;
    });
    if (acceptedFiles.length !== newFiles.length) {
      window.alert('Files with duplicate names were skipped. Each file name must be unique within its folder.');
    }
    const folderCategory = currentFolderId ? folders.find(folder => folder.id === currentFolderId)?.category : activeCategory;
    const uploadedFiles: FileMetadata[] = await Promise.all(acceptedFiles.map(async file => {
      const extension = file.name.split('.').pop() || '';
      let type: FileMetadata['type'] = 'other';
      let category = 'Others';

      if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(extension.toLowerCase())) {
        type = 'image';
        category = 'Images';
      } else if (['mp4', 'mov', 'avi', 'webm'].includes(extension.toLowerCase())) {
        type = 'video';
        category = 'Videos';
      } else if (['pdf'].includes(extension.toLowerCase())) {
        type = 'pdf';
        category = 'PDFs';
      } else if (['doc', 'docx', 'txt', 'xls', 'xlsx'].includes(extension.toLowerCase())) {
        type = 'document';
        category = 'Documents';
      }

      if (folderCategory) category = folderCategory;

      const id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Save actual file to IndexedDB
      await set(id, file);

      const url = URL.createObjectURL(file);

      return {
        id,
        name: file.name,
        originalName: file.name,
        type,
        extension,
        size: file.size,
        url,
        thumbnailUrl: type === 'image' ? url : undefined,
        folderId: currentFolderId,
        category,
        tags: [],
        description: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ownerId: 'me',
        isFavorite: false,
        isDeleted: false
      };
    }));

    setFiles(prev => [...prev, ...uploadedFiles]);
  };

  const getShareableData = async (fileId: string) => {
    const file = files.find(f => f.id === fileId);
    if (!file) throw new Error('File not found');

    const blob = await get(fileId) as Blob;
    if (!blob) {
      // Fallback for mock files
      if (file.url) {
        const resp = await fetch(file.url);
        const b = await resp.blob();
        const b64 = await blobToBase64(b);
        return { base64: b64, objectUrl: file.url };
      }
      throw new Error('Blob data not found');
    }

    const base64 = await blobToBase64(blob);
    const objectUrl = URL.createObjectURL(blob);
    return { base64, objectUrl };
  };

  const value: AppContextType = {
    files,
    folders,
    currentUser: { id: 'me', name: 'Me', email: '', avatar: '', role: '' },
    viewMode,
    activeSection,
    activeCategory,
    currentFolderId,
    searchQuery,
    theme,
    selectedFile,
    setSelectedFile,
    previewFiles,
    setPreviewFiles,
    currentPreviewIndex,
    setCurrentPreviewIndex,
    openPreview,
    isUploadModalOpen,
    setIsUploadModalOpen,
    isCreateFolderModalOpen,
    setIsCreateFolderModalOpen,
    isShareModalOpen,
    setIsShareModalOpen,
    isMoveToModalOpen,
    setIsMoveToModalOpen,
    isShortcutsModalOpen,
    setIsShortcutsModalOpen,
    moveToModalConfig,
    setMoveToModalConfig,
    setFiles,
    setFolders,
    setViewMode,
    setActiveSection,
    setActiveCategory,
    setCurrentFolderId,
    setSearchQuery,
    setTheme,
    toggleFavorite,
    moveToTrash,
    restoreFromFile,
    deletePermanently,
    createFolder,
    renameFolder,
    deleteFolder,
    renameFile,
    moveFile,
    moveFolder,
    copyFile,
    batchMove,
    batchCopy,
    addTag,
    removeTag,
    uploadFiles,
    emptyTrash,
    selectedIds,
    toggleSelect,
    clearSelection,
    selectAll,
    batchDelete,
    batchDownload,
    batchDownloadZip,
    isZipping,
  };


  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
