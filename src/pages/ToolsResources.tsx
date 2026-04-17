import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { ToolResource, DataSource } from '../lib/types';
import Modal from '../components/ui/Modal';
import { Plus, Search, Star, ExternalLink, CreditCard as Edit2, Trash2, Database, Copy } from 'lucide-react';

type Tab = 'tools' | 'sources';

const TOOL_TYPES: ToolResource['type'][] = ['sap_tx', 'rpma_report', 'tool', 'database', 'sharepoint', 'link', 'file', 'local_path', 'contact'];
const TYPE_ICONS: Record<string, string> = {
  sap_tx: 'SAP', rpma_report: 'PBI', tool: 'Tool', database: 'DB',
  sharepoint: 'SP', link: 'URL', file: 'File', local_path: 'Path', contact: 'Contact',
};

const CATEGORIES = ['SAP', 'RPMA', 'Analytics', 'Procurement', 'Planning', 'Finance', 'Communication', 'Other'];

export default function ToolsResources() {
  const [tab, setTab] = useState<Tab>('tools');
  const [tools, setTools] = useState<ToolResource[]>([]);
  const [sources, setSources] = useState<DataSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [selected, setSelected] = useState<ToolResource | null>(null);
  const [selectedSource, setSelectedSource] = useState<DataSource | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingTool, setEditingTool] = useState<Partial<ToolResource> | null>(null);
  const [editingSource, setEditingSource] = useState<Partial<DataSource> | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function load() {
    const [{ data: t }, { data: s }] = await Promise.all([
      supabase.from('tools_resources').select('*').order('is_favorite', { ascending: false }).order('name'),
      supabase.from('data_sources').select('*').order('name'),
    ]);
    setTools(t || []);
    setSources(s || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const filteredTools = tools.filter((t) => {
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || t.type === filterType;
    return matchSearch && matchType;
  });

  const filteredSources = sources.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.tool.toLowerCase().includes(search.toLowerCase()) ||
    s.use_case.toLowerCase().includes(search.toLowerCase())
  );

  async function saveTool() {
    if (!editingTool?.name) return;
    setSaving(true);
    if (editingTool.id) {
      await supabase.from('tools_resources').update({ ...editingTool, updated_at: new Date().toISOString() }).eq('id', editingTool.id);
    } else {
      await supabase.from('tools_resources').insert([{ ...editingTool }]);
    }
    setSaving(false);
    setShowForm(false);
    setEditingTool(null);
    load();
  }

  async function saveSource() {
    if (!editingSource?.name) return;
    setSaving(true);
    if (editingSource.id) {
      await supabase.from('data_sources').update({ ...editingSource, updated_at: new Date().toISOString() }).eq('id', editingSource.id);
    } else {
      await supabase.from('data_sources').insert([{ ...editingSource }]);
    }
    setSaving(false);
    setShowForm(false);
    setEditingSource(null);
    load();
  }

  async function deleteTool(id: string) {
    await supabase.from('tools_resources').delete().eq('id', id);
    if (selected?.id === id) setSelected(null);
    load();
  }

  async function deleteSource(id: string) {
    await supabase.from('data_sources').delete().eq('id', id);
    if (selectedSource?.id === id) setSelectedSource(null);
    load();
  }

  async function toggleFav(tool: ToolResource) {
    await supabase.from('tools_resources').update({ is_favorite: !tool.is_favorite }).eq('id', tool.id);
    load();
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  const groupedByType = TOOL_TYPES.reduce((acc, t) => {
    acc[t] = filteredTools.filter((x) => x.type === t);
    return acc;
  }, {} as Record<string, ToolResource[]>);

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Cargando...</div>;

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex bg-dark-700 border border-dark-400 rounded-lg p-0.5">
            <button className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${tab === 'tools' ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-slate-200'}`} onClick={() => setTab('tools')}>
              Herramientas ({tools.length})
            </button>
            <button className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${tab === 'sources' ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-slate-200'}`} onClick={() => setTab('sources')}>
              <Database size={12} className="inline mr-1.5" />Fuentes ({sources.length})
            </button>
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input pl-8 w-56 text-xs" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {tab === 'tools' && (
            <select className="select w-36 text-xs" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="all">Todos los tipos</option>
              {TOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          )}
        </div>
        <button className="btn-primary text-xs" onClick={() => {
          if (tab === 'tools') {
            setEditingTool({ name: '', type: 'tool', description: '', url_or_path: '', access_method: '', login_required: false, category: 'Other', tags: [], notes: '', is_favorite: false });
          } else {
            setEditingSource({ name: '', tool: '', location_detail: '', fields_available: [], filters: '', use_case: '', how_to_access: '', tags: [], notes: '' });
          }
          setShowForm(true);
        }}>
          <Plus size={13} />{tab === 'tools' ? 'Nueva Herramienta' : 'Nueva Fuente'}
        </button>
      </div>

      {tab === 'tools' && filterType === 'all' ? (
        <div className="space-y-4">
          {TOOL_TYPES.filter((t) => groupedByType[t]?.length > 0).map((type) => (
            <div key={type}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`badge type-${type}`}>{type}</span>
                <span className="text-xs text-slate-600">({groupedByType[type].length})</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {groupedByType[type].map((tool) => (
                  <ToolCard key={tool.id} tool={tool} onFav={() => toggleFav(tool)} onClick={() => setSelected(tool)} onEdit={() => { setEditingTool(tool); setShowForm(true); }} onDelete={() => deleteTool(tool.id)} onCopy={(txt) => copyToClipboard(txt, tool.id)} copied={copied === tool.id} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'tools' ? (
        <div className="grid grid-cols-2 gap-3">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onFav={() => toggleFav(tool)} onClick={() => setSelected(tool)} onEdit={() => { setEditingTool(tool); setShowForm(true); }} onDelete={() => deleteTool(tool.id)} onCopy={(txt) => copyToClipboard(txt, tool.id)} copied={copied === tool.id} />
          ))}
          {filteredTools.length === 0 && <div className="col-span-2 text-center text-slate-500 text-sm py-12">Sin resultados</div>}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredSources.map((src) => (
            <SourceCard key={src.id} source={src} onClick={() => setSelectedSource(src)} onEdit={() => { setEditingSource(src); setShowForm(true); }} onDelete={() => deleteSource(src.id)} />
          ))}
          {filteredSources.length === 0 && <div className="col-span-2 text-center text-slate-500 text-sm py-12">Sin resultados</div>}
        </div>
      )}

      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)} wide>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className={`badge type-${selected.type}`}>{selected.type}</span>
              {selected.login_required && <span className="badge bg-amber-900/30 text-amber-400">Login requerido</span>}
              {selected.is_favorite && <Star size={14} className="text-amber-400 fill-amber-400" />}
            </div>
            {selected.description && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">DESCRIPCIÓN</div><p className="text-sm text-slate-300">{selected.description}</p></div>}
            {selected.url_or_path && (
              <div className="card p-4">
                <div className="text-xs text-slate-500 mb-1">URL / PATH</div>
                <div className="flex items-center gap-2">
                  <code className="text-xs text-brand-light font-mono flex-1 break-all">{selected.url_or_path}</code>
                  <button onClick={() => copyToClipboard(selected.url_or_path, selected.id)} className="btn-ghost p-1 flex-shrink-0"><Copy size={12} /></button>
                  {selected.url_or_path.startsWith('http') && <a href={selected.url_or_path} target="_blank" rel="noreferrer" className="btn-ghost p-1"><ExternalLink size={12} /></a>}
                </div>
              </div>
            )}
            {selected.access_method && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">CÓMO ACCEDER</div><p className="text-sm text-slate-300">{selected.access_method}</p></div>}
            {selected.notes && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">NOTAS</div><p className="text-sm text-slate-300">{selected.notes}</p></div>}
            {selected.tags?.length > 0 && <div className="flex flex-wrap gap-1">{selected.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>}
            <div className="flex justify-end"><button className="btn-secondary text-xs" onClick={() => { setEditingTool(selected); setShowForm(true); setSelected(null); }}><Edit2 size={12} /> Editar</button></div>
          </div>
        </Modal>
      )}

      {selectedSource && (
        <Modal title={selectedSource.name} onClose={() => setSelectedSource(null)} wide>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="badge bg-cyan-900/30 text-cyan-300">{selectedSource.tool}</span>
            </div>
            {selectedSource.use_case && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">CASO DE USO</div><p className="text-sm text-slate-300">{selectedSource.use_case}</p></div>}
            {selectedSource.location_detail && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">UBICACIÓN</div><p className="text-sm text-brand-light font-mono text-xs">{selectedSource.location_detail}</p></div>}
            {selectedSource.how_to_access && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">CÓMO ACCEDER</div><p className="text-sm text-slate-300">{selectedSource.how_to_access}</p></div>}
            {selectedSource.fields_available?.length > 0 && (
              <div>
                <div className="text-xs text-slate-500 mb-2">CAMPOS DISPONIBLES</div>
                <div className="flex flex-wrap gap-1">{selectedSource.fields_available.map((f) => <span key={f} className="tag font-mono">{f}</span>)}</div>
              </div>
            )}
            {selectedSource.filters && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">FILTROS</div><p className="text-sm text-slate-300">{selectedSource.filters}</p></div>}
            {selectedSource.notes && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">NOTAS</div><p className="text-sm text-slate-300">{selectedSource.notes}</p></div>}
            <div className="flex justify-end"><button className="btn-secondary text-xs" onClick={() => { setEditingSource(selectedSource); setShowForm(true); setSelectedSource(null); }}><Edit2 size={12} /> Editar</button></div>
          </div>
        </Modal>
      )}

      {showForm && tab === 'tools' && editingTool && (
        <Modal title={editingTool.id ? 'Editar Herramienta' : 'Nueva Herramienta'} onClose={() => { setShowForm(false); setEditingTool(null); }} wide>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Nombre *</label><input className="input w-full" value={editingTool.name || ''} onChange={(e) => setEditingTool({ ...editingTool, name: e.target.value })} /></div>
              <div>
                <label className="label block mb-1">Tipo</label>
                <select className="select w-full" value={editingTool.type || 'tool'} onChange={(e) => setEditingTool({ ...editingTool, type: e.target.value as ToolResource['type'] })}>
                  {TOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div><label className="label block mb-1">URL / Path</label><input className="input w-full font-mono text-xs" value={editingTool.url_or_path || ''} onChange={(e) => setEditingTool({ ...editingTool, url_or_path: e.target.value })} /></div>
            <div><label className="label block mb-1">Descripción</label><textarea className="textarea w-full h-20" value={editingTool.description || ''} onChange={(e) => setEditingTool({ ...editingTool, description: e.target.value })} /></div>
            <div><label className="label block mb-1">Cómo acceder</label><textarea className="textarea w-full h-16" value={editingTool.access_method || ''} onChange={(e) => setEditingTool({ ...editingTool, access_method: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label block mb-1">Categoría</label>
                <select className="select w-full" value={editingTool.category || 'Other'} onChange={(e) => setEditingTool({ ...editingTool, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-3 pt-5">
                <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                  <input type="checkbox" checked={editingTool.login_required || false} onChange={(e) => setEditingTool({ ...editingTool, login_required: e.target.checked })} />
                  Login requerido
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                  <input type="checkbox" checked={editingTool.is_favorite || false} onChange={(e) => setEditingTool({ ...editingTool, is_favorite: e.target.checked })} />
                  Favorito
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingTool(null); }}>Cancelar</button>
              <button className="btn-primary" onClick={saveTool} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}

      {showForm && tab === 'sources' && editingSource && (
        <Modal title={editingSource.id ? 'Editar Fuente' : 'Nueva Fuente de Datos'} onClose={() => { setShowForm(false); setEditingSource(null); }} wide>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Nombre *</label><input className="input w-full" value={editingSource.name || ''} onChange={(e) => setEditingSource({ ...editingSource, name: e.target.value })} /></div>
              <div><label className="label block mb-1">Herramienta</label><input className="input w-full" value={editingSource.tool || ''} onChange={(e) => setEditingSource({ ...editingSource, tool: e.target.value })} /></div>
            </div>
            <div><label className="label block mb-1">Ubicación/Path</label><input className="input w-full font-mono text-xs" value={editingSource.location_detail || ''} onChange={(e) => setEditingSource({ ...editingSource, location_detail: e.target.value })} /></div>
            <div><label className="label block mb-1">Caso de uso</label><textarea className="textarea w-full h-20" value={editingSource.use_case || ''} onChange={(e) => setEditingSource({ ...editingSource, use_case: e.target.value })} /></div>
            <div><label className="label block mb-1">Cómo acceder</label><textarea className="textarea w-full h-16" value={editingSource.how_to_access || ''} onChange={(e) => setEditingSource({ ...editingSource, how_to_access: e.target.value })} /></div>
            <div><label className="label block mb-1">Campos disponibles (coma)</label><input className="input w-full font-mono text-xs" value={(editingSource.fields_available || []).join(', ')} onChange={(e) => setEditingSource({ ...editingSource, fields_available: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></div>
            <div><label className="label block mb-1">Filtros</label><input className="input w-full" value={editingSource.filters || ''} onChange={(e) => setEditingSource({ ...editingSource, filters: e.target.value })} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingSource(null); }}>Cancelar</button>
              <button className="btn-primary" onClick={saveSource} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ToolCard({ tool, onFav, onClick, onEdit, onDelete, onCopy, copied }: { tool: ToolResource; onFav: () => void; onClick: () => void; onEdit: () => void; onDelete: () => void; onCopy: (txt: string) => void; copied: boolean }) {
  return (
    <div className="card-hover p-4 cursor-pointer group" onClick={onClick}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`badge type-${tool.type} text-xs`}>{TYPE_ICONS[tool.type] || tool.type}</span>
          <span className="text-sm font-medium text-slate-200">{tool.name}</span>
        </div>
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button onClick={onFav} className={`btn-ghost p-1 ${tool.is_favorite ? 'text-amber-400' : 'opacity-0 group-hover:opacity-100'}`}>
            <Star size={11} className={tool.is_favorite ? 'fill-amber-400' : ''} />
          </button>
          <button onClick={onEdit} className="btn-ghost p-1 opacity-0 group-hover:opacity-100"><Edit2 size={11} /></button>
          <button onClick={onDelete} className="btn-ghost p-1 hover:text-red-400 opacity-0 group-hover:opacity-100"><Trash2 size={11} /></button>
        </div>
      </div>
      <p className="text-xs text-slate-400 line-clamp-2">{tool.description}</p>
      {tool.url_or_path && (
        <div className="flex items-center gap-2 mt-2" onClick={(e) => e.stopPropagation()}>
          <code className="text-xs text-slate-500 font-mono truncate flex-1">{tool.url_or_path}</code>
          <button onClick={() => onCopy(tool.url_or_path)} className="btn-ghost p-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100">
            {copied ? <span className="text-emerald-400 text-xs">✓</span> : <Copy size={10} />}
          </button>
        </div>
      )}
    </div>
  );
}

function SourceCard({ source, onClick, onEdit, onDelete }: { source: DataSource; onClick: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card-hover p-4 cursor-pointer group" onClick={onClick}>
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="badge bg-cyan-900/30 text-cyan-300 text-xs">{source.tool}</span>
            <span className="text-sm font-medium text-slate-200">{source.name}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
          <button onClick={onEdit} className="btn-ghost p-1"><Edit2 size={11} /></button>
          <button onClick={onDelete} className="btn-ghost p-1 hover:text-red-400"><Trash2 size={11} /></button>
        </div>
      </div>
      <p className="text-xs text-slate-400 line-clamp-2">{source.use_case}</p>
      {source.fields_available?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {source.fields_available.slice(0, 4).map((f) => <span key={f} className="tag font-mono text-[10px]">{f}</span>)}
          {source.fields_available.length > 4 && <span className="tag text-[10px]">+{source.fields_available.length - 4}</span>}
        </div>
      )}
    </div>
  );
}
