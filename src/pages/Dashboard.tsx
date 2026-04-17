import { useEffect, useState } from 'react';
import { api as supabase } from '../lib/api';
import { Task, AutomationProject, Opportunity } from '../lib/types';
import { CheckSquare, Zap, Briefcase, TrendingUp, Clock, AlertTriangle, ArrowRight, BookOpen } from 'lucide-react';
import Badge from '../components/ui/Badge';
import { Page } from '../lib/types';

interface DashboardProps {
  onNavigate: (page: Page) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<AutomationProject[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [{ data: t }, { data: p }, { data: o }] = await Promise.all([
        supabase.from('tasks').select('*').neq('status', 'done').neq('status', 'cancelled').order('priority', { ascending: false }).limit(5),
        supabase.from('automation_projects').select('*').order('priority', { ascending: false }),
        supabase.from('opportunity_tracker').select('*').limit(3),
      ]);
      setTasks(t || []);
      setProjects(p || []);
      setOpportunities(o || []);
      setLoading(false);
    }
    load();
  }, []);

  const projectsByStatus = {
    in_progress: projects.filter((p) => p.status === 'in_progress'),
    scoping: projects.filter((p) => p.status === 'scoping'),
    backlog: projects.filter((p) => p.status === 'backlog'),
    done: projects.filter((p) => p.status === 'done'),
  };

  const urgentTasks = tasks.filter((t) => t.priority === 'urgent' || t.priority === 'high');

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-slate-500 text-sm">Cargando...</div>
    </div>
  );

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-title">Bienvenido, Jose</h1>
          <p className="text-slate-400 text-sm mt-1">
            Grooming Purchases LA · 50% PSM · 50% Automation · FY25/26
          </p>
        </div>
        <div className="bg-dark-700 border border-dark-400 rounded-xl px-4 py-3 text-right">
          <div className="text-xs text-slate-500">Manager</div>
          <div className="text-slate-200 font-medium text-sm">Cristian Rojas</div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          icon={<CheckSquare size={18} className="text-blue-400" />}
          label="Tareas activas"
          value={tasks.length.toString()}
          sub={`${urgentTasks.length} urgente/alta prioridad`}
          onClick={() => onNavigate('tasks')}
          color="blue"
        />
        <StatCard
          icon={<Zap size={18} className="text-amber-400" />}
          label="Proyectos activos"
          value={projectsByStatus.in_progress.length.toString()}
          sub={`${projects.length} total en backlog`}
          onClick={() => onNavigate('projects')}
          color="amber"
        />
        <StatCard
          icon={<Briefcase size={18} className="text-emerald-400" />}
          label="Procesos PSM"
          value="6"
          sub="PUMA, BMOQ, MOS, NEG, PO, RCCP"
          onClick={() => onNavigate('psm')}
          color="emerald"
        />
        <StatCard
          icon={<TrendingUp size={18} className="text-rose-400" />}
          label="Oportunidades"
          value={opportunities.length.toString()}
          sub="Con proveedores"
          onClick={() => onNavigate('opportunities')}
          color="rose"
        />
      </div>

      <div className="grid grid-cols-5 gap-4">
        <div className="col-span-3 space-y-4">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CheckSquare size={15} className="text-blue-400" />
                <span className="section-title text-sm">Tareas Pendientes</span>
              </div>
              <button onClick={() => onNavigate('tasks')} className="text-xs text-brand-light hover:text-white flex items-center gap-1">
                Ver todas <ArrowRight size={11} />
              </button>
            </div>
            <div className="space-y-2">
              {tasks.slice(0, 5).map((task) => (
                <div key={task.id} className="flex items-center gap-3 p-2.5 bg-dark-600 rounded-lg hover:bg-dark-500 transition-colors cursor-pointer group">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${task.priority === 'urgent' ? 'bg-red-400' : task.priority === 'high' ? 'bg-orange-400' : task.priority === 'medium' ? 'bg-amber-400' : 'bg-slate-500'}`} />
                  <span className="text-slate-300 text-xs flex-1 truncate">{task.title}</span>
                  <Badge value={task.type} type="status" />
                  <Badge value={task.priority} type="priority" />
                </div>
              ))}
              {tasks.length === 0 && <div className="text-slate-500 text-xs text-center py-4">No hay tareas pendientes</div>}
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Zap size={15} className="text-amber-400" />
                <span className="section-title text-sm">Automation Projects</span>
              </div>
              <button onClick={() => onNavigate('projects')} className="text-xs text-brand-light hover:text-white flex items-center gap-1">
                Ver todos <ArrowRight size={11} />
              </button>
            </div>
            <div className="space-y-2">
              {projectsByStatus.in_progress.map((p) => (
                <ProjectRow key={p.id} project={p} />
              ))}
              {projectsByStatus.scoping.slice(0, 2).map((p) => (
                <ProjectRow key={p.id} project={p} />
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-dark-500 grid grid-cols-3 gap-2">
              <MiniStat label="En progreso" value={projectsByStatus.in_progress.length} color="text-blue-400" />
              <MiniStat label="Scoping" value={projectsByStatus.scoping.length} color="text-amber-400" />
              <MiniStat label="Backlog" value={projectsByStatus.backlog.length} color="text-slate-400" />
            </div>
          </div>
        </div>

        <div className="col-span-2 space-y-4">
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={15} className="text-amber-400" />
              <span className="section-title text-sm">Ciclo Mensual PSM</span>
            </div>
            <div className="space-y-2">
              {[
                { label: 'PUMA Deck', cadence: 'Mensual', color: 'text-red-400' },
                { label: 'MOS Monitoring', cadence: 'Semanal', color: 'text-amber-400' },
                { label: 'PO Review', cadence: 'Diario', color: 'text-blue-400' },
                { label: 'Vendor Scorecard', cadence: 'Mensual', color: 'text-emerald-400' },
                { label: 'RCCP Analysis', cadence: 'Trimestral', color: 'text-cyan-400' },
                { label: 'Negociación Anual', cadence: 'Anual', color: 'text-slate-400' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between p-2 bg-dark-600 rounded-lg">
                  <span className="text-slate-300 text-xs">{item.label}</span>
                  <span className={`text-xs font-medium ${item.color}`}>{item.cadence}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <TrendingUp size={15} className="text-rose-400" />
                <span className="section-title text-sm">Oportunidades</span>
              </div>
              <button onClick={() => onNavigate('opportunities')} className="text-xs text-brand-light hover:text-white flex items-center gap-1">
                Ver <ArrowRight size={11} />
              </button>
            </div>
            <div className="space-y-2">
              {opportunities.map((opp) => (
                <div key={opp.id} className="p-2.5 bg-dark-600 rounded-lg">
                  <div className="text-slate-300 text-xs font-medium">{opp.title}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge value={opp.category} type="status" />
                    <Badge value={opp.status} type="status" />
                  </div>
                  {opp.estimated_value && (
                    <div className="text-emerald-400 text-xs mt-1">{opp.estimated_value}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen size={15} className="text-cyan-400" />
              <span className="section-title text-sm">Quick Access</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'Base de Conocimiento', page: 'knowledge' as Page },
                { label: 'Tools & SAP TXs', page: 'tools' as Page },
                { label: 'Directorio', page: 'directory' as Page },
                { label: 'Export para IA', page: 'export' as Page },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => onNavigate(item.page)}
                  className="p-2 bg-dark-600 hover:bg-dark-500 rounded-lg text-xs text-slate-400 hover:text-slate-200 text-left transition-colors border border-dark-400 hover:border-brand-primary/30"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-2 mb-4">
          <Clock size={15} className="text-slate-400" />
          <span className="section-title text-sm">Contexto: Tu Rol en Grooming Purchases LA</span>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <ContextCard
            title="50% PSM"
            color="border-brand-primary/40"
            items={['Gestión de Purchase Orders (SAP)', 'Monitoreo MOS semanal (RPMA)', 'PUMA Deck mensual', 'Negociación con proveedores', 'RCCP trimestral', 'Vendor scorecard y QBRs']}
          />
          <ContextCard
            title="50% Automation"
            color="border-amber-500/40"
            items={['15 proyectos en backlog', 'AUTO-001: PUMA Automation (35%)', 'AUTO-006: Spend Analytics (60%)', 'AUTO-012: MOS Dashboard (75%)', 'Databricks + Python + Power BI', 'AUTO-014: Supplier Risk (15%)']}
          />
          <ContextCard
            title="Contexto P&G"
            color="border-emerald-500/40"
            items={['BU: Grooming (Gillette, Braun)', 'Región: Latin America', 'Manager: Cristian Rojas', 'FY empieza en Julio', 'Herramientas: SAP · RPMA · Databricks', 'Compliance: Todo en local']}
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub, onClick, color }: { icon: React.ReactNode; label: string; value: string; sub: string; onClick: () => void; color: string }) {
  const colors: Record<string, string> = { blue: 'border-blue-500/20 hover:border-blue-500/40', amber: 'border-amber-500/20 hover:border-amber-500/40', emerald: 'border-emerald-500/20 hover:border-emerald-500/40', rose: 'border-rose-500/20 hover:border-rose-500/40' };
  return (
    <button onClick={onClick} className={`card p-4 text-left w-full transition-all duration-200 hover:bg-dark-600 ${colors[color] || ''}`}>
      <div className="flex items-start justify-between mb-2">
        {icon}
        <ArrowRight size={12} className="text-slate-600" />
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-xs font-medium text-slate-300 mt-0.5">{label}</div>
      <div className="text-xs text-slate-500 mt-0.5">{sub}</div>
    </button>
  );
}

function ProjectRow({ project }: { project: AutomationProject }) {
  return (
    <div className="flex items-center gap-3 p-2.5 bg-dark-600 rounded-lg">
      <span className="text-xs text-slate-500 font-mono w-16 flex-shrink-0">{project.code}</span>
      <span className="text-slate-300 text-xs flex-1 truncate">{project.title}</span>
      <div className="flex items-center gap-1.5">
        <Badge value={project.status} type="status" />
        <span className="text-xs text-slate-500">{project.progress_pct}%</span>
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <div className={`text-xl font-bold ${color}`}>{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

function ContextCard({ title, items, color }: { title: string; items: string[]; color: string }) {
  return (
    <div className={`bg-dark-600 rounded-lg p-3 border ${color}`}>
      <div className="text-sm font-semibold text-slate-200 mb-2">{title}</div>
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-slate-400">
            <span className="text-slate-600 mt-0.5">·</span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
