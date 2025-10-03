import React from "react";
import "./App.css";
import LoginPage from './components/LoginPage';
import EmailClient from './components/EmailClient';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { EmailProvider } from './contexts/EmailContext';
import { Toaster } from './components/ui/toaster';

const AppContent = () => {
  const { isAuthenticated, logout, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#00FF88] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white">Loading...</p>
        </div>
      </div>
    );
  }

  return isAuthenticated() ? (
    <EmailProvider>
      <EmailClient onLogout={logout} />
    </EmailProvider>
  ) : (
    <LoginPage onLogin={() => window.location.reload()} />
  );
};

function App() {
  return (
    <div className="App">
      <LanguageProvider>
        <AuthProvider>
          <AppContent />
          <Toaster />
        </AuthProvider>
      </LanguageProvider>
    </div>
  );
}

export default App;