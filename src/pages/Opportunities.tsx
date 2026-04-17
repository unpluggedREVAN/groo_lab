import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { Opportunity, Vendor } from '../lib/types';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Plus, Search, TrendingUp, CreditCard as Edit2, Trash2, DollarSign, Calendar } from 'lucide-react';

const STATUSES: Opportunity['status'][] = ['identified', 'in_analysis', 'in_negotiation', 'approved', 'implemented', 'rejected'];
const CATEGORIES: Opportunity['category'][] = ['cost_savings', 'lead_time', 'moq_reduction', 'quality', 'resilience', 'process'];

const STATUS_ORDER: Record<Opportunity['status'], number> = {
  identified: 0, in_analysis: 1, in_negotiation: 2, approved: 3, implemented: 4, rejected: 5,
};

const catLabels: Record<string, string> = {
  cost_savings: 'Cost Savings', lead_time: 'Lead Time', moq_reduction: 'MOQ Reduction',
  quality: 'Calidad', resilience: 'Resiliencia', process: 'Proceso',
};

const statusLabels: Record<string, string> = {
  identified: 'Identificada', in_analysis: 'En Análisis', in_negotiation: 'En Negociación',
  approved: 'Aprobada', implemented: 'Implementada', rejected: 'Rechazada',
};

export default function Opportunities() {
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewMode, setViewMode] = useState<'pipeline' | 'list'>('pipeline');
  const [selected, setSelected] = useState<Opportunity | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Partial<Opportunity> | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [{ data: o }, { data: v }] = await Promise.all([
      supabase.from('opportunity_tracker').select('*').order('created_at', { ascending: false }),
      supabase.from('vendors').select('id, name'),
    ]);
    setOpps(o || []);
    setVendors(v || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const filtered = opps.filter((o) => {
    const matchSearch = o.title.toLowerCase().includes(search.toLowerCase()) || o.description.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === 'all' || o.category === filterCat;
    const matchStatus = filterStatus === 'all' || o.status === filterStatus;
    return matchSearch && matchCat && matchStatus;
  });

  const activeOpps = opps.filter((o) => !['implemented', 'rejected'].includes(o.status));
  const implementedValue = opps.filter((o) => o.status === 'implemented').length;

  async function save() {
    if (!editing?.title) return;
    setSaving(true);
    if (editing.id) {
      await supabase.from('opportunity_tracker').update({ ...editing, updated_at: new Date().toISOString() }).eq('id', editing.id);
    } else {
      await supabase.from('opportunity_tracker').insert([{ ...editing }]);
    }
    setSaving(false);
    setShowForm(false);
    setEditing(null);
    load();
  }

  async function deleteOpp(id: string) {
    await supabase.from('opportunity_tracker').delete().eq('id', id);
    if (selected?.id === id) setSelected(null);
    load();
  }

  function getVendorName(id: string | null) {
    if (!id) return null;
    return vendors.find((v) => v.id === id)?.name || null;
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Cargando...</div>;

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <div className="grid grid-cols-4 gap-3">
        <div className="card p-4">
          <div className="text-xs text-slate-500 mb-1">TOTAL</div>
          <div className="text-2xl font-bold text-white">{opps.length}</div>
          <div className="text-xs text-slate-500">oportunidades</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500 mb-1">ACTIVAS</div>
          <div className="text-2xl font-bold text-brand-light">{activeOpps.length}</div>
          <div className="text-xs text-slate-500">en curso</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500 mb-1">IMPLEMENTADAS</div>
          <div className="text-2xl font-bold text-emerald-400">{implementedValue}</div>
          <div className="text-xs text-slate-500">cerradas</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500 mb-1">EN NEGOCIACIÓN</div>
          <div className="text-2xl font-bold text-amber-400">{opps.filter((o) => o.status === 'in_negotiation').length}</div>
          <div className="text-xs text-slate-500">avanzando</div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex bg-dark-700 border border-dark-400 rounded-lg p-0.5">
            <button className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'pipeline' ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-slate-200'}`} onClick={() => setViewMode('pipeline')}>Pipeline</button>
            <button className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'list' ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-slate-200'}`} onClick={() => setViewMode('list')}>Lista</button>
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input pl-8 w-56 text-xs" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select w-36 text-xs" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
            <option value="all">Todas las categorías</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{catLabels[c]}</option>)}
          </select>
          <select className="select w-36 text-xs" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">Todos los estados</option>
            {STATUSES.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </select>
        </div>
        <button className="btn-primary text-xs" onClick={() => {
          setEditing({ title: '', category: 'cost_savings', description: '', estimated_value: '', status: 'identified', owner: 'Jose', vendor_id: null, target_date: null, tags: [], notes: '' });
          setShowForm(true);
        }}>
          <Plus size={13} /> Nueva Oportunidad
        </button>
      </div>

      {viewMode === 'pipeline' ? (
        <div className="grid grid-cols-4 gap-3">
          {(['identified', 'in_analysis', 'in_negotiation', 'approved'] as Opportunity['status'][]).map((status) => {
            const col = filtered.filter((o) => o.status === status);
            return (
              <div key={status} className="card p-3">
                <div className="flex items-center justify-between mb-3">
                  <Badge value={status} type="status" />
                  <span className="text-xs text-slate-600">{col.length}</span>
                </div>
                <div className="space-y-2">
                  {col.map((opp) => (
                    <OppCard key={opp.id} opp={opp} vendorName={getVendorName(opp.vendor_id)} onClick={() => setSelected(opp)} onEdit={() => { setEditing(opp); setShowForm(true); }} onDelete={() => deleteOpp(opp.id)} compact />
                  ))}
                  {col.length === 0 && <div className="text-center text-slate-600 text-xs py-4">Sin oportunidades</div>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {STATUSES.filter((s) => filtered.some((o) => o.status === s)).map((status) => (
            <div key={status}>
              <div className="flex items-center gap-2 mb-2">
                <Badge value={status} type="status" />
                <span className="text-xs text-slate-600">({filtered.filter((o) => o.status === status).length})</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {filtered.filter((o) => o.status === status).map((opp) => (
                  <OppCard key={opp.id} opp={opp} vendorName={getVendorName(opp.vendor_id)} onClick={() => setSelected(opp)} onEdit={() => { setEditing(opp); setShowForm(true); }} onDelete={() => deleteOpp(opp.id)} />
                ))}
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div className="text-center text-slate-500 text-sm py-12">Sin oportunidades</div>}
        </div>
      )}

      {selected && (
        <Modal title={selected.title} onClose={() => setSelected(null)} wide>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge value={selected.status} type="status" />
              <Badge value={selected.category} type="status" />
            </div>
            {selected.description && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">DESCRIPCIÓN</div><p className="text-sm text-slate-300">{selected.description}</p></div>}
            <div className="grid grid-cols-3 gap-3">
              {selected.estimated_value && (
                <div className="card p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-0.5"><DollarSign size={10} />VALOR EST.</div>
                  <div className="text-sm font-semibold text-emerald-400">{selected.estimated_value}</div>
                </div>
              )}
              <div className="card p-3">
                <div className="text-xs text-slate-500 mb-0.5">OWNER</div>
                <div className="text-sm text-slate-200">{selected.owner}</div>
              </div>
              {selected.target_date && (
                <div className="card p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-0.5"><Calendar size={10} />FECHA TARGET</div>
                  <div className="text-sm text-slate-200">{selected.target_date}</div>
                </div>
              )}
            </div>
            {getVendorName(selected.vendor_id) && <div className="card p-3"><div className="text-xs text-slate-500 mb-0.5">PROVEEDOR</div><div className="text-sm text-slate-200">{getVendorName(selected.vendor_id)}</div></div>}
            {selected.notes && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">NOTAS</div><p className="text-sm text-slate-300">{selected.notes}</p></div>}
            {selected.tags?.length > 0 && <div className="flex flex-wrap gap-1">{selected.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>}
            <div className="flex justify-end"><button className="btn-secondary text-xs" onClick={() => { setEditing(selected); setShowForm(true); setSelected(null); }}><Edit2 size={12} /> Editar</button></div>
          </div>
        </Modal>
      )}

      {showForm && editing && (
        <Modal title={editing.id ? 'Editar Oportunidad' : 'Nueva Oportunidad'} onClose={() => { setShowForm(false); setEditing(null); }} wide>
          <div className="space-y-3">
            <div><label className="label block mb-1">Título *</label><input className="input w-full" value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label block mb-1">Categoría</label>
                <select className="select w-full" value={editing.category || 'cost_savings'} onChange={(e) => setEditing({ ...editing, category: e.target.value as Opportunity['category'] })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{catLabels[c]}</option>)}
                </select>
              </div>
              <div>
                <label className="label block mb-1">Estado</label>
                <select className="select w-full" value={editing.status || 'identified'} onChange={(e) => setEditing({ ...editing, status: e.target.value as Opportunity['status'] })}>
                  {STATUSES.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Valor Estimado</label><input className="input w-full" placeholder="e.g. $50K USD" value={editing.estimated_value || ''} onChange={(e) => setEditing({ ...editing, estimated_value: e.target.value })} /></div>
              <div><label className="label block mb-1">Owner</label><input className="input w-full" value={editing.owner || ''} onChange={(e) => setEditing({ ...editing, owner: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label block mb-1">Proveedor</label>
                <select className="select w-full" value={editing.vendor_id || ''} onChange={(e) => setEditing({ ...editing, vendor_id: e.target.value || null })}>
                  <option value="">Sin proveedor</option>
                  {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </div>
              <div><label className="label block mb-1">Fecha Target</label><input type="date" className="input w-full" value={editing.target_date || ''} onChange={(e) => setEditing({ ...editing, target_date: e.target.value || null })} /></div>
            </div>
            <div><label className="label block mb-1">Descripción</label><textarea className="textarea w-full h-20" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
            <div><label className="label block mb-1">Notas</label><textarea className="textarea w-full h-16" value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></div>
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

function OppCard({ opp, vendorName, onClick, onEdit, onDelete, compact }: { opp: Opportunity; vendorName: string | null; onClick: () => void; onEdit: () => void; onDelete: () => void; compact?: boolean }) {
  return (
    <div className={`card-hover cursor-pointer group ${compact ? 'p-3' : 'p-4'}`} onClick={onClick}>
      <div className="flex items-start justify-between mb-1">
        <span className={`font-medium text-slate-200 ${compact ? 'text-xs' : 'text-sm'}`}>{opp.title}</span>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
          <button onClick={onEdit} className="btn-ghost p-0.5"><Edit2 size={11} /></button>
          <button onClick={onDelete} className="btn-ghost p-0.5 hover:text-red-400"><Trash2 size={11} /></button>
        </div>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <Badge value={opp.category} type="status" />
        {opp.estimated_value && (
          <span className="flex items-center gap-0.5 text-emerald-400 text-xs font-medium">
            <DollarSign size={10} />{opp.estimated_value}
          </span>
        )}
      </div>
      {!compact && opp.description && <p className="text-xs text-slate-400 mt-2 line-clamp-2">{opp.description}</p>}
      {vendorName && <p className="text-xs text-slate-500 mt-1">{vendorName}</p>}
    </div>
  );
}
