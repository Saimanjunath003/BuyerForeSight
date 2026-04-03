import React, { useState, useEffect } from 'react';
import './index.css';
import Sidebar from './components/Sidebar';
import DashboardPage from './pages/DashboardPage';
import TicketsPage from './pages/TicketsPage';
import NewTicketPage from './pages/NewTicketPage';
import EmployeesPage from './pages/EmployeesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import { ToastProvider } from './hooks/useToast';
import { getTickets } from './utils/api';

const AppContent = () => {
  const [activePage, setActivePage] = useState('dashboard');
  const [openTicketCount, setOpenTicketCount] = useState(0);

  const refreshCount = async () => {
    try {
      const tickets = await getTickets({ status: 'New' });
      setOpenTicketCount(tickets.length);
    } catch {}
  };

  useEffect(() => {
    refreshCount();
    const interval = setInterval(refreshCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const navigate = (page) => {
    setActivePage(page);
    refreshCount();
  };

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <DashboardPage onNavigate={navigate} />;
      case 'tickets': return <TicketsPage />;
      case 'new-ticket': return <NewTicketPage onTicketCreated={(page) => { refreshCount(); if (page) navigate(page); }} />;
      case 'employees': return <EmployeesPage />;
      case 'analytics': return <AnalyticsPage />;
      default: return <DashboardPage onNavigate={navigate} />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} setActivePage={navigate} openTicketCount={openTicketCount} />
      <main className="main-content">
        {renderPage()}
      </main>
    </div>
  );
};

function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

export default App;
