import { get } from 'idb-keyval';
import { FileMetadata } from '../types';
import { supabase } from '../lib/supabase';

export interface PublicShare {
  token: string;
  name: string;
  type: FileMetadata['type'];
  extension: string;
  size: number;
  description: string;
  file_url: string;
}

export const fileService = {
  /**
   * Generates a persistent shareable URL for a file
   */
  getShareUrl: (fileId: string): string => {
    return `https://med210b.github.io/Media-Box/?share=${encodeURIComponent(fileId)}`;
  },

  createPublicShare: async (file: FileMetadata): Promise<string> => {
    if (!supabase) throw new Error('Sharing is not configured. Add the Supabase environment variables first.');

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) throw new Error('Please sign in before sharing a file.');

    let blob = await get(file.id) as Blob | undefined;
    if (!blob && file.url) {
      const response = await fetch(file.url);
      if (!response.ok) throw new Error('The file could not be prepared for sharing.');
      blob = await response.blob();
    }
    if (!blob) throw new Error('The file data could not be found.');

    const storagePath = `${userData.user.id}/${file.id}-${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from('mediabox-files')
      .upload(storagePath, blob, { upsert: true, contentType: blob.type || 'application/octet-stream' });
    if (uploadError) throw uploadError;

    const { data: publicUrlData } = supabase.storage.from('mediabox-files').getPublicUrl(storagePath);
    const { data: share, error: shareError } = await supabase
      .from('shared_files')
      .insert({
        owner_id: userData.user.id,
        source_file_id: file.id,
        name: file.name,
        type: file.type,
        extension: file.extension,
        size: file.size,
        description: file.description || '',
        file_url: publicUrlData.publicUrl,
      })
      .select('token')
      .single();
    if (shareError) throw shareError;

    return fileService.getPublicShareUrl(share.token);
  },

  getPublicShareUrl: (token: string): string => {
    return `https://med210b.github.io/Media-Box/?share=${encodeURIComponent(token)}`;
  },

  getPublicShare: async (token: string): Promise<PublicShare | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase.rpc('get_public_share', { share_token: token });
    if (error) {
      console.error('Unable to load shared file:', error);
      return null;
    }
    return (data?.[0] ?? null) as PublicShare | null;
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
