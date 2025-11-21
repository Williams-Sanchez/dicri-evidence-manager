import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { ExpedienteList } from './pages/ExpedienteList';
import { ExpedienteDetail } from './pages/ExpedienteDetail';
import { User } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  // Simple internal router state
  const [view, setView] = useState<'dashboard' | 'expedientes' | 'expediente_detail'>('dashboard');
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string | undefined>(undefined);

  // Handle Login
  const handleLogin = (selectedUser: User) => {
    setUser(selectedUser);
    setView('dashboard');
  };

  // Handle Logout
  const handleLogout = () => {
    setUser(null);
    setView('dashboard');
    setSelectedExpedienteId(undefined);
  };

  // Navigation Handler
  const handleNavigate = (path: string) => {
    if (path === 'dashboard') setView('dashboard');
    if (path === 'expedientes') setView('expedientes');
  };

  const goToDetail = (id?: string) => {
      setSelectedExpedienteId(id);
      setView('expediente_detail');
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Layout 
        user={user} 
        onLogout={handleLogout} 
        currentPath={view === 'expediente_detail' ? 'expedientes' : view} // Keep parent active
        onNavigate={handleNavigate}
    >
      {view === 'dashboard' && <Dashboard />}
      
      {view === 'expedientes' && (
        <ExpedienteList 
            onSelect={goToDetail} 
            onCreate={() => goToDetail(undefined)} 
            currentUser={user}
        />
      )}

      {view === 'expediente_detail' && (
          <ExpedienteDetail 
            expedienteId={selectedExpedienteId}
            onBack={() => setView('expedientes')}
            currentUser={user}
          />
      )}
    </Layout>
  );
};

export default App;