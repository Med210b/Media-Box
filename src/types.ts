export type FileType = 'image' | 'video' | 'pdf' | 'document' | 'spreadsheet' | 'presentation' | 'archive' | 'other';

export interface FileMetadata {
  id: string;
  name: string;
  originalName: string;
  type: FileType;
  extension: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
  folderId: string | null;
  category: string;
  tags: string[];
  description: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  isFavorite: boolean;
  isDeleted: boolean;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  category?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
}

export type ViewMode = 'grid' | 'list';

export type ActiveSection = 'dashboard' | 'files' | 'favorites' | 'recent' | 'shared' | 'trash' | 'settings' | 'category';

export interface AppState {
  files: FileMetadata[];
  folders: Folder[];
  currentUser: User;
  viewMode: ViewMode;
  activeSection: ActiveSection;
  activeCategory?: string;
  currentFolderId: string | null;
  searchQuery: string;
  theme: 'light' | 'dark' | 'system';
  selectedIds: string[];
}
