import { useState } from 'react';
import { api as supabase } from '../lib/api';
import { Download, Copy, CheckCheck, RefreshCw, Info } from 'lucide-react';

interface ExportSection {
  id: string;
  label: string;
  table: string;
  description: string;
}

const SECTIONS: ExportSection[] = [
  { id: 'tasks', label: 'Tareas & Daily Work', table: 'tasks', description: 'To-dos activos, en progreso y bloqueados' },
  { id: 'projects', label: 'Automation Projects', table: 'automation_projects', description: 'Backlog completo de 15 proyectos' },
  { id: 'psm', label: 'Procesos PSM', table: 'psm_processes', description: 'Reglas, cadencias, transacciones SAP' },
  { id: 'knowledge', label: 'Base de Conocimiento', table: 'knowledge_base', description: 'Conceptos, acrónimos y definiciones' },
  { id: 'people', label: 'Directorio - Personas', table: 'people', description: 'Equipo y stakeholders' },
  { id: 'vendors', label: 'Directorio - Proveedores', table: 'vendors', description: 'Proveedores con KPIs y contactos' },
  { id: 'tools', label: 'Herramientas & Recursos', table: 'tools_resources', description: 'SAP, RPMA, links y paths' },
  { id: 'sources', label: 'Fuentes de Datos', table: 'data_sources', description: 'Origen y acceso a cada fuente' },
  { id: 'opportunities', label: 'Oportunidades', table: 'opportunity_tracker', description: 'Tracker de oportunidades con proveedores' },
  { id: 'weekly', label: 'Weekly Notes', table: 'weekly_notes', description: 'Notas semanales recientes' },
];

const PRESETS = [
  {
    id: 'full_context',
    label: 'Contexto Completo para IA',
    description: 'Todo el workspace en un solo JSON. Ideal para sesiones largas de trabajo con Copilot.',
    sections: SECTIONS.map((s) => s.id),
    color: 'brand-primary',
  },
  {
    id: 'daily_briefing',
    label: 'Briefing Diario',
    description: 'Tareas, proyectos activos y procesos PSM. Para empezar el día con contexto.',
    sections: ['tasks', 'projects', 'psm'],
    color: 'blue-600',
  },
  {
    id: 'psm_context',
    label: 'Contexto PSM',
    description: 'Procesos, conocimiento, herramientas y fuentes. Para análisis de PSM.',
    sections: ['psm', 'knowledge', 'tools', 'sources'],
    color: 'emerald-700',
  },
  {
    id: 'vendor_review',
    label: 'Revisión de Proveedores',
    description: 'Proveedores, oportunidades y directorio. Para negociaciones y QBRs.',
    sections: ['vendors', 'opportunities', 'people'],
    color: 'amber-700',
  },
];

export default function AIExport() {
  const [selected, setSelected] = useState<Set<string>>(new Set(SECTIONS.map((s) => s.id)));
  const [exportData, setExportData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rowCounts, setRowCounts] = useState<Record<string, number>>({});
  const [lastExport, setLastExport] = useState<string | null>(null);

  function toggleSection(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function applyPreset(sections: string[]) {
    setSelected(new Set(sections));
  }

  async function generate() {
    setLoading(true);
    setExportData(null);
    const output: Record<string, unknown> = {
      _meta: {
        generated_at: new Date().toISOString(),
        context: 'P&G Grooming Purchases LA — Workspace Jose',
        role: 'PSM & Automation Analyst',
        bu: 'Grooming (Gillette, Braun)',
        region: 'Latin America',
        fy: 'FY25/26',
        manager: 'Cristian Rojas',
        sections_included: Array.from(selected),
      },
    };

    const counts: Record<string, number> = {};

    await Promise.all(
      SECTIONS.filter((s) => selected.has(s.id)).map(async (section) => {
        let result;
        if (section.table === 'weekly_notes') {
          result = await supabase.from(section.table).select('*').order('week_of', { ascending: false }).limit(4);
        } else {
          result = await supabase.from(section.table).select('*');
        }
        output[section.id] = result.data || [];
        counts[section.id] = (result.data || []).length;
      })
    );

    setRowCounts(counts);
    const json = JSON.stringify(output, null, 2);
    setExportData(json);
    setLastExport(new Date().toLocaleString('es-LA'));
    setLoading(false);
  }

  function copyToClipboard() {
    if (!exportData) return;
    navigator.clipboard.writeText(exportData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function download() {
    if (!exportData) return;
    const blob = new Blob([exportData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grooming-workspace-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalRows = Object.values(rowCounts).reduce((a, b) => a + b, 0);
  const estimatedTokens = exportData ? Math.round(exportData.length / 4) : 0;

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <div className="text-sm font-semibold text-slate-200 mb-1">Presets rápidos</div>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset.sections)}
                  className="card p-3 text-left hover:border-brand-primary/40 transition-all"
                >
                  <div className="text-xs font-semibold text-slate-200 mb-0.5">{preset.label}</div>
                  <div className="text-[10px] text-slate-500 leading-relaxed">{preset.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold text-slate-200">Secciones a incluir</div>
              <div className="flex gap-2">
                <button className="text-xs text-brand-light hover:text-white" onClick={() => setSelected(new Set(SECTIONS.map((s) => s.id)))}>Todo</button>
                <span className="text-slate-600">·</span>
                <button className="text-xs text-slate-500 hover:text-white" onClick={() => setSelected(new Set())}>Ninguno</button>
              </div>
            </div>
            <div className="space-y-1.5">
              {SECTIONS.map((section) => (
                <label key={section.id} className={`flex items-center gap-3 card p-3 cursor-pointer transition-all ${selected.has(section.id) ? 'border-brand-primary/30 bg-brand-primary/5' : 'opacity-50'}`}>
                  <input type="checkbox" checked={selected.has(section.id)} onChange={() => toggleSection(section.id)} className="rounded" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-slate-300">{section.label}</div>
                    <div className="text-[10px] text-slate-500">{section.description}</div>
                  </div>
                  {rowCounts[section.id] !== undefined && (
                    <span className="text-xs text-slate-500">{rowCounts[section.id]} reg.</span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <button className="btn-primary w-full justify-center" onClick={generate} disabled={loading || selected.size === 0}>
            {loading ? <><RefreshCw size={14} className="animate-spin" /> Generando...</> : <><Download size={14} /> Generar JSON ({selected.size} secciones)</>}
          </button>
        </div>

        <div className="space-y-4">
          {exportData ? (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-slate-200">JSON generado</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {totalRows} registros · ~{estimatedTokens.toLocaleString()} tokens · {lastExport}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn-secondary text-xs" onClick={copyToClipboard}>
                    {copied ? <><CheckCheck size={13} className="text-emerald-400" /> Copiado</> : <><Copy size={13} /> Copiar</>}
                  </button>
                  <button className="btn-primary text-xs" onClick={download}>
                    <Download size={13} /> Descargar
                  </button>
                </div>
              </div>

              <div className="card p-3 border-brand-primary/20 bg-dark-800">
                <div className="flex items-start gap-2 mb-2">
                  <Info size={13} className="text-brand-light flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-400">
                    <span className="font-medium text-slate-300">Cómo usar con Copilot/IA: </span>
                    Copia el JSON y en tu sesión de IA escribe: <span className="text-brand-light font-mono">"Aquí está mi workspace de trabajo. Úsalo como contexto para ayudarme con..."</span>
                  </div>
                </div>
              </div>

              <div className="card overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 border-b border-dark-400 bg-dark-800">
                  <span className="text-xs font-mono text-slate-500">workspace_export.json</span>
                  <span className="text-xs text-slate-600">{(exportData.length / 1024).toFixed(1)} KB</span>
                </div>
                <pre className="p-3 text-xs font-mono text-slate-400 overflow-auto max-h-96 leading-relaxed whitespace-pre-wrap break-all">{exportData}</pre>
              </div>
            </>
          ) : (
            <div className="card p-8 flex flex-col items-center justify-center text-center h-full min-h-64">
              <Download size={32} className="text-slate-600 mb-3" />
              <div className="text-sm text-slate-400 mb-1">Selecciona las secciones y genera el JSON</div>
              <div className="text-xs text-slate-600">El archivo incluirá todo el contexto de tu workspace para que puedas pegarlo en Copilot, Claude, o cualquier IA.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
