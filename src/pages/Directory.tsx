import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { Person, Vendor } from '../lib/types';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Plus, Search, Users, Building2, CreditCard as Edit2, Trash2, Mail, Star, MapPin } from 'lucide-react';

type Tab = 'people' | 'vendors';

const PERF_TIERS: Vendor['performance_tier'][] = ['strategic', 'preferred', 'standard', 'at_risk'];

export default function Directory() {
  const [tab, setTab] = useState<Tab>('people');
  const [people, setPeople] = useState<Person[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Person | Vendor | null>(null);
  const [selectedType, setSelectedType] = useState<Tab>('people');
  const [showForm, setShowForm] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Partial<Person> | null>(null);
  const [editingVendor, setEditingVendor] = useState<Partial<Vendor> | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [{ data: p }, { data: v }] = await Promise.all([
      supabase.from('people').select('*').order('is_manager', { ascending: false }).order('name'),
      supabase.from('vendors').select('*').order('performance_tier').order('name'),
    ]);
    setPeople(p || []);
    setVendors(v || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const filteredPeople = people.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.role.toLowerCase().includes(search.toLowerCase()) ||
    p.area.toLowerCase().includes(search.toLowerCase())
  );

  const filteredVendors = vendors.filter((v) =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.category.toLowerCase().includes(search.toLowerCase()) ||
    v.country.toLowerCase().includes(search.toLowerCase())
  );

  async function savePerson() {
    if (!editingPerson?.name || !editingPerson?.role) return;
    setSaving(true);
    if (editingPerson.id) {
      await supabase.from('people').update({ ...editingPerson, updated_at: new Date().toISOString() }).eq('id', editingPerson.id);
    } else {
      await supabase.from('people').insert([{ ...editingPerson }]);
    }
    setSaving(false);
    setShowForm(false);
    setEditingPerson(null);
    load();
  }

  async function saveVendor() {
    if (!editingVendor?.name) return;
    setSaving(true);
    if (editingVendor.id) {
      await supabase.from('vendors').update({ ...editingVendor, updated_at: new Date().toISOString() }).eq('id', editingVendor.id);
    } else {
      await supabase.from('vendors').insert([{ ...editingVendor }]);
    }
    setSaving(false);
    setShowForm(false);
    setEditingVendor(null);
    load();
  }

  async function deletePerson(id: string) {
    await supabase.from('people').delete().eq('id', id);
    if ((selected as Person)?.id === id) setSelected(null);
    load();
  }

  async function deleteVendor(id: string) {
    await supabase.from('vendors').delete().eq('id', id);
    if ((selected as Vendor)?.id === id) setSelected(null);
    load();
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Cargando...</div>;

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex bg-dark-700 border border-dark-400 rounded-lg p-0.5">
            <button className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${tab === 'people' ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-slate-200'}`} onClick={() => setTab('people')}>
              <Users size={12} className="inline mr-1.5" />Personas ({people.length})
            </button>
            <button className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${tab === 'vendors' ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-slate-200'}`} onClick={() => setTab('vendors')}>
              <Building2 size={12} className="inline mr-1.5" />Proveedores ({vendors.length})
            </button>
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input pl-8 w-56 text-xs" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <button className="btn-primary text-xs" onClick={() => {
          if (tab === 'people') {
            setEditingPerson({ name: '', role: '', area: '', bu: 'Grooming', region: 'LA', email: '', teams_alias: '', is_manager: false, tags: [], notes: '' });
          } else {
            setEditingVendor({ name: '', category: '', country: '', region: 'LA', contact_name: '', contact_email: '', spend_category: '', materials: [], sap_vendor_code: '', performance_tier: 'standard', otif_target: 95, lead_time_weeks: 4, moq_units: 0, currency: 'USD', tags: [], notes: '' });
          }
          setShowForm(true);
        }}>
          <Plus size={13} />{tab === 'people' ? 'Nueva Persona' : 'Nuevo Proveedor'}
        </button>
      </div>

      {tab === 'people' && (
        <div className="grid grid-cols-3 gap-3">
          {filteredPeople.map((person) => (
            <PersonCard key={person.id} person={person} onClick={() => { setSelected(person); setSelectedType('people'); }} onEdit={() => { setEditingPerson(person); setShowForm(true); }} onDelete={() => deletePerson(person.id)} />
          ))}
          {filteredPeople.length === 0 && <div className="col-span-3 text-center text-slate-500 text-sm py-12">No se encontraron personas</div>}
        </div>
      )}

      {tab === 'vendors' && (
        <div className="space-y-4">
          {PERF_TIERS.filter((t) => filteredVendors.some((v) => v.performance_tier === t)).map((tier) => (
            <div key={tier}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`badge tier-${tier}`}>{tier}</span>
                <span className="text-xs text-slate-600">({filteredVendors.filter((v) => v.performance_tier === tier).length})</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {filteredVendors.filter((v) => v.performance_tier === tier).map((vendor) => (
                  <VendorCard key={vendor.id} vendor={vendor} onClick={() => { setSelected(vendor); setSelectedType('vendors'); }} onEdit={() => { setEditingVendor(vendor); setShowForm(true); }} onDelete={() => deleteVendor(vendor.id)} />
                ))}
              </div>
            </div>
          ))}
          {filteredVendors.length === 0 && <div className="text-center text-slate-500 text-sm py-12">No se encontraron proveedores</div>}
        </div>
      )}

      {selected && selectedType === 'people' && (
        <Modal title={(selected as Person).name} onClose={() => setSelected(null)} wide>
          <PersonDetail person={selected as Person} onEdit={() => { setEditingPerson(selected as Person); setShowForm(true); setSelected(null); }} />
        </Modal>
      )}

      {selected && selectedType === 'vendors' && (
        <Modal title={(selected as Vendor).name} onClose={() => setSelected(null)} wide>
          <VendorDetail vendor={selected as Vendor} onEdit={() => { setEditingVendor(selected as Vendor); setShowForm(true); setSelected(null); }} />
        </Modal>
      )}

      {showForm && tab === 'people' && editingPerson && (
        <Modal title={editingPerson.id ? 'Editar Persona' : 'Nueva Persona'} onClose={() => { setShowForm(false); setEditingPerson(null); }} wide>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Nombre *</label><input className="input w-full" value={editingPerson.name || ''} onChange={(e) => setEditingPerson({ ...editingPerson, name: e.target.value })} /></div>
              <div><label className="label block mb-1">Rol *</label><input className="input w-full" value={editingPerson.role || ''} onChange={(e) => setEditingPerson({ ...editingPerson, role: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Área</label><input className="input w-full" value={editingPerson.area || ''} onChange={(e) => setEditingPerson({ ...editingPerson, area: e.target.value })} /></div>
              <div><label className="label block mb-1">BU</label><input className="input w-full" value={editingPerson.bu || ''} onChange={(e) => setEditingPerson({ ...editingPerson, bu: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Email</label><input className="input w-full" value={editingPerson.email || ''} onChange={(e) => setEditingPerson({ ...editingPerson, email: e.target.value })} /></div>
              <div><label className="label block mb-1">Teams Alias</label><input className="input w-full" value={editingPerson.teams_alias || ''} onChange={(e) => setEditingPerson({ ...editingPerson, teams_alias: e.target.value })} /></div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="is_manager" checked={editingPerson.is_manager || false} onChange={(e) => setEditingPerson({ ...editingPerson, is_manager: e.target.checked })} className="rounded" />
              <label htmlFor="is_manager" className="text-xs text-slate-400">Es manager</label>
            </div>
            <div><label className="label block mb-1">Notas</label><textarea className="textarea w-full h-16" value={editingPerson.notes || ''} onChange={(e) => setEditingPerson({ ...editingPerson, notes: e.target.value })} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingPerson(null); }}>Cancelar</button>
              <button className="btn-primary" onClick={savePerson} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}

      {showForm && tab === 'vendors' && editingVendor && (
        <Modal title={editingVendor.id ? 'Editar Proveedor' : 'Nuevo Proveedor'} onClose={() => { setShowForm(false); setEditingVendor(null); }} wide>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Nombre *</label><input className="input w-full" value={editingVendor.name || ''} onChange={(e) => setEditingVendor({ ...editingVendor, name: e.target.value })} /></div>
              <div><label className="label block mb-1">SAP Code</label><input className="input w-full" value={editingVendor.sap_vendor_code || ''} onChange={(e) => setEditingVendor({ ...editingVendor, sap_vendor_code: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Categoría</label><input className="input w-full" value={editingVendor.category || ''} onChange={(e) => setEditingVendor({ ...editingVendor, category: e.target.value })} /></div>
              <div><label className="label block mb-1">País</label><input className="input w-full" value={editingVendor.country || ''} onChange={(e) => setEditingVendor({ ...editingVendor, country: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label block mb-1">Contacto</label><input className="input w-full" value={editingVendor.contact_name || ''} onChange={(e) => setEditingVendor({ ...editingVendor, contact_name: e.target.value })} /></div>
              <div><label className="label block mb-1">Email Contacto</label><input className="input w-full" value={editingVendor.contact_email || ''} onChange={(e) => setEditingVendor({ ...editingVendor, contact_email: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label block mb-1">Tier</label>
                <select className="select w-full" value={editingVendor.performance_tier || 'standard'} onChange={(e) => setEditingVendor({ ...editingVendor, performance_tier: e.target.value as Vendor['performance_tier'] })}>
                  {PERF_TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div><label className="label block mb-1">OTIF Target (%)</label><input type="number" className="input w-full" value={editingVendor.otif_target || 95} onChange={(e) => setEditingVendor({ ...editingVendor, otif_target: Number(e.target.value) })} /></div>
              <div><label className="label block mb-1">Lead Time (sem)</label><input type="number" className="input w-full" value={editingVendor.lead_time_weeks || 4} onChange={(e) => setEditingVendor({ ...editingVendor, lead_time_weeks: Number(e.target.value) })} /></div>
            </div>
            <div><label className="label block mb-1">Materiales (coma)</label><input className="input w-full" value={(editingVendor.materials || []).join(', ')} onChange={(e) => setEditingVendor({ ...editingVendor, materials: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></div>
            <div><label className="label block mb-1">Notas</label><textarea className="textarea w-full h-16" value={editingVendor.notes || ''} onChange={(e) => setEditingVendor({ ...editingVendor, notes: e.target.value })} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingVendor(null); }}>Cancelar</button>
              <button className="btn-primary" onClick={saveVendor} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PersonCard({ person, onClick, onEdit, onDelete }: { person: Person; onClick: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card-hover p-4 cursor-pointer group" onClick={onClick}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${person.is_manager ? 'bg-brand-primary/30 text-brand-light border border-brand-primary/40' : 'bg-dark-400 text-slate-300'}`}>
            {person.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-medium text-slate-200">{person.name}</span>
              {person.is_manager && <Star size={11} className="text-brand-light fill-brand-light" />}
            </div>
            <p className="text-xs text-slate-500">{person.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
          <button onClick={onEdit} className="btn-ghost p-1"><Edit2 size={11} /></button>
          <button onClick={onDelete} className="btn-ghost p-1 hover:text-red-400"><Trash2 size={11} /></button>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 flex-wrap">
        {person.area && <span className="tag">{person.area}</span>}
        {person.bu && <span className="tag">{person.bu}</span>}
        {person.region && <span className="tag">{person.region}</span>}
      </div>
      {person.email && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <Mail size={10} />
          <span className="truncate">{person.email}</span>
        </div>
      )}
    </div>
  );
}

function PersonDetail({ person, onEdit }: { person: Person; onEdit: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold ${person.is_manager ? 'bg-brand-primary/30 text-brand-light border border-brand-primary/40' : 'bg-dark-400 text-slate-300'}`}>
          {person.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-white">{person.name}</h3>
            {person.is_manager && <Star size={14} className="text-brand-light fill-brand-light" />}
          </div>
          <p className="text-sm text-slate-400">{person.role}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {person.area && <div className="card p-3"><div className="text-xs text-slate-500 mb-0.5">ÁREA</div><div className="text-sm text-slate-200">{person.area}</div></div>}
        {person.bu && <div className="card p-3"><div className="text-xs text-slate-500 mb-0.5">BU</div><div className="text-sm text-slate-200">{person.bu}</div></div>}
        {person.region && <div className="card p-3"><div className="text-xs text-slate-500 mb-0.5">REGIÓN</div><div className="text-sm text-slate-200">{person.region}</div></div>}
        {person.email && (
          <div className="card p-3">
            <div className="text-xs text-slate-500 mb-0.5">EMAIL</div>
            <a href={`mailto:${person.email}`} className="text-sm text-brand-light hover:underline">{person.email}</a>
          </div>
        )}
        {person.teams_alias && <div className="card p-3"><div className="text-xs text-slate-500 mb-0.5">TEAMS</div><div className="text-sm text-slate-200">{person.teams_alias}</div></div>}
      </div>
      {person.notes && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">NOTAS</div><p className="text-sm text-slate-300">{person.notes}</p></div>}
      <div className="flex justify-end"><button className="btn-secondary text-xs" onClick={onEdit}><Edit2 size={12} /> Editar</button></div>
    </div>
  );
}

function VendorCard({ vendor, onClick, onEdit, onDelete }: { vendor: Vendor; onClick: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card-hover p-4 cursor-pointer group" onClick={onClick}>
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-200">{vendor.name}</span>
            {vendor.sap_vendor_code && <span className="tag">{vendor.sap_vendor_code}</span>}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{vendor.category}</p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
          <button onClick={onEdit} className="btn-ghost p-1"><Edit2 size={11} /></button>
          <button onClick={onDelete} className="btn-ghost p-1 hover:text-red-400"><Trash2 size={11} /></button>
        </div>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <span className={`badge tier-${vendor.performance_tier}`}>{vendor.performance_tier}</span>
        {vendor.country && (
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <MapPin size={10} />{vendor.country}
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 text-center mt-2">
        <div className="card p-1.5">
          <div className="text-xs font-semibold text-slate-200">{vendor.otif_target}%</div>
          <div className="text-[10px] text-slate-500">OTIF</div>
        </div>
        <div className="card p-1.5">
          <div className="text-xs font-semibold text-slate-200">{vendor.lead_time_weeks}s</div>
          <div className="text-[10px] text-slate-500">Lead Time</div>
        </div>
        <div className="card p-1.5">
          <div className="text-xs font-semibold text-slate-200">{vendor.currency}</div>
          <div className="text-[10px] text-slate-500">Moneda</div>
        </div>
      </div>
    </div>
  );
}

function VendorDetail({ vendor, onEdit }: { vendor: Vendor; onEdit: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className={`badge tier-${vendor.performance_tier}`}>{vendor.performance_tier}</span>
        <span className="text-xs text-slate-500">{vendor.category}</span>
        {vendor.country && <span className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={10} />{vendor.country}</span>}
      </div>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="card p-3"><div className="text-lg font-bold text-slate-200">{vendor.otif_target}%</div><div className="text-xs text-slate-500">OTIF Target</div></div>
        <div className="card p-3"><div className="text-lg font-bold text-slate-200">{vendor.lead_time_weeks}</div><div className="text-xs text-slate-500">Lead Time (sem)</div></div>
        <div className="card p-3"><div className="text-lg font-bold text-slate-200">{vendor.moq_units}</div><div className="text-xs text-slate-500">MOQ</div></div>
      </div>
      {vendor.sap_vendor_code && <div className="card p-3"><div className="text-xs text-slate-500 mb-0.5">SAP VENDOR CODE</div><div className="text-sm text-slate-200 font-mono">{vendor.sap_vendor_code}</div></div>}
      {vendor.contact_name && (
        <div className="card p-4">
          <div className="text-xs text-slate-500 mb-2">CONTACTO</div>
          <div className="text-sm text-slate-200">{vendor.contact_name}</div>
          {vendor.contact_email && <a href={`mailto:${vendor.contact_email}`} className="text-xs text-brand-light hover:underline">{vendor.contact_email}</a>}
        </div>
      )}
      {vendor.materials?.length > 0 && (
        <div>
          <div className="text-xs text-slate-500 mb-2">MATERIALES</div>
          <div className="flex flex-wrap gap-1.5">{vendor.materials.map((m) => <span key={m} className="tag">{m}</span>)}</div>
        </div>
      )}
      {vendor.notes && <div className="card p-4"><div className="text-xs text-slate-500 mb-1">NOTAS</div><p className="text-sm text-slate-300">{vendor.notes}</p></div>}
      <div className="flex justify-end"><button className="btn-secondary text-xs" onClick={onEdit}><Edit2 size={12} /> Editar</button></div>
    </div>
  );
}
