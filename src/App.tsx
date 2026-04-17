import { useState } from 'react';
import { Page } from './lib/types';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import PSMModule from './pages/PSMModule';
import AutomationProjects from './pages/AutomationProjects';
import KnowledgeBase from './pages/KnowledgeBase';
import Directory from './pages/Directory';
import ToolsResources from './pages/ToolsResources';
import Opportunities from './pages/Opportunities';
import WeeklyNotes from './pages/WeeklyNotes';
import AIExport from './pages/AIExport';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  function renderPage() {
    switch (currentPage) {
      case 'dashboard': return <Dashboard onNavigate={setCurrentPage} />;
      case 'tasks': return <Tasks />;
      case 'psm': return <PSMModule />;
      case 'projects': return <AutomationProjects />;
      case 'knowledge': return <KnowledgeBase />;
      case 'directory': return <Directory />;
      case 'tools': return <ToolsResources />;
      case 'opportunities': return <Opportunities />;
      case 'weekly': return <WeeklyNotes />;
      case 'export': return <AIExport />;
      default: return <Dashboard onNavigate={setCurrentPage} />;
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-dark-900">
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header currentPage={currentPage} />
        <main className="flex-1 overflow-y-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
