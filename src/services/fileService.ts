import { get } from 'idb-keyval';
import { FileMetadata } from '../types';

export const fileService = {
  /**
   * Generates a persistent shareable URL for a file
   */
  getShareUrl: (fileId: string): string => {
    return `https://med210b.github.io/Media-Box/?share=${encodeURIComponent(fileId)}`;
  },

  /**
   * Resolves a file's blob data and returns a temporary object URL
   */
  resolveFileUrl: async (file: FileMetadata): Promise<string> => {
    try {
      const blob = await get(file.id) as Blob;
      if (blob) {
        return URL.createObjectURL(blob);
      }
      return file.url; // Fallback to recorded URL (for mock/external files)
    } catch (error) {
      console.error('Error resolving file URL:', error);
      return file.url;
    }
  },

  /**
   * Prepares a WhatsApp share link
   */
  getWhatsAppShareLink: (file: FileMetadata): string => {
    const shareUrl = fileService.getShareUrl(file.id);
    const text = `📁 Shared File: ${file.name}\n\nView the secure preview here:\n${shareUrl}`;
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  },

  /**
   * Attempts to share the raw file as an attachment using Native Web Share API
   */
  shareRawFile: async (file: FileMetadata): Promise<boolean> => {
    if (!navigator.share || !navigator.canShare) return false;

    try {
      const url = await fileService.resolveFileUrl(file);
      const response = await fetch(url);
      const blob = await response.blob();
      const shareFile = new File([blob], file.name, { type: blob.type });

      if (navigator.canShare({ files: [shareFile] })) {
        await navigator.share({
          files: [shareFile],
          title: file.name,
          text: `Shared via MediaBox`,
        });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to share raw file:', error);
      return false;
    }
  }
};
