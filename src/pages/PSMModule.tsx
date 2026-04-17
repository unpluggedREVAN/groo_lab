import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { PsmProcess } from '../lib/types';
import Modal from '../components/ui/Modal';
import {
  Plus, Search, Database, FileText, BarChart2, CheckCircle, AlertCircle,
  List, CreditCard as Edit2, Trash2, Link, ExternalLink, X, GripVertical
} from 'lucide-react';

const CATEGORIES = ['reporting', 'planning', 'negotiation', 'execution', 'review', 'analysis', 'general'];

const catColors: Record<string, string> = {
  reporting: 'bg-blue-900/30 text-blue-300',
  planning: 'bg-cyan-900/30 text-cyan-300',
  negotiation: 'bg-emerald-900/30 text-emerald-300',
  execution: 'bg-amber-900/30 text-amber-300',
  review: 'bg-violet-900/30 text-violet-300',
  analysis: 'bg-rose-900/30 text-rose-300',
  general: 'bg-slate-700/50 text-slate-400',
};

type FileUrl = { label: string; url: string };
type Step = { step: number; action: string };

function FileUrlEditor({ value, onChange }: { value: FileUrl[]; onChange: (v: FileUrl[]) => void }) {
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');

  function add() {
    if (!url.trim()) return;
    onChange([...value, { label: label.trim() || url.trim(), url: url.trim() }]);
    setLabel('');
    setUrl('');
  }

  function remove(i: number) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          className="input flex-1 text-xs"
          placeholder="Etiqueta (ej: Template Mensual)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <input
          className="input flex-1 text-xs"
          placeholder="URL (https://...)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button type="button" className="btn-secondary text-xs px-3 flex-shrink-0" onClick={add}>
          <Plus size={12} />
        </button>
      </div>
      {value.length > 0 && (
        <div className="space-y-1">
          {value.map((f, i) => (
            <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 bg-dark-600 rounded-lg border border-dark-400">
              <Link size={11} className="text-brand-light flex-shrink-0" />
              <span className="text-xs text-slate-300 flex-1 truncate">{f.label}</span>
              <span className="text-xs text-slate-500 truncate max-w-[180px]">{f.url}</span>
              <button type="button" onClick={() => remove(i)} className="text-slate-600 hover:text-red-400 transition-colors flex-shrink-0">
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StepEditor({ value, onChange }: { value: Step[]; onChange: (v: Step[]) => void }) {
  const [action, setAction] = useState('');

  function addStep() {
    if (!action.trim()) return;
    const next = value.length > 0 ? Math.max(...value.map((s) => s.step)) + 1 : 1;
    onChange([...value, { step: next, action: action.trim() }]);
    setAction('');
  }

  function removeStep(i: number) {
    const updated = value.filter((_, idx) => idx !== i).map((s, idx) => ({ ...s, step: idx + 1 }));
    onChange(updated);
  }

  function updateAction(i: number, text: string) {
    const updated = value.map((s, idx) => idx === i ? { ...s, action: text } : s);
    onChange(updated);
  }

  function moveUp(i: number) {
    if (i === 0) return;
    const updated = [...value];
    [updated[i - 1], updated[i]] = [updated[i], updated[i - 1]];
    onChange(updated.map((s, idx) => ({ ...s, step: idx + 1 })));
  }

  function moveDown(i: number) {
    if (i === value.length - 1) return;
    const updated = [...value];
    [updated[i], updated[i + 1]] = [updated[i + 1], updated[i]];
    onChange(updated.map((s, idx) => ({ ...s, step: idx + 1 })));
  }

  return (
    <div className="space-y-2">
      <div className="space-y-1.5">
        {value.map((s, i) => (
          <div key={i} className="flex items-center gap-2 bg-dark-600 rounded-lg border border-dark-400 p-2">
            <span className="w-6 h-6 rounded-full bg-brand-primary/30 text-brand-light text-xs font-bold flex items-center justify-center flex-shrink-0">
              {s.step}
            </span>
            <input
              className="input flex-1 text-xs py-1 h-auto"
              value={s.action}
              onChange={(e) => updateAction(i, e.target.value)}
            />
            <div className="flex gap-0.5 flex-shrink-0">
              <button type="button" onClick={() => moveUp(i)} disabled={i === 0} className="btn-ghost p-1 text-slate-500 hover:text-slate-300 disabled:opacity-30" title="Subir">
                <GripVertical size={11} />
              </button>
              <button type="button" onClick={() => moveDown(i)} disabled={i === value.length - 1} className="btn-ghost p-1 text-slate-500 hover:text-slate-300 disabled:opacity-30" title="Bajar">
                <GripVertical size={11} className="rotate-180" />
              </button>
              <button type="button" onClick={() => removeStep(i)} className="btn-ghost p-1 hover:text-red-400">
                <X size={11} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          className="input flex-1 text-xs"
          placeholder="Descripción del paso..."
          value={action}
          onChange={(e) => setAction(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addStep()}
        />
        <button type="button" className="btn-secondary text-xs px-3 flex-shrink-0" onClick={addStep}>
          <Plus size={12} /> Agregar
        </button>
      </div>
    </div>
  );
}

function ArrayKeyValueEditor<T extends Record<string, string>>({
  value, onChange, fields, placeholders,
}: {
  value: T[];
  onChange: (v: T[]) => void;
  fields: (keyof T)[];
  placeholders: string[];
}) {
  const emptyRow = Object.fromEntries(fields.map((f) => [f as string, ''])) as Record<string, string>;
  const [row, setRow] = useState<Record<string, string>>(emptyRow);

  function add() {
    if (!row[fields[0] as string]) return;
    onChange([...value, row as T]);
    setRow({ ...emptyRow });
  }

  function remove(i: number) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {fields.map((f, fi) => (
          <input
            key={String(f)}
            className="input text-xs flex-1"
            placeholder={placeholders[fi]}
            value={row[String(f)]}
            onChange={(e) => setRow({ ...row, [String(f)]: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
        ))}
        <button type="button" className="btn-secondary text-xs px-3 flex-shrink-0" onClick={add}>
          <Plus size={12} />
        </button>
      </div>
      {value.length > 0 && (
        <div className="space-y-1 max-h-40 overflow-y-auto">
          {value.map((item, i) => (
            <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 bg-dark-600 rounded-lg border border-dark-400">
              {fields.map((f, fi) => (
                <span key={String(f)} className={`text-xs truncate ${fi === 0 ? 'text-slate-200 font-medium w-28 flex-shrink-0' : 'text-slate-500 flex-1'}`}>
                  {item[String(f)]}
                </span>
              ))}
              <button type="button" onClick={() => remove(i)} className="text-slate-600 hover:text-red-400 transition-colors flex-shrink-0">
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PSMModule() {
  const [processes, setProcesses] = useState<PsmProcess[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PsmProcess | null>(null);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Partial<PsmProcess> | null>(null);

  async function load() {
    const { data } = await supabase.from('psm_processes').select('*').order('code');
    setProcesses(data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const filtered = processes.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.code.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  function openNew() {
    setEditing({
      code: '', name: '', description: '', cadence: '', category: 'general',
      data_sources: [], sap_transactions: [], rpma_reports: [], key_metrics: [],
      rules: [], step_by_step: [], output: '', tags: [], notes: '', file_urls: [],
    });
    setShowForm(true);
  }

  function openEdit(p: PsmProcess) {
    setEditing({
      ...p,
      file_urls: p.file_urls || [],
      step_by_step: p.step_by_step || [],
    });
    setShowForm(true);
  }

  async function save() {
    if (!editing?.code || !editing?.name) return;
    if (editing.id) {
      await supabase.from('psm_processes').update({ ...editing, updated_at: new Date().toISOString() }).eq('id', editing.id);
    } else {
      await supabase.from('psm_processes').insert([{ ...editing }]);
    }
    setShowForm(false);
    setEditing(null);
    load();
  }

  async function deleteProcess(id: string) {
    await supabase.from('psm_processes').delete().eq('id', id);
    if (selected?.id === id) setSelected(null);
    load();
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Cargando...</div>;

  return (
    <div className="flex h-full animate-fade-in" style={{ height: 'calc(100vh - 73px)' }}>
      <div className="w-72 flex-shrink-0 border-r border-dark-500 overflow-y-auto">
        <div className="p-3 border-b border-dark-500 space-y-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input w-full pl-8 text-xs" placeholder="Buscar proceso..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className="btn-primary w-full justify-center text-xs" onClick={openNew}>
            <Plus size={13} /> Nuevo Proceso
          </button>
        </div>
        <div className="p-2 space-y-1">
          {filtered.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p)}
              className={`w-full text-left p-3 rounded-lg transition-colors group ${selected?.id === p.id ? 'bg-brand-primary/20 border border-brand-primary/30' : 'hover:bg-dark-600 border border-transparent'}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-500">{p.code}</span>
                <span className={`badge text-xs ${catColors[p.category] || ''}`}>{p.category}</span>
              </div>
              <div className="text-sm font-medium text-slate-200 mt-1">{p.name}</div>
              <div className="text-xs text-slate-500 mt-0.5 truncate">{p.cadence}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {selected ? (
          <ProcessDetail process={selected} onEdit={openEdit} onDelete={deleteProcess} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <FileText size={48} className="text-dark-300 mb-4" />
            <div className="text-slate-400 font-medium">Selecciona un proceso PSM</div>
            <div className="text-slate-600 text-sm mt-1">Ver reglas, fuentes de datos, transacciones SAP y paso a paso</div>
          </div>
        )}
      </div>

      {showForm && editing && (
        <Modal title={editing.id ? 'Editar Proceso PSM' : 'Nuevo Proceso PSM'} onClose={() => { setShowForm(false); setEditing(null); }} wide>
          <PSMForm editing={editing} setEditing={setEditing} onSave={save} onCancel={() => { setShowForm(false); setEditing(null); }} />
        </Modal>
      )}
    </div>
  );
}

function PSMForm({ editing, setEditing, onSave, onCancel }: {
  editing: Partial<PsmProcess>;
  setEditing: (v: Partial<PsmProcess>) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const [tab, setTab] = useState<'basic' | 'steps' | 'data' | 'files'>('basic');

  const tabs = [
    { id: 'basic' as const, label: 'General' },
    { id: 'steps' as const, label: 'Paso a Paso' },
    { id: 'data' as const, label: 'Datos & Reglas' },
    { id: 'files' as const, label: 'Archivos & URLs' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-1 p-0.5 bg-dark-600 rounded-lg border border-dark-400">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${tab === t.id ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-white'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'basic' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label block mb-1">Código *</label>
              <input className="input w-full" value={editing.code || ''} onChange={(e) => setEditing({ ...editing, code: e.target.value })} placeholder="PUMA-01" />
            </div>
            <div>
              <label className="label block mb-1">Categoría</label>
              <select className="select w-full" value={editing.category || 'general'} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label block mb-1">Nombre *</label>
            <input className="input w-full" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Nombre del proceso" />
          </div>
          <div>
            <label className="label block mb-1">Cadencia</label>
            <input className="input w-full" value={editing.cadence || ''} onChange={(e) => setEditing({ ...editing, cadence: e.target.value })} placeholder="Mensual, Semanal, Diario..." />
          </div>
          <div>
            <label className="label block mb-1">Descripción</label>
            <textarea className="textarea w-full h-24" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
          </div>
          <div>
            <label className="label block mb-1">Output / Entregable</label>
            <input className="input w-full" value={editing.output || ''} onChange={(e) => setEditing({ ...editing, output: e.target.value })} />
          </div>
          <div>
            <label className="label block mb-1">Notas</label>
            <textarea className="textarea w-full h-16" value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
          </div>
          <div>
            <label className="label block mb-1">Tags (separados por coma)</label>
            <input className="input w-full text-xs" value={(editing.tags || []).join(', ')} onChange={(e) => setEditing({ ...editing, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} placeholder="psm, mensual, reporte..." />
          </div>
        </div>
      )}

      {tab === 'steps' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <List size={14} className="text-brand-light" />
            <span className="text-sm font-semibold text-slate-300">Paso a Paso del Proceso</span>
          </div>
          <p className="text-xs text-slate-500">Define cada paso en orden. Puedes editar el texto de cada paso directamente y reordenarlos.</p>
          <StepEditor
            value={editing.step_by_step || []}
            onChange={(v) => setEditing({ ...editing, step_by_step: v })}
          />
        </div>
      )}

      {tab === 'data' && (
        <div className="space-y-4">
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><Database size={12} className="text-cyan-400" /> Fuentes de Datos</label>
            <ArrayKeyValueEditor
              value={editing.data_sources || []}
              onChange={(v) => setEditing({ ...editing, data_sources: v })}
              fields={['name', 'desc']}
              placeholders={['Nombre', 'Descripción']}
            />
          </div>
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><Database size={12} className="text-orange-400" /> Transacciones SAP</label>
            <ArrayKeyValueEditor
              value={editing.sap_transactions || []}
              onChange={(v) => setEditing({ ...editing, sap_transactions: v })}
              fields={['tx', 'desc']}
              placeholders={['Transacción (ej: ME23N)', 'Descripción']}
            />
          </div>
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><BarChart2 size={12} className="text-blue-400" /> Reportes RPMA</label>
            <ArrayKeyValueEditor
              value={editing.rpma_reports || []}
              onChange={(v) => setEditing({ ...editing, rpma_reports: v })}
              fields={['report', 'desc']}
              placeholders={['Nombre del reporte', 'Descripción']}
            />
          </div>
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><CheckCircle size={12} className="text-emerald-400" /> Métricas Clave</label>
            <ArrayKeyValueEditor
              value={editing.key_metrics || []}
              onChange={(v) => setEditing({ ...editing, key_metrics: v })}
              fields={['metric', 'target']}
              placeholders={['Métrica', 'Target / Objetivo']}
            />
          </div>
          <div>
            <label className="label block mb-1.5 flex items-center gap-1.5"><AlertCircle size={12} className="text-amber-400" /> Reglas de Negocio</label>
            <RulesEditor
              value={editing.rules || []}
              onChange={(v) => setEditing({ ...editing, rules: v })}
            />
          </div>
        </div>
      )}

      {tab === 'files' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Link size={14} className="text-brand-light" />
            <span className="text-sm font-semibold text-slate-300">Archivos y URLs de Referencia</span>
          </div>
          <p className="text-xs text-slate-500">Adjunta links a archivos en SharePoint, Google Drive, Teams u otras plataformas. Se mostrarán como accesos directos en el detalle del proceso.</p>
          <FileUrlEditor
            value={editing.file_urls || []}
            onChange={(v) => setEditing({ ...editing, file_urls: v })}
          />
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t border-dark-500">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancelar</button>
        <button type="button" className="btn-primary" onClick={onSave}>Guardar</button>
      </div>
    </div>
  );
}

function RulesEditor({ value, onChange }: { value: { rule: string }[]; onChange: (v: { rule: string }[]) => void }) {
  const [text, setText] = useState('');

  function add() {
    if (!text.trim()) return;
    onChange([...value, { rule: text.trim() }]);
    setText('');
  }

  return (
    <div className="space-y-2">
      {value.map((r, i) => (
        <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 bg-dark-600 rounded-lg border border-dark-400">
          <span className="text-amber-400 text-xs flex-shrink-0">!</span>
          <input
            className="input flex-1 text-xs py-1 h-auto"
            value={r.rule}
            onChange={(e) => onChange(value.map((v2, idx) => idx === i ? { rule: e.target.value } : v2))}
          />
          <button type="button" onClick={() => onChange(value.filter((_, idx) => idx !== i))} className="text-slate-600 hover:text-red-400">
            <X size={11} />
          </button>
        </div>
      ))}
      <div className="flex gap-2">
        <input
          className="input flex-1 text-xs"
          placeholder="Agregar regla de negocio..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button type="button" className="btn-secondary text-xs px-3 flex-shrink-0" onClick={add}>
          <Plus size={12} />
        </button>
      </div>
    </div>
  );
}

function ProcessDetail({ process, onEdit, onDelete }: { process: PsmProcess; onEdit: (p: PsmProcess) => void; onDelete: (id: string) => void }) {
  return (
    <div className="p-6 space-y-5 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-slate-500">{process.code}</span>
            <span className={`badge ${catColors[process.category] || ''}`}>{process.category}</span>
          </div>
          <h2 className="text-xl font-bold text-white">{process.name}</h2>
          <p className="text-slate-400 text-sm mt-1">{process.cadence}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary text-xs" onClick={() => onEdit(process)}><Edit2 size={12} /> Editar</button>
          <button className="btn-ghost text-xs hover:text-red-400" onClick={() => onDelete(process.id)}><Trash2 size={12} /></button>
        </div>
      </div>

      <div className="card p-4">
        <p className="text-slate-300 text-sm leading-relaxed">{process.description}</p>
      </div>

      {process.file_urls?.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Link size={14} className="text-brand-light" />
            <span className="text-sm font-semibold text-slate-300">Archivos y Referencias</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {process.file_urls.map((f, i) => (
              <a
                key={i}
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-primary/10 border border-brand-primary/20 rounded-lg text-xs text-brand-light hover:bg-brand-primary/20 transition-colors"
              >
                <ExternalLink size={11} />
                {f.label}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {process.step_by_step?.length > 0 && (
          <Section title="Paso a Paso" icon={<List size={14} className="text-brand-light" />} className="col-span-2">
            <div className="space-y-2">
              {process.step_by_step.map((s) => (
                <div key={s.step} className="flex items-start gap-3 p-2.5 bg-dark-600 rounded-lg">
                  <span className="w-6 h-6 rounded-full bg-brand-primary/30 text-brand-light text-xs font-bold flex items-center justify-center flex-shrink-0">{s.step}</span>
                  <span className="text-slate-300 text-xs">{s.action}</span>
                </div>
              ))}
            </div>
          </Section>
        )}

        {process.sap_transactions?.length > 0 && (
          <Section title="Transacciones SAP" icon={<Database size={14} className="text-orange-400" />}>
            <div className="space-y-1.5">
              {process.sap_transactions.map((tx) => (
                <div key={tx.tx} className="flex items-start gap-2 p-2 bg-dark-600 rounded-lg">
                  <span className="text-orange-300 text-xs font-mono font-bold w-14 flex-shrink-0">{tx.tx}</span>
                  <span className="text-slate-400 text-xs">{tx.desc}</span>
                </div>
              ))}
            </div>
          </Section>
        )}

        {process.rpma_reports?.length > 0 && (
          <Section title="Reportes RPMA" icon={<BarChart2 size={14} className="text-blue-400" />}>
            <div className="space-y-1.5">
              {process.rpma_reports.map((r) => (
                <div key={r.report} className="p-2 bg-dark-600 rounded-lg">
                  <div className="text-blue-300 text-xs font-medium">{r.report}</div>
                  <div className="text-slate-500 text-xs mt-0.5">{r.desc}</div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {process.data_sources?.length > 0 && (
          <Section title="Fuentes de Datos" icon={<Database size={14} className="text-cyan-400" />}>
            <div className="space-y-1.5">
              {process.data_sources.map((ds) => (
                <div key={ds.name} className="p-2 bg-dark-600 rounded-lg">
                  <div className="text-cyan-300 text-xs font-medium">{ds.name}</div>
                  <div className="text-slate-500 text-xs mt-0.5">{ds.desc}</div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {process.key_metrics?.length > 0 && (
          <Section title="Métricas Clave" icon={<CheckCircle size={14} className="text-emerald-400" />}>
            <div className="space-y-1.5">
              {process.key_metrics.map((m) => (
                <div key={m.metric} className="flex items-start justify-between p-2 bg-dark-600 rounded-lg gap-3">
                  <span className="text-slate-300 text-xs">{m.metric}</span>
                  <span className="text-emerald-400 text-xs font-medium text-right flex-shrink-0">{m.target}</span>
                </div>
              ))}
            </div>
          </Section>
        )}

        {process.rules?.length > 0 && (
          <Section title="Reglas de Negocio" icon={<AlertCircle size={14} className="text-amber-400" />}>
            <div className="space-y-1.5">
              {process.rules.map((r, i) => (
                <div key={i} className="flex items-start gap-2 p-2 bg-dark-600 rounded-lg">
                  <span className="text-amber-400 text-xs mt-0.5">!</span>
                  <span className="text-slate-400 text-xs">{r.rule}</span>
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>

      {process.output && (
        <div className="card p-3 border-l-2 border-emerald-500">
          <div className="text-xs text-emerald-400 font-semibold mb-1">OUTPUT / ENTREGABLE</div>
          <div className="text-slate-300 text-sm">{process.output}</div>
        </div>
      )}

      {process.notes && (
        <div className="card p-3">
          <div className="text-xs text-slate-500 font-semibold mb-1">NOTAS</div>
          <p className="text-slate-400 text-sm">{process.notes}</p>
        </div>
      )}

      {process.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {process.tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}
        </div>
      )}
    </div>
  );
}

function Section({ title, icon, children, className = '' }: { title: string; icon: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`card p-4 ${className}`}>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <span className="text-sm font-semibold text-slate-300">{title}</span>
      </div>
      {children}
    </div>
  );
}
