export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DocumentPermission = "owner" | "editor" | "viewer";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface DocumentRow {
  id: string;
  title: string;
  content_json: Json;
  owner_id: string;
  is_starred: boolean;
  is_trashed: boolean;
  created_at: string;
  updated_at: string;
}

export interface DocumentShareRow {
  id: string;
  document_id: string;
  shared_with_user_id: string;
  permission: "editor" | "viewer";
  created_at: string;
}

export interface DocumentAttachmentRow {
  id: string;
  document_id: string;
  uploaded_by: string;
  filename: string;
  storage_path: string;
  file_size: number;
  mime_type: string;
  created_at: string;
}

export interface DocumentListItem extends DocumentRow {
  owner?: Pick<Profile, "id" | "email" | "full_name"> | null;
  permission: DocumentPermission;
  shared_count?: number;
}

export interface ShareWithProfile extends DocumentShareRow {
  profile: Pick<Profile, "id" | "email" | "full_name" | "avatar_url"> | null;
}

export interface DocumentWithMeta extends DocumentRow {
  owner: Pick<Profile, "id" | "email" | "full_name"> | null;
  permission: DocumentPermission;
  shares: ShareWithProfile[];
}
