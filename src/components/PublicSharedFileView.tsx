import React, { useEffect, useState } from 'react';
import { Download, FileText, Image as ImageIcon, Shield, Video as VideoIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { fileService, PublicShare } from '../services/fileService';

export const PublicSharedFileView: React.FC<{ shareToken: string }> = ({ shareToken }) => {
  const [share, setShare] = useState<PublicShare | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    fileService.getPublicShare(shareToken).then(result => {
      if (isCurrent) {
        setShare(result);
        setIsLoading(false);
      }
    });
    return () => { isCurrent = false; };
  }, [shareToken]);

  if (isLoading) {
    return <div className="min-h-screen grid place-items-center bg-slate-50 text-slate-500 font-bold">Loading shared file...</div>;
  }

  if (!share) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6 text-center">
        <div>
          <Shield size={48} className="mx-auto mb-5 text-red-500" />
          <h1 className="text-2xl font-black text-slate-800">Shared file unavailable</h1>
          <p className="mt-2 text-slate-500">This link may have expired or the file was removed.</p>
        </div>
      </div>
    );
  }

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = share.file_url;
    link.download = share.name;
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-3">
          <div className="grid place-items-center w-10 h-10 rounded-xl bg-blue-600 text-white"><Shield size={20} /></div>
          <div><p className="font-black">MediaBox</p><p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Shared file</p></div>
        </div>
        <button onClick={handleDownload} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
          <Download size={17} /> Download
        </button>
      </header>

      <section className="flex-1 flex items-center justify-center p-5 sm:p-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
          <div className="min-h-[55vh] bg-slate-100 flex items-center justify-center p-4 sm:p-10">
            {share.type === 'image' && <img src={share.file_url} alt={share.name} className="max-h-[65vh] max-w-full object-contain rounded-xl" />}
            {share.type === 'video' && <video src={share.file_url} controls className="max-h-[65vh] max-w-full rounded-xl" />}
            {(share.type === 'pdf' || share.type === 'document' || share.type === 'other') && (
              <div className="text-center">
                {share.type === 'pdf' ? <FileText size={72} className="mx-auto mb-5 text-red-500" /> : <ImageIcon size={72} className="mx-auto mb-5 text-blue-500" />}
                <p className="font-bold text-slate-700">Preview is not available for this file type.</p>
                <button onClick={handleDownload} className="mt-5 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white">Download file</button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4 p-5 sm:p-7">
            <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-black">{share.name}</h1><p className="mt-1 text-xs font-bold uppercase tracking-wider text-slate-400">{share.extension} · {(share.size / (1024 * 1024)).toFixed(1)} MB</p></div>
            <VideoIcon size={20} className="shrink-0 text-slate-300" />
          </div>
        </motion.div>
      </section>
    </main>
  );
};
