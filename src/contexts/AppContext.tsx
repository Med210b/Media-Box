import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import { AppState, FileMetadata, Folder, ViewMode, ActiveSection } from '../types';
import { mockFolders } from '../data/mockData';
import { get, set, del, entries } from 'idb-keyval';
import { blobToBase64 } from '../utils/fileUtils';
import { supabase } from '../lib/supabase';
import { fileService } from '../services/fileService';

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

  moveToModalConfig: {
    fileIds: string[];
    mode: 'move' | 'copy';
  };

  setMoveToModalConfig: (
    config: {
      fileIds: string[];
      mode: 'move' | 'copy';
    }
  ) => void;

  toggleFavorite: (fileId: string) => void;
  moveToTrash: (fileId: string) => void;
  restoreFromFile: (fileId: string) => void;
  deletePermanently: (fileId: string) => void;

  createFolder: (
    name: string,
    parentId: string | null,
    description?: string
  ) => void;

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

const defaultUser = {
  id: 'me',
  name: 'Me',
  email: '',
  avatar: '',
  role: '',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [folders, setFolders] = useState<Folder[]>(mockFolders);

  const [currentUser, setCurrentUser] = useState(defaultUser);

  const [viewMode, setViewModeState] = useState<ViewMode>('grid');
  const [activeSection, setActiveSectionState] =
    useState<ActiveSection>('dashboard');

  const [activeCategory, setActiveCategoryState] =
    useState<string | undefined>(undefined);

  const [currentFolderId, setCurrentFolderIdState] =
    useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setThemeState] =
    useState<'light' | 'dark' | 'system'>('light');

  const [selectedFile, setSelectedFile] =
    useState<FileMetadata | null>(null);

  const [previewFiles, setPreviewFiles] =
    useState<FileMetadata[]>([]);

  const [currentPreviewIndex, setCurrentPreviewIndex] =
    useState(0);

  const openPreview = (
    filesToPreview: FileMetadata[],
    index: number = 0
  ) => {
    setPreviewFiles(filesToPreview);
    setCurrentPreviewIndex(index);
  };

  const [isUploadModalOpen, setIsUploadModalOpen] =
    useState(false);

  const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] =
    useState(false);

  const [isShareModalOpen, setIsShareModalOpen] =
    useState(false);

  const [isMoveToModalOpen, setIsMoveToModalOpen] =
    useState(false);

  const [isShortcutsModalOpen, setIsShortcutsModalOpen] =
    useState(false);

  const [moveToModalConfig, setMoveToModalConfig] = useState<{
    fileIds: string[];
    mode: 'move' | 'copy';
  }>({
    fileIds: [],
    mode: 'move',
  });

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isZipping, setIsZipping] = useState(false);

  const hasInitializedCloud = useRef(false);

  const namesMatch = (
    first: string,
    second: string
  ) =>
    first.trim().localeCompare(
      second.trim(),
      undefined,
      { sensitivity: 'accent' }
    ) === 0;

  const getCopyName = (
    file: FileMetadata,
    targetFolderId: string | null,
    currentFiles: FileMetadata[] = files
  ) => {
    const extension = file.extension
      ? `.${file.extension}`
      : '';

    const baseName =
      extension &&
      file.name.toLowerCase().endsWith(extension.toLowerCase())
        ? file.name.slice(0, -extension.length)
        : file.name;

    let copyNumber = 1;

    let candidate = `${baseName} (copy)${extension}`;

    while (
      currentFiles.some(
        item =>
          item.folderId === targetFolderId &&
          namesMatch(item.name, candidate)
      )
    ) {
      copyNumber += 1;
      candidate = `${baseName} (copy ${copyNumber})${extension}`;
    }

    return candidate;
  };

  /**
   * Converts a Supabase auth user into the User shape used by the app.
   */
  const applyAuthenticatedUser = (user: any) => {
    if (!user) {
      setCurrentUser(defaultUser);
      return;
    }

    const metadata = user.user_metadata || {};

    setCurrentUser({
      id: user.id,
      name:
        metadata.full_name ||
        metadata.name ||
        metadata.username ||
        user.email ||
        'User',
      email: user.email || '',
      avatar: metadata.avatar_url || metadata.picture || '',
      role: metadata.role || '',
    });
  };

  /**
   * Loads the persistent cloud library.
   *
   * If older files exist only in IndexedDB/localStorage, they are
   * automatically migrated to Supabase once.
   */
  const loadCloudLibrary = async () => {
    if (!supabase) {
      console.warn(
        'Supabase is not configured. MediaBox will use local fallback storage.'
      );
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setCurrentUser(defaultUser);
        setFiles([]);
        return;
      }

      applyAuthenticatedUser(user);

      let remoteFiles: FileMetadata[] = [];

      try {
        remoteFiles = await fileService.listUserFiles();
      } catch (error) {
        console.error(
          'Unable to load files from Supabase:',
          error
        );
      }

      /**
       * Legacy migration:
       *
       * Older versions stored file metadata in localStorage and
       * actual blobs in IndexedDB. We migrate those files to
       * Supabase so existing PC files are not lost.
       */
      let legacyFiles: FileMetadata[] = [];

      try {
        const savedFiles = localStorage.getItem(
          'mediaBox_files'
        );

        if (savedFiles) {
          legacyFiles = JSON.parse(savedFiles);
        }
      } catch (error) {
        console.warn(
          'Unable to read legacy MediaBox files:',
          error
        );
      }

      const remoteIds = new Set(
        remoteFiles.map(file => file.id)
      );

      const migratedFiles: FileMetadata[] = [];

      for (const legacyFile of legacyFiles) {
        if (remoteIds.has(legacyFile.id)) {
          continue;
        }

        try {
          const blob = await get(legacyFile.id) as Blob | undefined;

          if (!blob) {
            continue;
          }

          const migrated =
            await fileService.migrateLocalFile(
              legacyFile,
              blob
            );

          migratedFiles.push(migrated);

          try {
            await set(migrated.id, blob);
          } catch {
            // Local cache is optional.
          }
        } catch (error) {
          console.error(
            `Unable to migrate ${legacyFile.name}:`,
            error
          );
        }
      }

      const combinedFiles = [
        ...remoteFiles,
        ...migratedFiles,
      ];

      setFiles(combinedFiles);

      /**
       * Clear the old global browser file cache after successful
       * cloud synchronization.
       */
      if (combinedFiles.length > 0) {
        localStorage.removeItem('mediaBox_files');
      }

      hasInitializedCloud.current = true;
    } catch (error) {
      console.error(
        'Unable to initialize MediaBox cloud storage:',
        error
      );
    }
  };

  /**
   * Authentication listener.
   *
   * This means the file library follows whichever Supabase user
   * is currently logged in.
   */
  useEffect(() => {
    if (!supabase) {
      return;
    }

    loadCloudLibrary();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          applyAuthenticatedUser(session.user);

          setTimeout(() => {
            loadCloudLibrary();
          }, 0);
        } else {
          setCurrentUser(defaultUser);
          setFiles([]);
          setSelectedIds([]);
          setSelectedFile(null);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  /**
   * Local preferences only.
   *
   * File data is no longer persisted here.
   */
  useEffect(() => {
    const savedFolders =
      localStorage.getItem('mediaBox_folders');

    if (savedFolders) {
      try {
        setFolders(JSON.parse(savedFolders));
      } catch {
        setFolders(mockFolders);
      }
    }

    const savedViewMode =
      localStorage.getItem('mediaBox_viewMode') as ViewMode;

    if (
      savedViewMode === 'grid' ||
      savedViewMode === 'list'
    ) {
      setViewModeState(savedViewMode);
    }

    const savedTheme =
      localStorage.getItem('mediaBox_theme') as
        | 'light'
        | 'dark'
        | 'system';

    if (
      savedTheme === 'light' ||
      savedTheme === 'dark' ||
      savedTheme === 'system'
    ) {
      setThemeState(savedTheme);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      'mediaBox_folders',
      JSON.stringify(folders)
    );
  }, [folders]);

  const setViewMode = (mode: ViewMode) => {
    setViewModeState(mode);
    localStorage.setItem('mediaBox_viewMode', mode);
  };

  const setTheme = (
    theme: 'light' | 'dark' | 'system'
  ) => {
    setThemeState(theme);
    localStorage.setItem('mediaBox_theme', theme);
  };

  const setActiveSection = (
    section: ActiveSection
  ) => {
    setActiveSectionState(section);

    if (
      section !== 'files' &&
      section !== 'category'
    ) {
      setCurrentFolderIdState(null);
      setActiveCategoryState(undefined);
    }

    setSelectedIds([]);
  };

  const setActiveCategory = (
    category?: string
  ) => {
    setActiveCategoryState(category);
    setActiveSectionState('category');
    setCurrentFolderIdState(null);
    setSelectedIds([]);
  };

  const setCurrentFolderId = (
    id: string | null
  ) => {
    setCurrentFolderIdState(id);

    const folderCategory = id
      ? folders.find(
          folder => folder.id === id
        )?.category
      : activeCategory;

    if (folderCategory) {
      setActiveSectionState('category');
      setActiveCategoryState(folderCategory);
    } else {
      setActiveSectionState('files');
      setActiveCategoryState(undefined);
    }

    setSelectedIds([]);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const clearSelection = () =>
    setSelectedIds([]);

  const selectAll = (ids: string[]) =>
    setSelectedIds(ids);

  const batchDelete = async () => {
    const toDelete = files.filter(
      f => selectedIds.includes(f.id)
    );

    if (activeSection === 'trash') {
      for (const file of toDelete) {
        try {
          await fileService.deleteFile(file.id);
        } catch (error) {
          console.error(
            `Unable to delete ${file.name}:`,
            error
          );
        }

        try {
          await del(file.id);
        } catch {
          // Local cache is optional.
        }
      }

      setFiles(prev =>
        prev.filter(
          f => !selectedIds.includes(f.id)
        )
      );
    } else {
      setFiles(prev =>
        prev.map(f =>
          selectedIds.includes(f.id)
            ? { ...f, isDeleted: true }
            : f
        )
      );

      for (const file of toDelete) {
        void fileService
          .updateFileMetadata(file.id, {
            isDeleted: true,
          })
          .catch(error =>
            console.error(
              'Unable to update trash state:',
              error
            )
          );
      }
    }

    clearSelection();
  };

  const batchDownload = async () => {
    const toDownload = files.filter(
      f => selectedIds.includes(f.id)
    );

    for (const file of toDownload) {
      try {
        const url =
          await fileService.resolveFileUrl(file);

        if (!url) continue;

        const link =
          document.createElement('a');

        link.href = url;
        link.download = file.name;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (error) {
        console.error(
          `Unable to download ${file.name}:`,
          error
        );
      }
    }
  };

  const batchDownloadZip = async () => {
    const toDownload = files.filter(
      f => selectedIds.includes(f.id)
    );

    if (toDownload.length === 0) return;

    setIsZipping(true);

    const zip = new JSZip();

    try {
      for (const file of toDownload) {
        const url =
          await fileService.resolveFileUrl(file);

        if (!url) continue;

        const response = await fetch(url);

        if (!response.ok) continue;

        const blob = await response.blob();

        zip.file(file.name, blob);
      }

      const content =
        await zip.generateAsync({
          type: 'blob',
        });

      const objectUrl =
        URL.createObjectURL(content);

      const link =
        document.createElement('a');

      link.href = objectUrl;
      link.download =
        `mediabox-archive-${Date.now()}.zip`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(objectUrl);

      clearSelection();
    } catch (error) {
      console.error(
        'Error creating zip:',
        error
      );
    } finally {
      setIsZipping(false);
    }
  };

  const toggleFavorite = (
    fileId: string
  ) => {
    const file = files.find(
      f => f.id === fileId
    );

    if (!file) return;

    const nextValue =
      !file.isFavorite;

    setFiles(prev =>
      prev.map(f =>
        f.id === fileId
          ? {
              ...f,
              isFavorite: nextValue,
            }
          : f
      )
    );

    void fileService
      .updateFileMetadata(fileId, {
        isFavorite: nextValue,
      })
      .catch(error =>
        console.error(
          'Unable to update favorite state:',
          error
        )
      );
  };

  const moveToTrash = (
    fileId: string
  ) => {
    setFiles(prev =>
      prev.map(f =>
        f.id === fileId
          ? {
              ...f,
              isDeleted: true,
            }
          : f
      )
    );

    void fileService
      .updateFileMetadata(fileId, {
        isDeleted: true,
      })
      .catch(error =>
        console.error(
          'Unable to move file to trash:',
          error
        )
      );
  };

  const restoreFromFile = (
    fileId: string
  ) => {
    setFiles(prev =>
      prev.map(f =>
        f.id === fileId
          ? {
              ...f,
              isDeleted: false,
            }
          : f
      )
    );

    void fileService
      .updateFileMetadata(fileId, {
        isDeleted: false,
      })
      .catch(error =>
        console.error(
          'Unable to restore file:',
          error
        )
      );
  };

  const deletePermanently = (
    fileId: string
  ) => {
    const file = files.find(
      f => f.id === fileId
    );

    setFiles(prev =>
      prev.filter(
        f => f.id !== fileId
      )
    );

    void del(fileId);

    if (file) {
      void fileService
        .deleteFile(fileId)
        .catch(error =>
          console.error(
            'Unable to permanently delete file:',
            error
          )
        );
    }
  };

  const emptyTrash = () => {
    const trashFiles =
      files.filter(f => f.isDeleted);

    setFiles(prev =>
      prev.filter(
        f => !f.isDeleted
      )
    );

    trashFiles.forEach(file => {
      void del(file.id);

      void fileService
        .deleteFile(file.id)
        .catch(error =>
          console.error(
            `Unable to delete ${file.name}:`,
            error
          )
        );
    });
  };

  const createFolder = (
    name: string,
    parentId: string | null,
    description?: string
  ) => {
    const cleanName = name.trim();

    if (!cleanName) return;

    if (
      folders.some(
        folder =>
          folder.parentId === parentId &&
          namesMatch(
            folder.name,
            cleanName
          )
      )
    ) {
      window.alert(
        'A folder with this name already exists here. Choose a different name.'
      );

      return;
    }

    const parentCategory =
      parentId
        ? folders.find(
            folder =>
              folder.id === parentId
          )?.category
        : activeCategory;

    const newFolder: Folder = {
      id: `f-${Date.now()}`,
      name: cleanName,
      parentId,
      category: parentCategory,
      description,
      createdAt:
        new Date().toISOString(),
      updatedAt:
        new Date().toISOString(),
    };

    setFolders(prev => [
      ...prev,
      newFolder,
    ]);
  };

  const renameFolder = (
    folderId: string,
    newName: string
  ) => {
    const name = newName.trim();

    if (!name) return;

    const folder =
      folders.find(
        item => item.id === folderId
      );

    if (!folder) return;

    if (
      folders.some(
        item =>
          item.id !== folderId &&
          item.parentId === folder.parentId &&
          namesMatch(
            item.name,
            name
          )
      )
    ) {
      window.alert(
        'A folder with this name already exists here. Choose a different name.'
      );

      return;
    }

    setFolders(prev =>
      prev.map(folder =>
        folder.id === folderId
          ? {
              ...folder,
              name,
              updatedAt:
                new Date().toISOString(),
            }
          : folder
      )
    );
  };

  const deleteFolder = (
    folderId: string
  ) => {
    const removedFolderIds =
      new Set<string>([
        folderId,
      ]);

    let foundChild = true;

    while (foundChild) {
      foundChild = false;

      folders.forEach(folder => {
        if (
          folder.parentId &&
          removedFolderIds.has(
            folder.parentId
          ) &&
          !removedFolderIds.has(
            folder.id
          )
        ) {
          removedFolderIds.add(
            folder.id
          );

          foundChild = true;
        }
      });
    }

    const affectedFiles =
      files.filter(file =>
        removedFolderIds.has(
          file.folderId ?? ''
        )
      );

    setFolders(prev =>
      prev.filter(
        folder =>
          !removedFolderIds.has(
            folder.id
          )
      )
    );

    setFiles(prev =>
      prev.map(file =>
        removedFolderIds.has(
          file.folderId ?? ''
        )
          ? {
              ...file,
              folderId: null,
              updatedAt:
                new Date().toISOString(),
            }
          : file
      )
    );

    affectedFiles.forEach(file => {
      void fileService
        .updateFileMetadata(
          file.id,
          {
            folderId: null,
          }
        )
        .catch(error =>
          console.error(
            'Unable to update folder assignment:',
            error
          )
        );
    });

    if (
      currentFolderId &&
      removedFolderIds.has(
        currentFolderId
      )
    ) {
      setCurrentFolderId(null);
    }
  };

  const renameFile = (
    fileId: string,
    newName: string
  ) => {
    const name = newName.trim();

    const file =
      files.find(
        item => item.id === fileId
      );

    if (!file || !name) return;

    if (
      files.some(
        item =>
          item.id !== fileId &&
          item.folderId ===
            file.folderId &&
          namesMatch(
            item.name,
            name
          )
      )
    ) {
      window.alert(
        'A file with this name already exists in this folder. Choose a different name.'
      );

      return;
    }

    setFiles(prev =>
      prev.map(f =>
        f.id === fileId
          ? {
              ...f,
              name,
              updatedAt:
                new Date().toISOString(),
            }
          : f
      )
    );

    void fileService
      .updateFileMetadata(
        fileId,
        {
          name,
        }
      )
      .catch(error =>
        console.error(
          'Unable to rename file:',
          error
        )
      );
  };

  const moveFile = (
    fileId: string,
    targetFolderId: string | null
  ) => {
    const file =
      files.find(
        item => item.id === fileId
      );

    if (!file) return;

    if (
      files.some(
        item =>
          item.id !== fileId &&
          item.folderId ===
            targetFolderId &&
          namesMatch(
            item.name,
            file.name
          )
      )
    ) {
      window.alert(
        'A file with this name already exists in the destination folder.'
      );

      return;
    }

    const targetCategory =
      targetFolderId
        ? folders.find(
            folder =>
              folder.id ===
              targetFolderId
          )?.category
        : undefined;

    const nextCategory =
      targetCategory ??
      file.category;

    setFiles(prev =>
      prev.map(f =>
        f.id === fileId
          ? {
              ...f,
              folderId:
                targetFolderId,
              category:
                nextCategory,
              updatedAt:
                new Date().toISOString(),
            }
          : f
      )
    );

    void fileService
      .updateFileMetadata(
        fileId,
        {
          folderId:
            targetFolderId,
          category:
            nextCategory,
        }
      )
      .catch(error =>
        console.error(
          'Unable to move file:',
          error
        )
      );
  };

  const moveFolder = (
    folderId: string,
    targetFolderId: string | null
  ) => {
    const isDescendant = (
      parent: string,
      child: string | null
    ): boolean => {
      if (!child) return false;

      const childFolder =
        folders.find(
          f => f.id === child
        );

      if (!childFolder)
        return false;

      if (
        childFolder.parentId ===
        parent
      ) {
        return true;
      }

      return isDescendant(
        parent,
        childFolder.parentId
      );
    };

    if (
      folderId === targetFolderId ||
      isDescendant(
        folderId,
        targetFolderId
      )
    ) {
      console.warn(
        'Cannot move a folder into itself or its own descendant'
      );

      return;
    }

    setFolders(prev =>
      prev.map(f =>
        f.id === folderId
          ? {
              ...f,
              parentId:
                targetFolderId,
              updatedAt:
                new Date().toISOString(),
            }
          : f
      )
    );
  };

  const copyFile = async (
    fileId: string,
    targetFolderId: string | null
  ) => {
    const original =
      files.find(
        f => f.id === fileId
      );

    if (!original) return;

    const id =
      `file-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

    const newName =
      getCopyName(
        original,
        targetFolderId
      );

    try {
      const blob =
        await fileService.getFileBlob(
          original
        );

      const newFile: FileMetadata = {
        ...original,
        id,
        name: newName,
        originalName:
          original.originalName ||
          original.name,
        folderId:
          targetFolderId,
        createdAt:
          new Date().toISOString(),
        updatedAt:
          new Date().toISOString(),
        isFavorite: false,
      };

      const uploaded =
        await fileService.uploadFile(
          new File(
            [blob],
            newName,
            {
              type:
                blob.type ||
                'application/octet-stream',
            }
          ),
          newFile
        );

      setFiles(prev => [
        ...prev,
        uploaded,
      ]);

      await set(
        uploaded.id,
        blob
      );
    } catch (error) {
      console.error(
        'Unable to copy file:',
        error
      );
    }
  };

  const batchMove = (
    fileIds: string[],
    targetFolderId: string | null
  ) => {
    const targetCategory =
      targetFolderId
        ? folders.find(
            folder =>
              folder.id ===
              targetFolderId
          )?.category
        : undefined;

    const affectedFiles =
      files.filter(
        f => fileIds.includes(f.id)
      );

    setFiles(prev =>
      prev.map(f =>
        fileIds.includes(f.id)
          ? {
              ...f,
              folderId:
                targetFolderId,
              category:
                targetCategory ??
                f.category,
              updatedAt:
                new Date().toISOString(),
            }
          : f
      )
    );

    affectedFiles.forEach(file => {
      void fileService
        .updateFileMetadata(
          file.id,
          {
            folderId:
              targetFolderId,
            category:
              targetCategory ??
              file.category,
          }
        )
        .catch(error =>
          console.error(
            'Unable to move file:',
            error
          )
        );
    });

    clearSelection();
  };

  const batchCopy = async (
    fileIds: string[],
    targetFolderId: string | null
  ) => {
    const toCopy =
      files.filter(
        f => fileIds.includes(f.id)
      );

    const newFiles: FileMetadata[] = [];

    for (
      const original of toCopy
    ) {
      try {
        const id =
          `file-${Date.now()}-${Math.random()
            .toString(36)
            .substr(2, 9)}`;

        const newName =
          getCopyName(
            original,
            targetFolderId,
            [
              ...files,
              ...newFiles,
            ]
          );

        const blob =
          await fileService.getFileBlob(
            original
          );

        const newFile: FileMetadata = {
          ...original,
          id,
          name: newName,
          originalName:
            original.originalName ||
            original.name,
          folderId:
            targetFolderId,
          createdAt:
            new Date().toISOString(),
          updatedAt:
            new Date().toISOString(),
          isFavorite: false,
        };

        const uploaded =
          await fileService.uploadFile(
            new File(
              [blob],
              newName,
              {
                type:
                  blob.type ||
                  'application/octet-stream',
              }
            ),
            newFile
          );

        await set(
          uploaded.id,
          blob
        );

        newFiles.push(
          uploaded
        );
      } catch (error) {
        console.error(
          'Unable to copy file:',
          error
        );
      }
    }

    setFiles(prev => [
      ...prev,
      ...newFiles,
    ]);

    clearSelection();
  };

  const addTag = (
    fileId: string,
    tag: string
  ) => {
    setFiles(prev =>
      prev.map(f => {
        if (
          f.id !== fileId ||
          f.tags.includes(tag)
        ) {
          return f;
        }

        const tags = [
          ...f.tags,
          tag,
        ];

        void fileService
          .updateFileMetadata(
            fileId,
            { tags }
          )
          .catch(error =>
            console.error(
              'Unable to add tag:',
              error
            )
          );

        return {
          ...f,
          tags,
          updatedAt:
            new Date().toISOString(),
        };
      })
    );
  };

  const removeTag = (
    fileId: string,
    tag: string
  ) => {
    setFiles(prev =>
      prev.map(f => {
        if (f.id !== fileId)
          return f;

        const tags =
          f.tags.filter(
            t => t !== tag
          );

        void fileService
          .updateFileMetadata(
            fileId,
            { tags }
          )
          .catch(error =>
            console.error(
              'Unable to remove tag:',
              error
            )
          );

        return {
          ...f,
          tags,
          updatedAt:
            new Date().toISOString(),
        };
      })
    );
  };

  /**
   * NEW UPLOAD FLOW
   *
   * File:
   * Browser -> Supabase Storage
   *
   * Metadata:
   * Browser -> Supabase user_files table
   *
   * Local IndexedDB:
   * Optional cache only.
   */
  const uploadFiles = async (
    newFiles: File[]
  ) => {
    if (!supabase) {
      window.alert(
        'Supabase is not configured. Please configure your Supabase environment variables.'
      );

      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.alert(
          'Please sign in before uploading files.'
        );

        return;
      }

      const existingNames =
        new Set(
          files
            .filter(
              file =>
                file.folderId ===
                currentFolderId &&
                !file.isDeleted
            )
            .map(
              file =>
                file.name
                  .trim()
                  .toLocaleLowerCase()
            )
        );

      const acceptedFiles =
        newFiles.filter(file => {
          const name =
            file.name
              .trim()
              .toLocaleLowerCase();

          if (
            existingNames.has(name)
          ) {
            return false;
          }

          existingNames.add(name);

          return true;
        });

      if (
        acceptedFiles.length !==
        newFiles.length
      ) {
        window.alert(
          'Files with duplicate names were skipped. Each file name must be unique within its folder.'
        );
      }

      const folderCategory =
        currentFolderId
          ? folders.find(
              folder =>
                folder.id ===
                currentFolderId
            )?.category
          : activeCategory;

      const uploadedFiles: FileMetadata[] = [];

      for (
        const file of acceptedFiles
      ) {
        const extension =
          file.name
            .split('.')
            .pop() || '';

        let type:
          FileMetadata['type'] =
          'other';

        let category =
          'Others';

        if (
          [
            'jpg',
            'jpeg',
            'png',
            'gif',
            'svg',
            'webp',
          ].includes(
            extension.toLowerCase()
          )
        ) {
          type = 'image';
          category = 'Images';
        } else if (
          [
            'mp4',
            'mov',
            'avi',
            'webm',
          ].includes(
            extension.toLowerCase()
          )
        ) {
          type = 'video';
          category = 'Videos';
        } else if (
          ['pdf'].includes(
            extension.toLowerCase()
          )
        ) {
          type = 'pdf';
          category = 'PDFs';
        } else if (
          [
            'doc',
            'docx',
            'txt',
            'xls',
            'xlsx',
            'ppt',
            'pptx',
            'csv',
          ].includes(
            extension.toLowerCase()
          )
        ) {
          type = 'document';
          category =
            'Documents';
        }

        if (folderCategory) {
          category =
            folderCategory;
        }

        const id =
          `file-${Date.now()}-${Math.random()
            .toString(36)
            .substr(2, 9)}`;

        const now =
          new Date().toISOString();

        const metadata: FileMetadata = {
          id,
          name: file.name,
          originalName:
            file.name,
          type,
          extension,
          size: file.size,
          url: '',
          folderId:
            currentFolderId,
          category,
          tags: [],
          description: '',
          createdAt: now,
          updatedAt: now,
          ownerId: user.id,
          isFavorite: false,
          isDeleted: false,
        };

        try {
          const uploaded =
            await fileService.uploadFile(
              file,
              metadata
            );

          /**
           * Keep a local cache as an optional
           * performance optimization.
           */
          try {
            await set(
              uploaded.id,
              file
            );
          } catch {
            // Cache failure must not affect cloud upload.
          }

          uploadedFiles.push(
            uploaded
          );
        } catch (error) {
          console.error(
            `Unable to upload ${file.name}:`,
            error
          );

          window.alert(
            `Unable to upload "${file.name}". Please check your Supabase configuration and try again.`
          );
        }
      }

      if (
        uploadedFiles.length > 0
      ) {
        setFiles(prev => [
          ...prev,
          ...uploadedFiles,
        ]);
      }
    } catch (error) {
      console.error(
        'Upload process failed:',
        error
      );

      window.alert(
        'Unable to upload the selected files.'
      );
    }
  };

  const getShareableData =
    async (
      fileId: string
    ) => {
      const file =
        files.find(
          f => f.id === fileId
        );

      if (!file) {
        throw new Error(
          'File not found'
        );
      }

      const blob =
        await fileService.getFileBlob(
          file
        );

      const base64 =
        await blobToBase64(blob);

      const objectUrl =
        URL.createObjectURL(
          blob
        );

      return {
        base64,
        objectUrl,
      };
    };

  const value: AppContextType = {
    files,
    folders,
    currentUser,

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

  return (
    <AppContext.Provider
      value={value}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context =
    useContext(AppContext);

  if (context === undefined) {
    throw new Error(
      'useApp must be used within an AppProvider'
    );
  }

  return context;
};