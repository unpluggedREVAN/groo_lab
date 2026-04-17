import { Bell, Calendar } from 'lucide-react';
import { Page } from '../../lib/types';

const pageTitles: Record<Page, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Vista general de tu trabajo' },
  tasks: { title: 'Tareas & Daily Work', subtitle: 'To-dos del día vinculados a proyectos y procesos' },
  psm: { title: 'Módulo PSM', subtitle: 'Procesos, reglas, fuentes de datos y cadencias de Purchasing' },
  projects: { title: 'Automation Projects', subtitle: 'Backlog completo de los 15 proyectos de automatización' },
  knowledge: { title: 'Base de Conocimiento', subtitle: 'Conceptos, acrónimos y definiciones del negocio' },
  directory: { title: 'Directorio', subtitle: 'Personas del equipo y proveedores' },
  tools: { title: 'Tools & Resources', subtitle: 'Todas las herramientas, links y rutas de acceso' },
  opportunities: { title: 'Oportunidades', subtitle: 'Tracker de oportunidades con proveedores' },
  weekly: { title: 'Weekly Notes', subtitle: 'Reflexiones semanales, wins y blockers' },
  export: { title: 'Export para IA', subtitle: 'Generar JSON estructurado para Copilot o cualquier IA' },
};

interface HeaderProps {
  currentPage: Page;
}

export default function Header({ currentPage }: HeaderProps) {
  const { title, subtitle } = pageTitles[currentPage];
  const today = new Date().toLocaleDateString('es-LA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <header className="bg-dark-800 border-b border-dark-500 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
      <div>
        <h1 className="text-white font-semibold text-base leading-tight">{title}</h1>
        <p className="text-slate-500 text-xs mt-0.5">{subtitle}</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-slate-500 text-xs">
          <Calendar size={12} />
          <span className="capitalize">{today}</span>
        </div>
        <div className="w-7 h-7 rounded-lg bg-dark-500 border border-dark-400 flex items-center justify-center cursor-pointer hover:bg-dark-400 transition-colors">
          <Bell size={13} className="text-slate-400" />
        </div>
      </div>
    </header>
  );
}
