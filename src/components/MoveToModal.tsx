import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Folder, FolderTree, ChevronRight, Check } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

interface MoveToModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileIds: string[];
  mode: 'move' | 'copy';
}

export const MoveToModal: React.FC<MoveToModalProps> = ({ isOpen, onClose, fileIds, mode }) => {
  const { folders, moveFile, copyFile, batchMove, batchCopy } = useApp();
  const [selectedFolderId, setSelectedFolderId] = React.useState<string | null>(null);

  const handleAction = async () => {
    if (fileIds.length === 1) {
      if (mode === 'move') {
        moveFile(fileIds[0], selectedFolderId);
      } else {
        await copyFile(fileIds[0], selectedFolderId);
      }
    } else {
      if (mode === 'move') {
        batchMove(fileIds, selectedFolderId);
      } else {
        await batchCopy(fileIds, selectedFolderId);
      }
    }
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
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
          >
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tight">
                  {mode === 'move' ? 'Move to' : 'Copy to'}
                </h3>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                  Select destination folder
                </p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4 max-h-[400px] overflow-y-auto custom-scrollbar">
              <div className="space-y-2">
                <button
                  onClick={() => setSelectedFolderId(null)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border-2 ${
                    selectedFolderId === null 
                      ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800' 
                      : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-xl ${selectedFolderId === null ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                      <FolderTree size={20} />
                    </div>
                    <div className="text-left">
                      <p className={`font-bold text-sm ${selectedFolderId === null ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'}`}>
                        Root Directory
                      </p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Main workspace</p>
                    </div>
                  </div>
                  {selectedFolderId === null && <Check size={18} className="text-blue-600" />}
                </button>

                {folders.map(folder => (
                  <button
                    key={folder.id}
                    onClick={() => setSelectedFolderId(folder.id)}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border-2 ${
                      selectedFolderId === folder.id 
                        ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800' 
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-xl ${selectedFolderId === folder.id ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                        <Folder size={20} />
                      </div>
                      <div className="text-left">
                        <p className={`font-bold text-sm ${selectedFolderId === folder.id ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'}`}>
                          {folder.name}
                        </p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Folder</p>
                      </div>
                    </div>
                    {selectedFolderId === folder.id && <Check size={18} className="text-blue-600" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-6 py-3 rounded-2xl font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                className="flex-1 px-6 py-3 rounded-2xl bg-blue-600 text-white font-bold shadow-lg shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all active:scale-95"
              >
                {mode === 'move' ? 'Move Here' : 'Copy Here'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
