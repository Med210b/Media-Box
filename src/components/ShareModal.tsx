import React from 'react';
import { X, Copy, Share2, MoreHorizontal, Check, Download, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileMetadata } from '../types';
import { fileService } from '../services/fileService';

export const ShareModal: React.FC<{ isOpen: boolean; onClose: () => void; file: FileMetadata | null }> = ({ isOpen, onClose, file }) => {
  const [copied, setCopied] = React.useState(false);
  const [shareUrl, setShareUrl] = React.useState('');
  const [isPreparing, setIsPreparing] = React.useState(false);
  const [shareError, setShareError] = React.useState('');

  const prepareShare = async () => {
    if (!file) return;
    setIsPreparing(true);
    setShareError('');

    try {
      setShareUrl(await fileService.createPublicShare(file));
    } catch (error) {
      setShareError(error instanceof Error ? error.message : 'Unable to create a public share link.');
    } finally {
      setIsPreparing(false);
    }
  };

  React.useEffect(() => {
    if (isOpen && file) {
      setShareUrl('');
      prepareShare();
    }
  }, [isOpen, file?.id]);

  if (!file) return null;

  const handleNativeShare = async () => {
    const shared = await fileService.shareRawFile(file);

    if (!shared) {
      handleCopy();
    }
  };

  const handleCopy = () => {
    if (!shareUrl) return;

    navigator.clipboard.writeText(shareUrl);
    setCopied(true);

    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async () => {
    const url = await fileService.resolveFileUrl(file);

    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const shareOptions = [
    {
      label: 'Share File',
      icon: Share2,
      color: 'bg-indigo-500',
      action: handleNativeShare
    },
    {
      label: 'Copy Link',
      icon: Copy,
      color: 'bg-blue-500',
      action: handleCopy
    },
    {
      label: 'Download',
      icon: Download,
      color: 'bg-slate-700',
      action: handleDownload
    }
  ];

  return (
    <AnimatePresence>
      {isOpen && file && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-white">
                    Share File
                  </h3>

                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Invite others to view or download
                  </p>
                </div>

                <button
                  onClick={onClose}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-3xl mb-8 border border-slate-100 dark:border-slate-700">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 flex items-center justify-center text-blue-500 shadow-sm overflow-hidden shrink-0">
                  {file.thumbnailUrl ? (
                    <img
                      src={file.thumbnailUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Share2 size={24} />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 dark:text-white truncate">
                    {file.name}
                  </p>

                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    {file.extension} • {(file.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-8">
                {shareOptions.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={opt.action}
                    className="flex flex-col items-center gap-2 group"
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl ${opt.color} text-white flex items-center justify-center shadow-lg group-hover:scale-110 group-active:scale-95 transition-all`}
                    >
                      <opt.icon size={20} />
                    </div>

                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tighter">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Globe size={14} className="text-slate-400" />

                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Public Link
                  </p>
                </div>

                <div className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                  <input
                    readOnly
                    value={isPreparing ? 'Preparing secure link...' : shareUrl}
                    className="flex-1 bg-transparent border-none text-xs text-slate-500 dark:text-slate-400 px-2 outline-none"
                  />

                  <button
                    onClick={handleCopy}
                    disabled={!shareUrl || isPreparing}
                    className={`px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
                      copied
                        ? 'bg-green-500 text-white'
                        : 'bg-white dark:bg-slate-900 text-blue-600 shadow-sm hover:shadow-md'
                    }`}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}

                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-900/30">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                  <MoreHorizontal size={18} />

                  <span className="text-xs font-bold">
                    Permissions: View only
                  </span>
                </div>

                <button className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
                  Change
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};