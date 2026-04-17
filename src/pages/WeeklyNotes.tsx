import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { WeeklyNote } from '../lib/types';
import { Plus, ChevronLeft, ChevronRight, CheckCircle2, AlertTriangle, Target, FileText, CreditCard as Edit2, Trash2 } from 'lucide-react';

function getWeekStart(d: Date): string {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  return date.toISOString().split('T')[0];
}

function formatWeek(weekOf: string): string {
  const d = new Date(weekOf + 'T00:00:00');
  const end = new Date(d);
  end.setDate(d.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  return `${d.toLocaleDateString('es-LA', opts)} – ${end.toLocaleDateString('es-LA', { ...opts, year: 'numeric' })}`;
}

export default function WeeklyNotes() {
  const [notes, setNotes] = useState<WeeklyNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentWeek, setCurrentWeek] = useState(getWeekStart(new Date()));
  const [activeNote, setActiveNote] = useState<WeeklyNote | null>(null);
  const [editing, setEditing] = useState<Partial<WeeklyNote> | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase.from('weekly_notes').select('*').order('week_of', { ascending: false });
    setNotes(data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const found = notes.find((n) => n.week_of === currentWeek);
    setActiveNote(found || null);
    if (found) {
      setEditing({ ...found });
    } else {
      setEditing({ week_of: currentWeek, content: '', wins: '', blockers: '', focus_next_week: '' });
    }
  }, [currentWeek, notes]);

  function prevWeek() {
    const d = new Date(currentWeek + 'T00:00:00');
    d.setDate(d.getDate() - 7);
    setCurrentWeek(d.toISOString().split('T')[0]);
  }

  function nextWeek() {
    const d = new Date(currentWeek + 'T00:00:00');
    d.setDate(d.getDate() + 7);
    const next = d.toISOString().split('T')[0];
    if (next <= getWeekStart(new Date())) setCurrentWeek(next);
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    if (activeNote?.id) {
      await supabase.from('weekly_notes').update({ ...editing, updated_at: new Date().toISOString() }).eq('id', activeNote.id);
    } else {
      await supabase.from('weekly_notes').insert([{ ...editing }]);
    }
    setSaving(false);
    load();
  }

  async function deleteNote(id: string) {
    await supabase.from('weekly_notes').delete().eq('id', id);
    load();
  }

  const thisWeek = getWeekStart(new Date());
  const isCurrentWeek = currentWeek === thisWeek;
  const hasFutureWeek = currentWeek < thisWeek;

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Cargando...</div>;

  return (
    <div className="p-6 animate-fade-in">
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={prevWeek} className="btn-ghost p-2"><ChevronLeft size={16} /></button>
              <div className="text-center">
                <div className="text-sm font-semibold text-white">{formatWeek(currentWeek)}</div>
                {isCurrentWeek && <div className="text-xs text-brand-light mt-0.5">Semana actual</div>}
              </div>
              <button onClick={nextWeek} disabled={isCurrentWeek} className="btn-ghost p-2 disabled:opacity-30 disabled:cursor-not-allowed"><ChevronRight size={16} /></button>
            </div>
            {activeNote && (
              <button onClick={() => deleteNote(activeNote.id)} className="btn-ghost text-xs text-red-400 hover:text-red-300">
                <Trash2 size={12} /> Eliminar nota
              </button>
            )}
          </div>

          {editing && (
            <div className="space-y-4">
              <NoteSection
                icon={<FileText size={14} className="text-slate-400" />}
                label="NOTAS DE LA SEMANA"
                placeholder="¿Qué pasó esta semana? Reuniones importantes, decisiones, avances en proyectos..."
                value={editing.content || ''}
                onChange={(v) => setEditing({ ...editing, content: v })}
                rows={5}
              />
              <NoteSection
                icon={<CheckCircle2 size={14} className="text-emerald-400" />}
                label="WINS"
                placeholder="¿Qué logros tuviste? ¿Qué salió bien?"
                value={editing.wins || ''}
                onChange={(v) => setEditing({ ...editing, wins: v })}
                rows={3}
                accent="emerald"
              />
              <NoteSection
                icon={<AlertTriangle size={14} className="text-amber-400" />}
                label="BLOCKERS"
                placeholder="¿Qué te frenó? ¿Qué necesitas resolver?"
                value={editing.blockers || ''}
                onChange={(v) => setEditing({ ...editing, blockers: v })}
                rows={3}
                accent="amber"
              />
              <NoteSection
                icon={<Target size={14} className="text-brand-light" />}
                label="FOCO PRÓXIMA SEMANA"
                placeholder="¿Qué 3 cosas son prioridad la próxima semana?"
                value={editing.focus_next_week || ''}
                onChange={(v) => setEditing({ ...editing, focus_next_week: v })}
                rows={3}
                accent="blue"
              />

              <div className="flex items-center justify-between pt-2">
                <div className="text-xs text-slate-500">
                  {activeNote ? `Última edición: ${new Date(activeNote.updated_at).toLocaleString('es-LA')}` : 'Nueva nota para esta semana'}
                </div>
                <button className="btn-primary" onClick={save} disabled={saving}>
                  {saving ? 'Guardando...' : activeNote ? 'Actualizar' : 'Guardar nota'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Historial</div>
          {notes.length === 0 && <div className="card p-4 text-xs text-slate-500 text-center">Sin notas guardadas</div>}
          {notes.map((note) => (
            <button
              key={note.id}
              onClick={() => setCurrentWeek(note.week_of)}
              className={`w-full text-left card p-3 transition-all hover:border-brand-primary/40 ${currentWeek === note.week_of ? 'border-brand-primary/50 bg-brand-primary/10' : ''}`}
            >
              <div className="text-xs font-medium text-slate-300">{formatWeek(note.week_of)}</div>
              {note.wins && (
                <div className="mt-1.5 text-xs text-slate-500 line-clamp-2">
                  <span className="text-emerald-500">W: </span>{note.wins}
                </div>
              )}
              {note.blockers && (
                <div className="text-xs text-slate-500 line-clamp-1">
                  <span className="text-amber-500">B: </span>{note.blockers}
                </div>
              )}
              {note.focus_next_week && (
                <div className="mt-1">
                  <div className="text-[10px] text-slate-600 line-clamp-1">
                    <span className="text-brand-light/70">→ </span>{note.focus_next_week}
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function NoteSection({ icon, label, placeholder, value, onChange, rows, accent }: {
  icon: React.ReactNode; label: string; placeholder: string; value: string;
  onChange: (v: string) => void; rows: number; accent?: string;
}) {
  const borderColor = accent === 'emerald' ? 'border-l-emerald-500/40'
    : accent === 'amber' ? 'border-l-amber-500/40'
    : accent === 'blue' ? 'border-l-brand-primary/40'
    : 'border-l-dark-300';

  return (
    <div className={`card p-4 border-l-2 ${borderColor}`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</span>
      </div>
      <textarea
        className="w-full bg-transparent text-slate-300 text-sm placeholder-slate-600 resize-none focus:outline-none leading-relaxed"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
      />
    </div>
  );
}
