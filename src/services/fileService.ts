import { get } from 'idb-keyval';
import { FileMetadata } from '../types';
import { supabase } from '../lib/supabase';

const STORAGE_BUCKET = 'mediabox-files';
const FILES_TABLE = 'user_files';

export interface PublicShare {
  token: string;
  name: string;
  type: FileMetadata['type'];
  extension: string;
  size: number;
  description: string;
  file_url: string;
}

type FileMetadataUpdates = Partial<
  Pick<
    FileMetadata,
    | 'name'
    | 'folderId'
    | 'category'
    | 'tags'
    | 'description'
    | 'isFavorite'
    | 'isDeleted'
    | 'updatedAt'
  >
>;

const getCurrentUser = async () => {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  if (!user) {
    throw new Error('Please sign in first.');
  }

  return user;
};

const extensionFromName = (name: string): string => {
  const parts = name.split('.');
  return parts.length > 1 ? parts.pop() || '' : '';
};

const mapDatabaseFile = (row: any): FileMetadata => {
  return {
    id: String(row.id),
    name: row.name || row.original_name || 'Unnamed file',
    originalName:
      row.original_name || row.name || 'Unnamed file',
    type: (row.type || 'other') as FileMetadata['type'],
    extension:
      row.extension ||
      extensionFromName(row.name || row.original_name || ''),
    size: Number(row.size || 0),
    url: row.url || '',
    thumbnailUrl: row.thumbnail_url || undefined,
    folderId: row.folder_id ?? null,
    category: row.category || 'Others',
    tags: Array.isArray(row.tags) ? row.tags : [],
    description: row.description || '',
    createdAt:
      row.created_at ||
      new Date().toISOString(),
    updatedAt:
      row.updated_at ||
      row.created_at ||
      new Date().toISOString(),
    ownerId: String(row.owner_id),
    isFavorite: Boolean(row.is_favorite),
    isDeleted: Boolean(row.is_deleted),
  };
};

const getStoragePath = (
  userId: string,
  file: FileMetadata
): string => {
  return `${userId}/${file.id}-${file.name}`;
};

const getStoragePathFromUrl = (
  url: string
): string | null => {
  if (!url) return null;

  const marker =
    `/storage/v1/object/public/${STORAGE_BUCKET}/`;

  const index = url.indexOf(marker);

  if (index === -1) {
    return null;
  }

  return decodeURIComponent(
    url.substring(index + marker.length)
  );
};

export const fileService = {
  /**
   * Generates a persistent shareable URL for a file.
   */
  getShareUrl: (fileId: string): string => {
    return `https://med210b.github.io/Media-Box/?share=${encodeURIComponent(
      fileId
    )}`;
  },

  /**
   * Uploads the actual file to Supabase Storage and
   * stores its metadata in public.user_files.
   */
  uploadFile: async (
    file: File,
    metadata: FileMetadata
  ): Promise<FileMetadata> => {
    const user = await getCurrentUser();

    if (metadata.ownerId !== user.id) {
      metadata = {
        ...metadata,
        ownerId: user.id,
      };
    }

    const storagePath = getStoragePath(
      user.id,
      metadata
    );

    const { error: uploadError } =
      await supabase!
        .storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file, {
          upsert: true,
          contentType:
            file.type ||
            'application/octet-stream',
          cacheControl: '3600',
        });

    if (uploadError) {
      throw new Error(
        `Supabase Storage upload failed: ${uploadError.message}`
      );
    }

    const {
      data: publicUrlData,
    } = supabase!
      .storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    const publicUrl =
      publicUrlData.publicUrl;

    const row = {
      id: metadata.id,
      owner_id: user.id,
      name: metadata.name,
      original_name:
        metadata.originalName,
      type: metadata.type,
      extension:
        metadata.extension,
      size: metadata.size,
      url: publicUrl,
      thumbnail_url:
        metadata.thumbnailUrl || null,
      folder_id:
        metadata.folderId,
      category:
        metadata.category,
      tags:
        metadata.tags || [],
      description:
        metadata.description || '',
      created_at:
        metadata.createdAt,
      updated_at:
        metadata.updatedAt,
      is_favorite:
        metadata.isFavorite,
      is_deleted:
        metadata.isDeleted,
    };

    const {
      data,
      error: databaseError,
    } = await supabase!
      .from(FILES_TABLE)
      .upsert(row, {
        onConflict: 'id',
      })
      .select()
      .single();

    if (databaseError) {
      // If metadata creation fails, remove the uploaded
      // physical file so Storage and database don't get
      // out of sync.
      try {
        await supabase!
          .storage
          .from(STORAGE_BUCKET)
          .remove([storagePath]);
      } catch {
        // Ignore cleanup failure.
      }

      throw new Error(
        `Supabase database save failed: ${databaseError.message}`
      );
    }

    return mapDatabaseFile(data);
  },

  /**
   * Loads the current user's files from Supabase.
   *
   * This is the source of truth for the library.
   * IndexedDB is NOT used to build the cloud library.
   */
  listUserFiles: async (): Promise<FileMetadata[]> => {
    const user = await getCurrentUser();

    const {
      data,
      error,
    } = await supabase!
      .from(FILES_TABLE)
      .select('*')
      .eq('owner_id', user.id)
      .order('created_at', {
        ascending: false,
      });

    if (error) {
      throw new Error(
        `Unable to load files from Supabase: ${error.message}`
      );
    }

    return (data || []).map(
      mapDatabaseFile
    );
  },

  /**
   * Gets the actual file.
   *
   * First use IndexedDB when available because it is
   * faster on the same device.
   *
   * If IndexedDB doesn't contain it, download it
   * directly from Supabase Storage/public URL.
   *
   * This is what makes PC -> phone work.
   */
  getFileBlob: async (
    file: FileMetadata
  ): Promise<Blob> => {
    try {
      const cached =
        (await get(file.id)) as
          | Blob
          | File
          | undefined;

      if (cached) {
        return cached;
      }
    } catch {
      // Local cache is optional.
    }

    if (!file.url) {
      throw new Error(
        `No cloud URL is available for "${file.name}".`
      );
    }

    const response =
      await fetch(file.url);

    if (!response.ok) {
      throw new Error(
        `Unable to download "${file.name}" from Supabase Storage. HTTP ${response.status}.`
      );
    }

    return await response.blob();
  },

  /**
   * Resolves a file to a browser URL.
   *
   * Uses IndexedDB cache if present.
   * Otherwise fetches the cloud file and creates
   * a temporary object URL.
   */
  resolveFileUrl: async (
    file: FileMetadata
  ): Promise<string> => {
    try {
      const cached =
        (await get(file.id)) as
          | Blob
          | File
          | undefined;

      if (cached) {
        return URL.createObjectURL(
          cached
        );
      }
    } catch {
      // Ignore local cache errors.
    }

    if (file.url) {
      return file.url;
    }

    const blob =
      await fileService.getFileBlob(
        file
      );

    return URL.createObjectURL(
      blob
    );
  },

  /**
   * Updates file metadata in Supabase.
   */
  updateFileMetadata: async (
    fileId: string,
    updates: FileMetadataUpdates
  ): Promise<FileMetadata> => {
    const user = await getCurrentUser();

    const databaseUpdates: Record<
      string,
      unknown
    > = {
      updated_at:
        updates.updatedAt ||
        new Date().toISOString(),
    };

    if (
      updates.name !== undefined
    ) {
      databaseUpdates.name =
        updates.name;
    }

    if (
      updates.folderId !== undefined
    ) {
      databaseUpdates.folder_id =
        updates.folderId;
    }

    if (
      updates.category !== undefined
    ) {
      databaseUpdates.category =
        updates.category;
    }

    if (
      updates.tags !== undefined
    ) {
      databaseUpdates.tags =
        updates.tags;
    }

    if (
      updates.description !== undefined
    ) {
      databaseUpdates.description =
        updates.description;
    }

    if (
      updates.isFavorite !== undefined
    ) {
      databaseUpdates.is_favorite =
        updates.isFavorite;
    }

    if (
      updates.isDeleted !== undefined
    ) {
      databaseUpdates.is_deleted =
        updates.isDeleted;
    }

    const {
      data,
      error,
    } = await supabase!
      .from(FILES_TABLE)
      .update(databaseUpdates)
      .eq('id', fileId)
      .eq('owner_id', user.id)
      .select()
      .single();

    if (error) {
      throw new Error(
        `Unable to update file metadata: ${error.message}`
      );
    }

    return mapDatabaseFile(data);
  },

  /**
   * Permanently deletes both:
   * 1. Database metadata
   * 2. Physical Storage object
   */
  deleteFile: async (
    fileId: string
  ): Promise<void> => {
    const user =
      await getCurrentUser();

    const {
      data: fileRow,
      error: fetchError,
    } = await supabase!
      .from(FILES_TABLE)
      .select('*')
      .eq('id', fileId)
      .eq('owner_id', user.id)
      .maybeSingle();

    if (fetchError) {
      throw new Error(
        `Unable to find file before deletion: ${fetchError.message}`
      );
    }

    if (!fileRow) {
      return;
    }

    const file =
      mapDatabaseFile(fileRow);

    const storagePath =
      getStoragePathFromUrl(
        file.url
      ) ||
      getStoragePath(
        user.id,
        file
      );

    const {
      error: databaseError,
    } = await supabase!
      .from(FILES_TABLE)
      .delete()
      .eq('id', fileId)
      .eq('owner_id', user.id);

    if (databaseError) {
      throw new Error(
        `Unable to delete file metadata: ${databaseError.message}`
      );
    }

    if (storagePath) {
      const {
        error: storageError,
      } = await supabase!
        .storage
        .from(STORAGE_BUCKET)
        .remove([
          storagePath,
        ]);

      if (storageError) {
        console.error(
          'File metadata was deleted, but Storage cleanup failed:',
          storageError
        );
      }
    }
  },

  /**
   * Migrates an old file that existed only in
   * IndexedDB/localStorage into Supabase.
   */
  migrateLocalFile: async (
    file: FileMetadata,
    blob: Blob
  ): Promise<FileMetadata> => {
    const upload = new File(
      [blob],
      file.name,
      {
        type:
          blob.type ||
          'application/octet-stream',
      }
    );

    return await fileService.uploadFile(
      upload,
      file
    );
  },

  /**
   * Creates a persistent public share.
   */
  createPublicShare: async (
    file: FileMetadata
  ): Promise<string> => {
    const user =
      await getCurrentUser();

    const blob =
      await fileService.getFileBlob(
        file
      );

    const storagePath =
      getStoragePath(
        user.id,
        file
      );

    const {
      error: uploadError,
    } = await supabase!
      .storage
      .from(STORAGE_BUCKET)
      .upload(
        storagePath,
        blob,
        {
          upsert: true,
          contentType:
            blob.type ||
            'application/octet-stream',
        }
      );

    if (uploadError) {
      throw uploadError;
    }

    const {
      data: publicUrlData,
    } = supabase!
      .storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(
        storagePath
      );

    const {
      data: share,
      error: shareError,
    } = await supabase!.rpc(
      'create_public_share',
      {
        source_file_id:
          file.id,
        share_name:
          file.name,
        share_type:
          file.type,
        share_extension:
          file.extension,
        share_size:
          file.size,
        share_description:
          file.description || '',
        share_file_url:
          publicUrlData.publicUrl,
      }
    );

    if (shareError) {
      throw shareError;
    }

    return fileService.getPublicShareUrl(
      share
    );
  },

  getPublicShareUrl: (
    token: string
  ): string => {
    return `https://med210b.github.io/Media-Box/?share=${encodeURIComponent(
      token
    )}`;
  },

  getPublicShare: async (
    token: string
  ): Promise<PublicShare | null> => {
    if (!supabase) {
      return null;
    }

    const {
      data,
      error,
    } = await supabase.rpc(
      'get_public_share',
      {
        share_token: token,
      }
    );

    if (error) {
      console.error(
        'Unable to load shared file:',
        error
      );
      return null;
    }

    return (
      data?.[0] ?? null
    ) as PublicShare | null;
  },

  /**
   * Generates the WhatsApp share link.
   */
  getWhatsAppShareLink: (
    file: FileMetadata
  ): string => {
    const shareUrl =
      fileService.getShareUrl(
        file.id
      );

    const text =
      `📁 Shared File: ${file.name}\n\nView the secure preview here:\n${shareUrl}`;

    return `https://api.whatsapp.com/send?text=${encodeURIComponent(
      text
    )}`;
  },

  /**
   * Uses the native Web Share API to share
   * the actual file as an attachment.
   */
  shareRawFile: async (
    file: FileMetadata
  ): Promise<boolean> => {
    if (
      !navigator.share ||
      !navigator.canShare
    ) {
      return false;
    }

    try {
      const blob =
        await fileService.getFileBlob(
          file
        );

      const shareFile =
        new File(
          [blob],
          file.name,
          {
            type:
              blob.type ||
              'application/octet-stream',
          }
        );

      if (
        navigator.canShare({
          files: [shareFile],
        })
      ) {
        await navigator.share({
          files: [shareFile],
          title: file.name,
          text: 'Shared via MediaBox',
        });

        return true;
      }

      return false;
    } catch (error) {
      console.error(
        'Failed to share raw file:',
        error
      );

      return false;
    }
  },
};