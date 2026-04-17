import {
  LayoutDashboard,
  CheckSquare,
  Briefcase,
  Zap,
  BookOpen,
  Users,
  Wrench,
  TrendingUp,
  FileText,
  Download,
  ChevronRight,
} from 'lucide-react';
import { Page } from '../../lib/types';

interface NavItem {
  id: Page;
  label: string;
  icon: React.ReactNode;
  section?: string;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} />, section: 'Principal' },
  { id: 'tasks', label: 'Tareas & Daily Work', icon: <CheckSquare size={16} />, section: 'Principal' },
  { id: 'psm', label: 'Módulo PSM', icon: <Briefcase size={16} />, section: 'PSM (50%)' },
  { id: 'projects', label: 'Automation Projects', icon: <Zap size={16} />, section: 'Automation (50%)' },
  { id: 'knowledge', label: 'Base de Conocimiento', icon: <BookOpen size={16} />, section: 'Knowledge' },
  { id: 'directory', label: 'Directorio', icon: <Users size={16} />, section: 'Knowledge' },
  { id: 'tools', label: 'Tools & Resources', icon: <Wrench size={16} />, section: 'Knowledge' },
  { id: 'opportunities', label: 'Oportunidades', icon: <TrendingUp size={16} />, section: 'Análisis' },
  { id: 'weekly', label: 'Weekly Notes', icon: <FileText size={16} />, section: 'Análisis' },
  { id: 'export', label: 'Export para IA', icon: <Download size={16} />, section: 'Utilidades' },
];

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

export default function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  const sections = [...new Set(navItems.map((i) => i.section))];

  return (
    <aside className="w-56 flex-shrink-0 bg-dark-800 border-r border-dark-500 flex flex-col h-screen sticky top-0">
      <div className="px-4 py-5 border-b border-dark-500">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-primary flex items-center justify-center">
            <span className="text-white font-bold text-sm">G</span>
          </div>
          <div>
            <div className="text-white font-semibold text-sm leading-tight">Grooming Purchases</div>
            <div className="text-slate-500 text-xs">LA · FY25/26</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {sections.map((section) => (
          <div key={section} className="mb-3">
            <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-600 uppercase tracking-widest">
              {section}
            </div>
            {navItems
              .filter((i) => i.section === section)
              .map((item) => (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`w-full text-left ${currentPage === item.id ? 'nav-item-active' : 'nav-item-inactive'}`}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  <span className="flex-1 text-xs">{item.label}</span>
                  {currentPage === item.id && <ChevronRight size={12} className="text-brand-light/60" />}
                </button>
              ))}
          </div>
        ))}
      </nav>

      <div className="px-4 py-3 border-t border-dark-500">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-dark-400 flex items-center justify-center">
            <span className="text-slate-300 text-[10px] font-bold">J</span>
          </div>
          <div>
            <div className="text-slate-300 text-xs font-medium">Jose</div>
            <div className="text-slate-600 text-[10px]">PSM & Automation</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
