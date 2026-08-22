import { useEffect } from 'react';
import { useApp } from '../contexts/AppContext';

export const useKeyboardShortcuts = () => {
  const { 
    setSelectedFile,
    setIsUploadModalOpen,
    setIsCreateFolderModalOpen,
    setIsShareModalOpen,
    isShortcutsModalOpen,
    setIsShortcutsModalOpen,
    selectedFile,
    isUploadModalOpen,
    isCreateFolderModalOpen,
    isShareModalOpen,
    setActiveSection
  } = useApp();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifierKey = isMac ? e.metaKey : e.ctrlKey;

      // ? : Toggle Shortcuts
      if (e.key === '?' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        setIsShortcutsModalOpen(!isShortcutsModalOpen);
      }

      // Ctrl+N / Cmd+N: New Folder
      if (modifierKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsCreateFolderModalOpen(true);
      }

      // Ctrl+U / Cmd+U: Upload
      if (modifierKey && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        setIsUploadModalOpen(true);
      }

      // Navigation: g + key
      if (!modifierKey && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        if (e.key === '/') {
          e.preventDefault();
          const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
          if (searchInput) searchInput.focus();
          return;
        }

        const lastKey = (window as any)._lastKeyPress || '';
        if (lastKey.toLowerCase() === 'g') {
          if (e.key.toLowerCase() === 'd') setActiveSection('dashboard');
          if (e.key.toLowerCase() === 'f') setActiveSection('files');
          if (e.key.toLowerCase() === 's') setActiveSection('settings');
        }
        (window as any)._lastKeyPress = e.key;
      }

      // Esc: Close all
      if (e.key === 'Escape') {
        if (isShortcutsModalOpen) {
          setIsShortcutsModalOpen(false);
          return;
        }
        if (isShareModalOpen) {
          setIsShareModalOpen(false);
          return;
        }
        if (isUploadModalOpen) {
          setIsUploadModalOpen(false);
          return;
        }
        if (isCreateFolderModalOpen) {
          setIsCreateFolderModalOpen(false);
          return;
        }
        if (selectedFile) {
          setSelectedFile(null);
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedFile, 
    isUploadModalOpen, 
    isCreateFolderModalOpen, 
    isShareModalOpen,
    setIsCreateFolderModalOpen,
    setIsUploadModalOpen,
    setIsShareModalOpen,
    setSelectedFile
  ]);
};
