export type RoleId = 'district_admin' | 'block_user' | 'gp_user';

export type WorkStatus = 'Not Started' | 'Ongoing' | 'Completed' | 'On Hold';

export type FieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'textarea';

export interface MonitoringEvaluationParameter {
  key: string;
  label_hi: string;
  label_en: string;
}

export interface Role {
  id: RoleId;
  label_en: string;
  label_hi: string;
}

export interface User {
  id: string;
  name: string;
  user_id: string;
  visible_password?: string | null;
  role_id: RoleId;
  block_id: string | null;
  gram_panchayat_id: string | null;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface SchemeField {
  id: string;
  field_key: string;
  label_en: string;
  label_hi: string;
  field_type: FieldType;
  options: string[];
  required: boolean;
  order_index: number;
  section_en?: string;
}

export interface Scheme {
  id: string; // SCH-01 .. SCH-05
  code: string;
  name: string;
  description: string;
  color: string;
  is_active: boolean;
  fields: SchemeField[];
}

export interface Block {
  id: string;
  code: string;
  name_en: string;
  name_hi: string;
  is_active: boolean;
}

export interface VillageEntry {
  name_hi: string;
  population: number;
  patwari_halka: string;
}

export interface GramPanchayat {
  id: string;
  block_id: string;
  name_en: string;
  name_hi: string;
  lgd_code?: string;
  is_active: boolean;
  villages?: VillageEntry[];
}

export interface Attachment {
  id: string;
  work_id: string;
  scheme_id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  url: string;
  drive_file_id?: string;
  uploaded_by: string;
  uploaded_at: string;
}

export interface ProgressLog {
  id: string;
  work_id: string;
  status: WorkStatus;
  progress_percent: number;
  remarks: string;
  updated_by: string;
  updated_by_id: string;
  created_at: string;
}

export interface WorkItem {
  id: string;
  scheme_id: string;
  block_id: string;
  gram_panchayat_id: string;
  work_title: string;
  work_code: string;
  status: WorkStatus;
  progress_percent: number;
  responses: Record<string, string | number | boolean | string[]>;
  created_by: string;
  created_by_name: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  attachments: Attachment[];
  progress_logs: ProgressLog[];
}

export interface ActivityLog {
  id: string;
  user_id: string;
  user_name: string;
  user_role: RoleId;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface DistrictDashboardStats {
  totalSchemes: number;
  totalBlocks: number;
  totalGramPanchayats: number;
  totalWorks: number;
  notStartedWorks: number;
  ongoingWorks: number;
  completedWorks: number;
  onHoldWorks: number;
  overallProgress: number;
  byScheme: Array<{
    scheme_id: string;
    name: string;
    total: number;
    ongoing: number;
    completed: number;
    avgProgress: number;
  }>;
  byBlock: Array<{
    block_id: string;
    name_en: string;
    total: number;
    ongoing: number;
    completed: number;
    avgProgress: number;
  }>;
  byGP: Array<{
    gram_panchayat_id: string;
    name_en: string;
    block_id: string;
    total: number;
    completed: number;
    avgProgress: number;
  }>;
  recentUpdates: ProgressLog[];
  latestPhotos: Array<Attachment & { work_title: string }>;
}
