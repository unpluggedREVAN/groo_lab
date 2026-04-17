/*
  # Add file_urls to PSM Processes and Automation Projects

  ## Changes
  - `psm_processes`: adds `file_urls` column (jsonb array of {label, url} objects)
  - `automation_projects`: adds `file_urls` column (jsonb array of {label, url} objects)

  ## Purpose
  Allow users to attach URL references (SharePoint links, Google Drive, etc.) 
  to both PSM processes and Automation Projects for quick access to related files.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'psm_processes' AND column_name = 'file_urls'
  ) THEN
    ALTER TABLE psm_processes ADD COLUMN file_urls jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'automation_projects' AND column_name = 'file_urls'
  ) THEN
    ALTER TABLE automation_projects ADD COLUMN file_urls jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;
