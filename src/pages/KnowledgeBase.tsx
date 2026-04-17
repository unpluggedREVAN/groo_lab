import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { KnowledgeEntry } from '../lib/types';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Plus, Search, BookOpen, CreditCard as Edit2, Trash2 } from 'lucide-react';

const CATEGORIES = ['psm', 'automation', 'pg_structure', 'finance', 'supply_chain', 'tools', 'kpi', 'general'];
const IMPORTANCES = ['low', 'medium', 'high', 'critical'];

const catLabels: Record<string, string> = {
  psm: 'PSM', automation: 'Automation', pg_structure: 'P&G Estructura',
  finance: 'Finanzas', supply_chain: 'Supply Chain', tools: 'Herramientas', kpi: 'KPI', general: 'General',
};

export default function KnowledgeBase() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [filterImportance, setFilterImportance] = useState('all');
  const [selected, setSelected] = useState<KnowledgeEntry | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Partial<KnowledgeEntry> | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase.from('knowledge_base').select('*').order('importance', { ascending: false }).order('term');
    setEntries(data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const filtered = entries.filter((e) => {
    const matchSearch = e.term.toLowerCase().includes(search.toLowerCase()) ||
      (e.acronym || '').toLowerCase().includes(search.toLowerCase()) ||
      e.definition.toLowerCase().includes(search.toLowerCase()) ||
      e.context.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === 'all' || e.category === filterCat;
    const matchImp = filterImportance === 'all' || e.importance === filterImportance;
    return matchSearch && matchCat && matchImp;
  });

  const byCategory = CATEGORIES.reduce((acc, c) => {
    acc[c] = filtered.filter((e) => e.category === c);
    return acc;
  }, {} as Record<string, KnowledgeEntry[]>);

  async function save() {
    if (!editing?.term || !editing?.definition) return;
    setSaving(true);
    if (editing.id) {
      await supabase.from('knowledge_base').update({ ...editing, updated_at: new Date().toISOString() }).eq('id', editing.id);
    } else {
      await supabase.from('knowledge_base').insert([{ ...editing }]);
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    load();
  }

  async function deleteEntry(id: string) {
    await supabase.from('knowledge_base').delete().eq('id', id);
    if (selected?.id === id) setSelected(null);
    load();
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Cargando...</div>;

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input pl-8 w-64 text-xs" placeholder="Buscar concepto, acrónimo..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select w-36 text-xs" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
            <option value="all">Todas las categorías</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{catLabels[c]}</option>)}
          </select>
          <select className="select w-36 text-xs" value={filterImportance} onChange={(e) => setFilterImportance(e.target.value)}>
            <option value="all">Todas las importancias</option>
            {IMPORTANCES.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </div>
        <button className="btn-primary text-xs" onClick={() => {
          setEditing({ term: '', acronym: '', definition: '', context: '', category: 'general', importance: 'medium', related_terms: [], examples: '', tags: [] });
          setShowForm(true);
        }}>
          <Plus size={13} /> Nuevo Concepto
        </button>
      </div>

      <div className="text-xs text-slate-500">{filtered.length} conceptos encontrados</div>

      {filterCat !== 'all' ? (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((entry) => (
            <EntryCard key={entry.id} entry={entry} onClick={() => setSelected(entry)} onEdit={() => { setEditing(entry); setShowForm(true); }} onDelete={() => deleteEntry(entry.id)} />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {CATEGORIES.filter((c) => byCategory[c]?.length > 0).map((cat) => (
            <div key={cat}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`badge category-${cat}`}>{catLabels[cat]}</span>
                <span className="text-xs text-slate-600">({byCategory[cat].length})</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {byCategory[cat].map((entry) => (
                  <EntryCard key={entry.id} entry={entry} onClick={() => setSelected(entry)} onEdit={() => { setEditing(entry); setShowForm(true); }} onDelete={() => deleteEntry(entry.id)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <Modal title={selected.acronym ? `${selected.acronym} — ${selected.term}` : selected.term} onClose={() => setSelected(null)} wide>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className={`badge category-${selected.category}`}>{catLabels[selected.category]}</span>
              <span className={`badge importance-${selected.importance}`}>{selected.importance}</span>
            </div>
            <div className="card p-4">
              <div className="text-xs text-slate-500 mb-1">DEFINICIÓN</div>
              <p className="text-slate-200 text-sm leading-relaxed">{selected.definition}</p>
            </div>
            {selected.context && (
              <div className="card p-4">
                <div className="text-xs text-slate-500 mb-1">CONTEXTO EN TU ROL</div>
                <p className="text-slate-300 text-sm leading-relaxed">{selected.context}</p>
              </div>
            )}
            {selected.examples && (
              <div className="card p-4 border-l-2 border-brand-primary/50">
                <div className="text-xs text-brand-light mb-1">EJEMPLO</div>
                <p className="text-slate-400 text-sm italic">{selected.examples}</p>
              </div>
            )}
            {selected.related_terms?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 mb-2">TÉRMINOS RELACIONADOS</div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.related_terms.map((t) => (
                    <button key={t} onClick={() => {
                      const found = entries.find((e) => e.term === t || e.acronym === t);
                      if (found) setSelected(found);
                    }} className="tag hover:border-brand-primary/50 hover:text-brand-light cursor-pointer transition-colors">
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {selected.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {selected.tags.map((t) => <span key={t} className="tag">{t}</span>)}
              </div>
            )}
            <div className="flex justify-end">
              <button className="btn-secondary text-xs" onClick={() => { setEditing(selected); setShowForm(true); setSelected(null); }}><Edit2 size={12} /> Editar</button>
            </div>
          </div>
        </Modal>
      )}

      {showForm && editing && (
        <Modal title={editing.id ? 'Editar Concepto' : 'Nuevo Concepto'} onClose={() => { setShowForm(false); setEditing(null); }} wide>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label block mb-1">Término *</label>
                <input className="input w-full" value={editing.term || ''} onChange={(e) => setEditing({ ...editing, term: e.target.value })} />
              </div>
              <div>
                <label className="label block mb-1">Acrónimo</label>
                <input className="input w-full" value={editing.acronym || ''} onChange={(e) => setEditing({ ...editing, acronym: e.target.value })} placeholder="PUMA, MOS, BMOQ..." />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label block mb-1">Categoría</label>
                <select className="select w-full" value={editing.category || 'general'} onChange={(e) => setEditing({ ...editing, category: e.target.value as KnowledgeEntry['category'] })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{catLabels[c]}</option>)}
                </select>
              </div>
              <div>
                <label className="label block mb-1">Importancia</label>
                <select className="select w-full" value={editing.importance || 'medium'} onChange={(e) => setEditing({ ...editing, importance: e.target.value as KnowledgeEntry['importance'] })}>
                  {IMPORTANCES.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label block mb-1">Definición *</label>
              <textarea className="textarea w-full h-24" value={editing.definition || ''} onChange={(e) => setEditing({ ...editing, definition: e.target.value })} />
            </div>
            <div>
              <label className="label block mb-1">Contexto en tu rol</label>
              <textarea className="textarea w-full h-20" value={editing.context || ''} onChange={(e) => setEditing({ ...editing, context: e.target.value })} />
            </div>
            <div>
              <label className="label block mb-1">Ejemplo</label>
              <textarea className="textarea w-full h-16" value={editing.examples || ''} onChange={(e) => setEditing({ ...editing, examples: e.target.value })} />
            </div>
            <div>
              <label className="label block mb-1">Términos relacionados (coma)</label>
              <input className="input w-full" value={(editing.related_terms || []).join(', ')} onChange={(e) => setEditing({ ...editing, related_terms: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-secondary" onClick={() => { setShowForm(false); setEditing(null); }}>Cancelar</button>
              <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function EntryCard({ entry, onClick, onEdit, onDelete }: { entry: KnowledgeEntry; onClick: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card-hover p-4 cursor-pointer group" onClick={onClick}>
      <div className="flex items-start justify-between mb-2">
        <div>
          {entry.acronym && <span className="text-brand-light font-bold text-sm">{entry.acronym} </span>}
          <span className={`text-sm font-medium ${entry.acronym ? 'text-slate-400' : 'text-slate-200'}`}>
            {entry.acronym ? `— ${entry.term}` : entry.term}
          </span>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
          <button onClick={onEdit} className="btn-ghost p-1"><Edit2 size={11} /></button>
          <button onClick={onDelete} className="btn-ghost p-1 hover:text-red-400"><Trash2 size={11} /></button>
        </div>
      </div>
      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{entry.definition}</p>
      <div className="flex items-center gap-1.5 mt-2">
        <span className={`badge text-xs importance-${entry.importance}`}>{entry.importance}</span>
        {entry.related_terms?.slice(0, 2).map((t) => <span key={t} className="tag">{t}</span>)}
      </div>
    </div>
  );
}
