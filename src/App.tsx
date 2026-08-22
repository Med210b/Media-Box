/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { FileManager } from './components/FileManager';
import { Settings } from './components/Settings';
import { FilePreview } from './components/FilePreview';
import { UploadModal } from './components/UploadModal';
import { CreateFolderModal } from './components/CreateFolderModal';
import { ShareModal } from './components/ShareModal';
import { MoveToModal } from './components/MoveToModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { BatchActionBar } from './components/BatchActionBar';
import { SharedFileView } from './components/SharedFileView';
import { FileMetadata } from './types';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

const MainLayout = () => {
  const { 
    activeSection, 
    theme, 
    selectedFile, 
    setSelectedFile,
    isUploadModalOpen,
    setIsUploadModalOpen,
    isCreateFolderModalOpen,
    setIsCreateFolderModalOpen,
    isShareModalOpen,
    setIsShareModalOpen,
    isMoveToModalOpen,
    setIsMoveToModalOpen,
    moveToModalConfig
  } = useApp();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Initialize keyboard shortcuts
  useKeyboardShortcuts();

  // Apply theme to body
  React.useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <Dashboard />;
      case 'settings':
        return <Settings />;
      case 'files':
      case 'favorites':
      case 'recent':
      case 'shared':
      case 'trash':
      case 'category':
        return <FileManager />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header onMenuClick={() => setIsSidebarOpen(true)} />
        
        <main className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8 lg:p-10">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>

      <FilePreview />

      <UploadModal 
        isOpen={isUploadModalOpen} 
        onClose={() => setIsUploadModalOpen(false)} 
      />

      <CreateFolderModal 
        isOpen={isCreateFolderModalOpen} 
        onClose={() => setIsCreateFolderModalOpen(false)} 
      />

      <ShareModal 
        isOpen={isShareModalOpen} 
        onClose={() => setIsShareModalOpen(false)} 
        file={selectedFile} 
      />
      <MoveToModal 
        isOpen={isMoveToModalOpen} 
        onClose={() => setIsMoveToModalOpen(false)} 
        fileIds={moveToModalConfig.fileIds}
        mode={moveToModalConfig.mode}
      />
      <ShortcutsModal />
      <BatchActionBar />
    </div>
  );
};

export default function App() {
  const [shareId, setShareId] = useState<string | null>(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sId = params.get('share');
    if (sId) {
      setShareId(sId);
    }
  }, []);

  return (
    <AppProvider>
      {shareId ? <SharedFileView shareId={shareId} /> : <MainLayout />}
    </AppProvider>
  );
}
