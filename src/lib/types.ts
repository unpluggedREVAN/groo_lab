export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'done' | 'blocked' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  type: 'psm' | 'automation' | 'admin' | 'meeting' | 'report' | 'other';
  due_date: string | null;
  linked_project_id: string | null;
  linked_process_id: string | null;
  tags: string[];
  notes: string;
  is_recurring: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AutomationProject {
  id: string;
  code: string;
  title: string;
  description: string;
  status: 'backlog' | 'in_progress' | 'on_hold' | 'done' | 'cancelled' | 'scoping';
  priority: 'low' | 'medium' | 'high' | 'critical';
  phase: string;
  business_value: string;
  effort_estimate: string;
  stakeholders: { name: string; role: string }[];
  scope: string;
  tech_stack: string[];
  data_sources_used: string[];
  tools_used: string[];
  blockers: string;
  start_date: string | null;
  target_date: string | null;
  tags: string[];
  notes: string;
  progress_pct: number;
  file_urls: { label: string; url: string }[];
  created_at: string;
  updated_at: string;
}

export interface PsmProcess {
  id: string;
  code: string;
  name: string;
  description: string;
  cadence: string;
  category: string;
  data_sources: { name: string; desc: string }[];
  sap_transactions: { tx: string; desc: string }[];
  rpma_reports: { report: string; desc: string }[];
  key_metrics: { metric: string; target: string }[];
  rules: { rule: string }[];
  stakeholders: { name: string; role?: string }[];
  step_by_step: { step: number; action: string }[];
  output: string;
  tags: string[];
  notes: string;
  file_urls: { label: string; url: string }[];
  created_at: string;
  updated_at: string;
}

export interface KnowledgeEntry {
  id: string;
  term: string;
  acronym: string;
  definition: string;
  context: string;
  category: 'psm' | 'automation' | 'pg_structure' | 'finance' | 'supply_chain' | 'tools' | 'kpi' | 'general';
  related_terms: string[];
  examples: string;
  importance: 'low' | 'medium' | 'high' | 'critical';
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface Person {
  id: string;
  name: string;
  role: string;
  area: string;
  bu: string;
  region: string;
  email: string;
  teams_alias: string;
  is_manager: boolean;
  manager_id: string | null;
  tags: string[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Vendor {
  id: string;
  name: string;
  category: string;
  country: string;
  region: string;
  contact_name: string;
  contact_email: string;
  spend_category: string;
  materials: string[];
  sap_vendor_code: string;
  performance_tier: 'strategic' | 'preferred' | 'standard' | 'at_risk';
  otif_target: number;
  lead_time_weeks: number;
  moq_units: number;
  currency: string;
  tags: string[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ToolResource {
  id: string;
  name: string;
  type: 'tool' | 'link' | 'sap_tx' | 'rpma_report' | 'local_path' | 'sharepoint' | 'file' | 'database' | 'contact';
  description: string;
  url_or_path: string;
  access_method: string;
  login_required: boolean;
  category: string;
  tags: string[];
  notes: string;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface DataSource {
  id: string;
  name: string;
  tool: string;
  location_detail: string;
  fields_available: string[];
  filters: string;
  use_case: string;
  how_to_access: string;
  tags: string[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface WeeklyNote {
  id: string;
  week_of: string;
  content: string;
  wins: string;
  blockers: string;
  focus_next_week: string;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  title: string;
  vendor_id: string | null;
  category: 'cost_savings' | 'lead_time' | 'moq_reduction' | 'quality' | 'resilience' | 'process';
  description: string;
  estimated_value: string;
  status: 'identified' | 'in_analysis' | 'in_negotiation' | 'approved' | 'implemented' | 'rejected';
  owner: string;
  target_date: string | null;
  tags: string[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export type Page =
  | 'dashboard'
  | 'tasks'
  | 'psm'
  | 'projects'
  | 'knowledge'
  | 'directory'
  | 'tools'
  | 'opportunities'
  | 'weekly'
  | 'export';
