import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { Task } from '../lib/types';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Plus, Search, Check, CreditCard as Edit2, Trash2, Clock, Tag } from 'lucide-react';

const TYPES = ['psm', 'automation', 'admin', 'meeting', 'report', 'other'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['pending', 'in_progress', 'done', 'blocked', 'cancelled'];

const typeColors: Record<string, string> = {
  psm: 'bg-blue-900/30 text-blue-300',
  automation: 'bg-amber-900/30 text-amber-300',
  admin: 'bg-slate-700/50 text-slate-400',
  meeting: 'bg-teal-900/30 text-teal-300',
  report: 'bg-violet-900/30 text-violet-300',
  other: 'bg-slate-700/50 text-slate-400',
};

const emptyTask: Partial<Task> = { title: '', description: '', type: 'psm', priority: 'medium', status: 'pending', tags: [], notes: '', due_date: null, is_recurring: false };

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Partial<Task> | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
    setTasks(data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const filtered = tasks.filter((t) => {
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || t.status === filterStatus;
    const matchType = filterType === 'all' || t.type === filterType;
    return matchSearch && matchStatus && matchType;
  });

  const grouped = {
    urgent: filtered.filter((t) => t.priority === 'urgent' && t.status !== 'done' && t.status !== 'cancelled'),
    high: filtered.filter((t) => t.priority === 'high' && t.status !== 'done' && t.status !== 'cancelled'),
    other: filtered.filter((t) => t.priority !== 'urgent' && t.priority !== 'high' && t.status !== 'done' && t.status !== 'cancelled'),
    done: filtered.filter((t) => t.status === 'done' || t.status === 'cancelled'),
  };

  async function save() {
    if (!editing?.title?.trim()) return;
    setSaving(true);
    if (editing.id) {
      await supabase.from('tasks').update({ ...editing, updated_at: new Date().toISOString() }).eq('id', editing.id);
    } else {
      await supabase.from('tasks').insert([{ ...editing }]);
    }
    setSaving(false);
    setShowModal(false);
    setEditing(null);
    load();
  }

  async function toggleDone(task: Task) {
    const newStatus = task.status === 'done' ? 'pending' : 'done';
    await supabase.from('tasks').update({ status: newStatus, completed_at: newStatus === 'done' ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', task.id);
    load();
  }

  async function deleteTask(id: string) {
    await supabase.from('tasks').delete().eq('id', id);
    load();
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Cargando...</div>;

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="search-input pl-8 w-64" placeholder="Buscar tarea..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select w-36" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">Todos los estados</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="select w-36" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="all">Todos los tipos</option>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <button className="btn-primary" onClick={() => { setEditing({ ...emptyTask }); setShowModal(true); }}>
          <Plus size={14} /> Nueva Tarea
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center">
        {[
          { label: 'Urgentes', count: grouped.urgent.length, color: 'text-red-400' },
          { label: 'Alta Prioridad', count: grouped.high.length, color: 'text-orange-400' },
          { label: 'Otras', count: grouped.other.length, color: 'text-slate-400' },
          { label: 'Completadas', count: grouped.done.length, color: 'text-emerald-400' },
        ].map((s) => (
          <div key={s.label} className="card px-4 py-2 flex items-center justify-between">
            <span className="text-xs text-slate-500">{s.label}</span>
            <span className={`font-bold text-lg ${s.color}`}>{s.count}</span>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {grouped.urgent.length > 0 && (
          <TaskGroup title="Urgentes" tasks={grouped.urgent} onToggle={toggleDone} onEdit={(t) => { setEditing(t); setShowModal(true); }} onDelete={deleteTask} />
        )}
        {grouped.high.length > 0 && (
          <TaskGroup title="Alta Prioridad" tasks={grouped.high} onToggle={toggleDone} onEdit={(t) => { setEditing(t); setShowModal(true); }} onDelete={deleteTask} />
        )}
        {grouped.other.length > 0 && (
          <TaskGroup title="Otras Tareas" tasks={grouped.other} onToggle={toggleDone} onEdit={(t) => { setEditing(t); setShowModal(true); }} onDelete={deleteTask} />
        )}
        {grouped.done.length > 0 && (
          <TaskGroup title="Completadas / Canceladas" tasks={grouped.done} onToggle={toggleDone} onEdit={(t) => { setEditing(t); setShowModal(true); }} onDelete={deleteTask} dimmed />
        )}
      </div>

      {showModal && editing && (
        <Modal title={editing.id ? 'Editar Tarea' : 'Nueva Tarea'} onClose={() => { setShowModal(false); setEditing(null); }}>
          <div className="space-y-4">
            <div>
              <label className="label block mb-1">Título *</label>
              <input className="input w-full" value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="¿Qué hay que hacer?" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label block mb-1">Tipo</label>
                <select className="select w-full" value={editing.type || 'other'} onChange={(e) => setEditing({ ...editing, type: e.target.value as Task['type'] })}>
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="label block mb-1">Prioridad</label>
                <select className="select w-full" value={editing.priority || 'medium'} onChange={(e) => setEditing({ ...editing, priority: e.target.value as Task['priority'] })}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="label block mb-1">Estado</label>
                <select className="select w-full" value={editing.status || 'pending'} onChange={(e) => setEditing({ ...editing, status: e.target.value as Task['status'] })}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label block mb-1">Fecha límite</label>
              <input type="date" className="input w-full" value={editing.due_date || ''} onChange={(e) => setEditing({ ...editing, due_date: e.target.value || null })} />
            </div>
            <div>
              <label className="label block mb-1">Descripción</label>
              <textarea className="textarea w-full h-20" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} placeholder="Detalle de la tarea..." />
            </div>
            <div>
              <label className="label block mb-1">Notas</label>
              <textarea className="textarea w-full h-16" value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} placeholder="Contexto adicional, links, referencias..." />
            </div>
            <div>
              <label className="label block mb-1">Tags (separados por coma)</label>
              <input className="input w-full" value={(editing.tags || []).join(', ')} onChange={(e) => setEditing({ ...editing, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} placeholder="puma, mensual, sap..." />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-secondary" onClick={() => { setShowModal(false); setEditing(null); }}>Cancelar</button>
              <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function TaskGroup({ title, tasks, onToggle, onEdit, onDelete, dimmed = false }: { title: string; tasks: Task[]; onToggle: (t: Task) => void; onEdit: (t: Task) => void; onDelete: (id: string) => void; dimmed?: boolean; }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-4 py-2.5 border-b border-dark-500 bg-dark-600">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{title}</span>
        <span className="ml-2 text-xs text-slate-600">({tasks.length})</span>
      </div>
      <div className="divide-y divide-dark-500">
        {tasks.map((task) => (
          <div key={task.id} className={`flex items-start gap-3 px-4 py-3 hover:bg-dark-600 transition-colors group ${dimmed ? 'opacity-50' : ''}`}>
            <button onClick={() => onToggle(task)} className="mt-0.5 w-5 h-5 rounded border border-dark-300 flex items-center justify-center flex-shrink-0 hover:border-emerald-500 transition-colors">
              {task.status === 'done' && <Check size={11} className="text-emerald-400" />}
            </button>
            <div className="flex-1 min-w-0">
              <div className={`text-sm font-medium ${task.status === 'done' ? 'line-through text-slate-500' : 'text-slate-200'}`}>{task.title}</div>
              {task.description && <div className="text-xs text-slate-500 mt-0.5 truncate">{task.description}</div>}
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className={`badge text-xs ${typeColors[task.type] || ''}`}>{task.type}</span>
                <Badge value={task.status} type="status" />
                <Badge value={task.priority} type="priority" />
                {task.due_date && (
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <Clock size={10} /> {task.due_date}
                  </span>
                )}
                {task.tags.slice(0, 3).map((tag) => <span key={tag} className="tag">{tag}</span>)}
              </div>
              {task.notes && <div className="text-xs text-slate-600 mt-1 italic">{task.notes}</div>}
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => onEdit(task)} className="btn-ghost p-1.5"><Edit2 size={12} /></button>
              <button onClick={() => onDelete(task.id)} className="btn-ghost p-1.5 hover:text-red-400"><Trash2 size={12} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
