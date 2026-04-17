import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { AutomationProject } from '../lib/types';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import {
  Plus, Search, CreditCard as Edit2, Trash2, Zap, Target, Code, Database,
  Users, Link, ExternalLink, X, Calendar, FileText
} from 'lucide-react';

const STATUSES = ['backlog', 'scoping', 'in_progress', 'on_hold', 'done', 'cancelled'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const PHASES = ['discovery', 'scoping', 'development', 'testing', 'pilot', 'deployed', 'maintenance'];

const statusOrder = ['in_progress', 'scoping', 'backlog', 'on_hold', 'done', 'cancelled'];
const statusLabels: Record<string, string> = {
  in_progress: 'En Progreso',
  scoping: 'Scoping',
  backlog: 'Backlog',
  on_hold: 'En Pausa',
  done: 'Completado',
  cancelled: 'Cancelado',
};

type FileUrl = { label: string; url: string };

function FileUrlEditor({ value, onChange }: { value: FileUrl[]; onChange: (v: FileUrl[]) => void }) {
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');

  function add() {
    if (!url.trim()) return;
    onChange([...value, { label: label.trim() || url.trim(), url: url.trim() }]);
    setLabel('');
    setUrl('');
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className="input flex-1 text-xs" placeholder="Etiqueta (ej: PRD, Spec, Demo)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <input className="input flex-1 text-xs" placeholder="URL (https://...)" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button type="button" className="btn-secondary text-xs px-3 flex-shrink-0" onClick={add}><Plus size={12} /></button>
      </div>
      {value.length > 0 && (
        <div className="space-y-1">
          {value.map((f, i) => (
            <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 bg-dark-600 rounded-lg border border-dark-400">
              <Link size={11} className="text-brand-light flex-shrink-0" />
              <span className="text-xs text-slate-300 flex-1 truncate">{f.label}</span>
              <span className="text-xs text-slate-500 truncate max-w-[200px]">{f.url}</span>
              <button type="button" onClick={() => onChange(value.filter((_, idx) => idx !== i))} className="text-slate-600 hover:text-red-400 flex-shrink-0"><X size={11} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StakeholdersEditor({ value, onChange }: { value: { name: string; role: string }[]; onChange: (v: { name: string; role: string }[]) => void }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');

  function add() {
    if (!name.trim()) return;
    onChange([...value, { name: name.trim(), role: role.trim() }]);
    setName('');
    setRole('');
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className="input flex-1 text-xs" placeholder="Nombre" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <input className="input flex-1 text-xs" placeholder="Rol (ej: Sponsor, Dev, PO)" value={role} onChange={(e) => setRole(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button type="button" className="btn-secondary text-xs px-3 flex-shrink-0" onClick={add}><Plus size={12} /></button>
      </div>
      {value.length > 0 && (
        <div className="space-y-1 max-h-40 overflow-y-auto">
          {value.map((s, i) => (
            <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 bg-dark-600 rounded-lg border border-dark-400">
              <Users size={11} className="text-slate-500 flex-shrink-0" />
              <span className="text-xs text-slate-200 font-medium w-32 flex-shrink-0 truncate">{s.name}</span>
              <span className="text-xs text-slate-500 flex-1 truncate">{s.role}</span>
              <button type="button" onClick={() => onChange(value.filter((_, idx) => idx !== i))} className="text-slate-600 hover:text-red-400 flex-shrink-0"><X size={11} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TagsInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  return (
    <input
      className="input w-full text-xs"
      value={value.join(', ')}
      onChange={(e) => onChange(e.target.value.split(',').map((t) => t.trim()).filter(Boolean))}
      placeholder={placeholder || 'Separados por coma...'}
    />
  );
}

export default function AutomationProjects() {
  const [projects, setProjects] = useState<AutomationProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AutomationProject | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Partial<AutomationProject> | null>(null);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState<'board' | 'list'>('list');

  async function load() {
    const { data } = await supabase.from('automation_projects').select('*').order('code');
    setProjects(data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const filtered = projects.filter((p) => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) || p.code.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || p.status === filterStatus;
    return matchSearch && matchStatus;
  });

  async function save() {
    if (!editing?.code || !editing?.title) return;
    setSaving(true);
    if (editing.id) {
      await supabase.from('automation_projects').update({ ...editing, updated_at: new Date().toISOString() }).eq('id', editing.id);
    } else {
      await supabase.from('automation_projects').insert([{ ...editing }]);
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    load();
  }

  async function deleteProject(id: string) {
    await supabase.from('automation_projects').delete().eq('id', id);
    if (selected?.id === id) setSelected(null);
    load();
  }

  function openNew() {
    setEditing({
      code: '', title: '', description: '', status: 'backlog', priority: 'medium',
      phase: 'discovery', tech_stack: [], data_sources_used: [], tools_used: [],
      tags: [], progress_pct: 0, stakeholders: [], file_urls: [],
      business_value: '', effort_estimate: '', blockers: '', notes: '', scope: '',
      start_date: null, target_date: null,
    });
    setShowForm(true);
  }

  function openEdit(p: AutomationProject) {
    setEditing({ ...p, file_urls: p.file_urls || [], stakeholders: p.stakeholders || [] });
    setShowForm(true);
  }

  const grouped = statusOrder.reduce((acc, s) => {
    acc[s] = filtered.filter((p) => p.status === s);
    return acc;
  }, {} as Record<string, AutomationProject[]>);

  const activeCount = projects.filter((p) => p.status === 'in_progress').length;
  const totalProgress = projects.length > 0 ? Math.round(projects.reduce((s, p) => s + p.progress_pct, 0) / projects.length) : 0;

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Cargando...</div>;

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input pl-8 w-60 text-xs" placeholder="Buscar proyecto..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select w-36 text-xs" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">Todos los estados</option>
            {STATUSES.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 bg-dark-600 rounded-lg border border-dark-400">
            <button onClick={() => setView('list')} className={`px-2.5 py-1 rounded text-xs transition-colors ${view === 'list' ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-white'}`}>Lista</button>
            <button onClick={() => setView('board')} className={`px-2.5 py-1 rounded text-xs transition-colors ${view === 'board' ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-white'}`}>Board</button>
          </div>
          <button className="btn-primary text-xs" onClick={openNew}>
            <Plus size={13} /> Nuevo Proyecto
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total proyectos', value: projects.length, color: 'text-slate-300' },
          { label: 'En progreso', value: activeCount, color: 'text-blue-400' },
          { label: 'En backlog', value: grouped.backlog?.length || 0, color: 'text-slate-400' },
          { label: 'Progreso promedio', value: `${totalProgress}%`, color: 'text-emerald-400' },
        ].map((s) => (
          <div key={s.label} className="card px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-slate-500">{s.label}</span>
            <span className={`font-bold text-lg ${s.color}`}>{s.value}</span>
          </div>
        ))}
      </div>

      {view === 'list' ? (
        <div className="space-y-3">
          {statusOrder.filter((s) => grouped[s]?.length > 0).map((status) => (
            <div key={status} className="card overflow-hidden">
              <div className="px-4 py-2.5 border-b border-dark-500 bg-dark-600 flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{statusLabels[status]}</span>
                <span className="text-xs text-slate-600">({grouped[status].length})</span>
              </div>
              <div className="divide-y divide-dark-600">
                {grouped[status].map((p) => (
                  <ProjectListRow key={p.id} project={p} selected={selected?.id === p.id} onClick={() => setSelected(p === selected ? null : p)}
                    onEdit={() => openEdit(p)} onDelete={() => deleteProject(p.id)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {statusOrder.filter((s) => s !== 'cancelled').map((status) => (
            <div key={status} className="card overflow-hidden">
              <div className="px-3 py-2 border-b border-dark-500 bg-dark-600 flex items-center gap-2">
                <Badge value={status} type="status" />
                <span className="text-xs text-slate-500">({grouped[status]?.length || 0})</span>
              </div>
              <div className="p-2 space-y-2">
                {(grouped[status] || []).map((p) => (
                  <div key={p.id} onClick={() => setSelected(p === selected ? null : p)} className="card-hover cursor-pointer p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-mono text-slate-500">{p.code}</span>
                      <Badge value={p.priority} type="priority" />
                    </div>
                    <div className="text-sm font-medium text-slate-200 leading-tight">{p.title}</div>
                    <div className="progress-bar mt-2">
                      <div className="progress-fill bg-brand-primary" style={{ width: `${p.progress_pct}%` }} />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{p.progress_pct}%</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <Modal title={`${selected.code} · ${selected.title}`} onClose={() => setSelected(null)} wide>
          <ProjectDetail project={selected} onEdit={() => { openEdit(selected); setSelected(null); }} />
        </Modal>
      )}

      {showForm && editing && (
        <Modal title={editing.id ? 'Editar Proyecto' : 'Nuevo Proyecto'} onClose={() => { setShowForm(false); setEditing(null); }} wide>
          <ProjectForm editing={editing} setEditing={setEditing} onSave={save} onCancel={() => { setShowForm(false); setEditing(null); }} saving={saving} />
        </Modal>
      )}
    </div>
  );
}

function ProjectForm({ editing, setEditing, onSave, onCancel, saving }: {
  editing: Partial<AutomationProject>;
  setEditing: (v: Partial<AutomationProject>) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
}) {
  const [tab, setTab] = useState<'general' | 'detail' | 'people' | 'files'>('general');

  const tabs = [
    { id: 'general' as const, label: 'General' },
    { id: 'detail' as const, label: 'Detalles' },
    { id: 'people' as const, label: 'Equipo & Stack' },
    { id: 'files' as const, label: 'Archivos & URLs' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-1 p-0.5 bg-dark-600 rounded-lg border border-dark-400">
        {tabs.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${tab === t.id ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label block mb-1">Código *</label>
              <input className="input w-full" value={editing.code || ''} onChange={(e) => setEditing({ ...editing, code: e.target.value })} placeholder="AUTO-001" />
            </div>
            <div>
              <label className="label block mb-1">Estado</label>
              <select className="select w-full" value={editing.status || 'backlog'} onChange={(e) => setEditing({ ...editing, status: e.target.value as AutomationProject['status'] })}>
                {STATUSES.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label block mb-1">Título *</label>
            <input className="input w-full" value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label block mb-1">Prioridad</label>
              <select className="select w-full" value={editing.priority || 'medium'} onChange={(e) => setEditing({ ...editing, priority: e.target.value as AutomationProject['priority'] })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label block mb-1">Fase</label>
              <select className="select w-full" value={editing.phase || 'discovery'} onChange={(e) => setEditing({ ...editing, phase: e.target.value })}>
                {PHASES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label block mb-1">Progreso %</label>
              <input type="number" min={0} max={100} className="input w-full" value={editing.progress_pct || 0} onChange={(e) => setEditing({ ...editing, progress_pct: parseInt(e.target.value) || 0 })} />
            </div>
          </div>
          <div>
            <label className="label block mb-1">Descripción</label>
            <textarea className="textarea w-full h-24" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
          </div>
          <div>
            <label className="label block mb-1">Tags</label>
            <TagsInput value={editing.tags || []} onChange={(v) => setEditing({ ...editing, tags: v })} placeholder="automatizacion, sap, python..." />
          </div>
        </div>
      )}

      {tab === 'detail' && (
        <div className="space-y-3">
          <div>
            <label className="label block mb-1">Valor de Negocio</label>
            <textarea className="textarea w-full h-20" value={editing.business_value || ''} onChange={(e) => setEditing({ ...editing, business_value: e.target.value })} placeholder="Describe el impacto esperado..." />
          </div>
          <div>
            <label className="label block mb-1">Alcance (Scope)</label>
            <textarea className="textarea w-full h-20" value={editing.scope || ''} onChange={(e) => setEditing({ ...editing, scope: e.target.value })} placeholder="Qué incluye y qué no incluye el proyecto..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label block mb-1">Fecha de Inicio</label>
              <input type="date" className="input w-full" value={editing.start_date || ''} onChange={(e) => setEditing({ ...editing, start_date: e.target.value || null })} />
            </div>
            <div>
              <label className="label block mb-1">Fecha Objetivo</label>
              <input type="date" className="input w-full" value={editing.target_date || ''} onChange={(e) => setEditing({ ...editing, target_date: e.target.value || null })} />
            </div>
          </div>
          <div>
            <label className="label block mb-1">Estimación de Esfuerzo</label>
            <input className="input w-full" value={editing.effort_estimate || ''} onChange={(e) => setEditing({ ...editing, effort_estimate: e.target.value })} placeholder="Ej: 2 meses, 3 sprints..." />
          </div>
          <div>
            <label className="label block mb-1">Blockers</label>
            <textarea className="textarea w-full h-16" value={editing.blockers || ''} onChange={(e) => setEditing({ ...editing, blockers: e.target.value })} placeholder="Dependencias o bloqueos actuales..." />
          </div>
          <div>
            <label className="label block mb-1">Notas</label>
            <textarea className="textarea w-full h-16" value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
          </div>
        </div>
      )}

      {tab === 'people' && (
        <div className="space-y-4">
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><Users size={12} className="text-blue-400" /> Stakeholders / Equipo</label>
            <StakeholdersEditor
              value={editing.stakeholders || []}
              onChange={(v) => setEditing({ ...editing, stakeholders: v })}
            />
          </div>
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><Code size={12} className="text-emerald-400" /> Tech Stack (separado por coma)</label>
            <TagsInput value={editing.tech_stack || []} onChange={(v) => setEditing({ ...editing, tech_stack: v })} placeholder="Python, SAP, Power BI, SQL..." />
          </div>
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><Database size={12} className="text-cyan-400" /> Fuentes de Datos usadas</label>
            <TagsInput value={editing.data_sources_used || []} onChange={(v) => setEditing({ ...editing, data_sources_used: v })} placeholder="SAP ECC, BW, Excel, SharePoint..." />
          </div>
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><Zap size={12} className="text-amber-400" /> Herramientas usadas</label>
            <TagsInput value={editing.tools_used || []} onChange={(v) => setEditing({ ...editing, tools_used: v })} placeholder="VS Code, Power Automate, Alteryx..." />
          </div>
        </div>
      )}

      {tab === 'files' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Link size={14} className="text-brand-light" />
            <span className="text-sm font-semibold text-slate-300">Archivos y URLs de Referencia</span>
          </div>
          <p className="text-xs text-slate-500">Adjunta links a documentos de diseño, PRDs, specs, demos, repositorios u otros recursos relacionados con el proyecto.</p>
          <FileUrlEditor
            value={editing.file_urls || []}
            onChange={(v) => setEditing({ ...editing, file_urls: v })}
          />
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t border-dark-500">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancelar</button>
        <button type="button" className="btn-primary" onClick={onSave} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
      </div>
    </div>
  );
}

function ProjectListRow({ project, selected, onClick, onEdit, onDelete }: { project: AutomationProject; selected: boolean; onClick: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className={`px-4 py-3 hover:bg-dark-600 transition-colors group cursor-pointer ${selected ? 'bg-dark-600' : ''}`} onClick={onClick}>
      <div className="flex items-center gap-4">
        <span className="text-xs font-mono text-slate-500 w-16 flex-shrink-0">{project.code}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-200 truncate">{project.title}</span>
            {project.blockers && <span className="text-xs text-red-400 flex-shrink-0">Bloqueado</span>}
            {project.file_urls?.length > 0 && <Link size={11} className="text-slate-500 flex-shrink-0" />}
          </div>
          <div className="text-xs text-slate-500 truncate mt-0.5">{project.description}</div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge value={project.priority} type="priority" />
          <Badge value={project.status} type="status" />
          <div className="w-20 flex items-center gap-1.5">
            <div className="flex-1 h-1 bg-dark-400 rounded-full overflow-hidden">
              <div className="h-full bg-brand-primary rounded-full" style={{ width: `${project.progress_pct}%` }} />
            </div>
            <span className="text-xs text-slate-500 w-7">{project.progress_pct}%</span>
          </div>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="btn-ghost p-1"><Edit2 size={12} /></button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="btn-ghost p-1 hover:text-red-400"><Trash2 size={12} /></button>
        </div>
      </div>
    </div>
  );
}

function ProjectDetail({ project, onEdit }: { project: AutomationProject; onEdit: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex flex-wrap gap-2">
          <Badge value={project.status} type="status" />
          <Badge value={project.priority} type="priority" />
          <span className="badge bg-dark-500 text-slate-400 border border-dark-300">{project.phase}</span>
        </div>
        <button className="btn-secondary text-xs" onClick={onEdit}><Edit2 size={12} /> Editar</button>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-slate-500">Progreso general</span>
          <span className="text-sm font-bold text-white">{project.progress_pct}%</span>
        </div>
        <div className="progress-bar h-2">
          <div className="progress-fill bg-gradient-to-r from-brand-dim to-brand-light" style={{ width: `${project.progress_pct}%` }} />
        </div>
      </div>

      {(project.start_date || project.target_date) && (
        <div className="flex gap-4">
          {project.start_date && (
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar size={11} className="text-slate-500" />
              <span className="text-slate-600">Inicio:</span> {project.start_date}
            </div>
          )}
          {project.target_date && (
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar size={11} className="text-amber-500" />
              <span className="text-slate-600">Objetivo:</span> {project.target_date}
            </div>
          )}
        </div>
      )}

      <p className="text-slate-300 text-sm leading-relaxed">{project.description}</p>

      {project.business_value && (
        <div className="card p-3 border-l-2 border-emerald-500">
          <div className="text-xs text-emerald-400 font-semibold mb-1 flex items-center gap-1"><Target size={11} /> VALOR DE NEGOCIO</div>
          <p className="text-slate-300 text-sm">{project.business_value}</p>
        </div>
      )}

      {project.scope && (
        <div className="card p-3 border-l-2 border-blue-500">
          <div className="text-xs text-blue-400 font-semibold mb-1 flex items-center gap-1"><FileText size={11} /> ALCANCE</div>
          <p className="text-slate-300 text-sm">{project.scope}</p>
        </div>
      )}

      {project.blockers && (
        <div className="card p-3 border-l-2 border-red-500">
          <div className="text-xs text-red-400 font-semibold mb-1">BLOCKERS</div>
          <p className="text-slate-300 text-sm">{project.blockers}</p>
        </div>
      )}

      {project.file_urls?.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Link size={14} className="text-brand-light" />
            <span className="text-sm font-semibold text-slate-300">Archivos y Referencias</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {project.file_urls.map((f, i) => (
              <a key={i} href={f.url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-primary/10 border border-brand-primary/20 rounded-lg text-xs text-brand-light hover:bg-brand-primary/20 transition-colors">
                <ExternalLink size={11} />
                {f.label}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {project.stakeholders?.length > 0 && (
          <div className="card p-3">
            <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-slate-400"><Users size={12} /> Equipo / Stakeholders</div>
            <div className="space-y-1.5">
              {project.stakeholders.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs text-slate-200 font-medium flex-1">{s.name}</span>
                  {s.role && <span className="text-xs text-slate-500">{s.role}</span>}
                </div>
              ))}
            </div>
          </div>
        )}
        {project.tech_stack?.length > 0 && (
          <div className="card p-3">
            <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-slate-400"><Code size={12} /> Tech Stack</div>
            <div className="flex flex-wrap gap-1">
              {project.tech_stack.map((t) => <span key={t} className="tag">{t}</span>)}
            </div>
          </div>
        )}
        {project.data_sources_used?.length > 0 && (
          <div className="card p-3">
            <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-slate-400"><Database size={12} /> Fuentes de Datos</div>
            <div className="flex flex-wrap gap-1">
              {project.data_sources_used.map((d) => <span key={d} className="tag">{d}</span>)}
            </div>
          </div>
        )}
        {project.tools_used?.length > 0 && (
          <div className="card p-3">
            <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-slate-400"><Zap size={12} /> Herramientas</div>
            <div className="flex flex-wrap gap-1">
              {project.tools_used.map((t) => <span key={t} className="tag">{t}</span>)}
            </div>
          </div>
        )}
      </div>

      {project.effort_estimate && (
        <div className="text-sm text-slate-400"><span className="text-slate-600">Esfuerzo estimado: </span>{project.effort_estimate}</div>
      )}
      {project.notes && (
        <div className="card p-3">
          <div className="text-xs text-slate-500 font-semibold mb-1">NOTAS</div>
          <p className="text-slate-400 text-sm">{project.notes}</p>
        </div>
      )}
      {project.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {project.tags.map((t) => <span key={t} className="tag">{t}</span>)}
        </div>
      )}
    </div>
  );
}
