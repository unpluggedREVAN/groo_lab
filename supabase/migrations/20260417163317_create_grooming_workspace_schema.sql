
/*
  # Grooming Purchases LA - Complete Workspace Schema
  Full database for Jose's P&G Grooming Purchases LA role.
  50% PSM + 50% Automation Projects workspace.
*/

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done', 'blocked', 'cancelled')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  type text NOT NULL DEFAULT 'other' CHECK (type IN ('psm', 'automation', 'admin', 'meeting', 'report', 'other')),
  due_date date,
  linked_project_id uuid,
  linked_process_id uuid,
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  is_recurring boolean DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_tasks" ON tasks FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS automation_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  status text NOT NULL DEFAULT 'backlog' CHECK (status IN ('backlog', 'in_progress', 'on_hold', 'done', 'cancelled', 'scoping')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  phase text DEFAULT 'discovery',
  business_value text DEFAULT '',
  effort_estimate text DEFAULT '',
  stakeholders jsonb DEFAULT '[]',
  scope text DEFAULT '',
  tech_stack text[] DEFAULT '{}',
  data_sources_used text[] DEFAULT '{}',
  tools_used text[] DEFAULT '{}',
  blockers text DEFAULT '',
  start_date date,
  target_date date,
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  progress_pct integer DEFAULT 0 CHECK (progress_pct >= 0 AND progress_pct <= 100),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE automation_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_projects" ON automation_projects FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS psm_processes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  cadence text DEFAULT '',
  category text DEFAULT 'general',
  data_sources jsonb DEFAULT '[]',
  sap_transactions jsonb DEFAULT '[]',
  rpma_reports jsonb DEFAULT '[]',
  key_metrics jsonb DEFAULT '[]',
  rules jsonb DEFAULT '[]',
  stakeholders jsonb DEFAULT '[]',
  step_by_step jsonb DEFAULT '[]',
  output text DEFAULT '',
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE psm_processes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_psm" ON psm_processes FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS knowledge_base (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term text NOT NULL,
  acronym text DEFAULT '',
  definition text NOT NULL,
  context text DEFAULT '',
  category text DEFAULT 'general',
  related_terms text[] DEFAULT '{}',
  examples text DEFAULT '',
  importance text DEFAULT 'medium',
  tags text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE knowledge_base ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_kb" ON knowledge_base FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text DEFAULT '',
  area text DEFAULT '',
  bu text DEFAULT '',
  region text DEFAULT '',
  email text DEFAULT '',
  teams_alias text DEFAULT '',
  is_manager boolean DEFAULT false,
  manager_id uuid,
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_people" ON people FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text DEFAULT '',
  country text DEFAULT '',
  region text DEFAULT '',
  contact_name text DEFAULT '',
  contact_email text DEFAULT '',
  spend_category text DEFAULT '',
  materials text[] DEFAULT '{}',
  sap_vendor_code text DEFAULT '',
  performance_tier text DEFAULT 'standard',
  otif_target numeric DEFAULT 95,
  lead_time_weeks numeric DEFAULT 0,
  moq_units numeric DEFAULT 0,
  currency text DEFAULT 'USD',
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_vendors" ON vendors FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS tools_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL DEFAULT 'tool',
  description text DEFAULT '',
  url_or_path text DEFAULT '',
  access_method text DEFAULT '',
  login_required boolean DEFAULT false,
  category text DEFAULT 'general',
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  is_favorite boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE tools_resources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_tools" ON tools_resources FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS data_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  tool text NOT NULL DEFAULT '',
  location_detail text DEFAULT '',
  fields_available text[] DEFAULT '{}',
  filters text DEFAULT '',
  use_case text DEFAULT '',
  how_to_access text DEFAULT '',
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE data_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_datasources" ON data_sources FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS weekly_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_of date NOT NULL,
  content text DEFAULT '',
  wins text DEFAULT '',
  blockers text DEFAULT '',
  focus_next_week text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE weekly_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_weekly" ON weekly_notes FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS opportunity_tracker (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  vendor_id uuid,
  category text DEFAULT 'cost_savings',
  description text DEFAULT '',
  estimated_value text DEFAULT '',
  status text DEFAULT 'identified',
  owner text DEFAULT '',
  target_date date,
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE opportunity_tracker ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_opps" ON opportunity_tracker FOR ALL TO anon USING (true) WITH CHECK (true);
