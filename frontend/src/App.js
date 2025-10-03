import React, { useState } from "react";
import "./App.css";
import LoginPage from './components/LoginPage';
import EmailClient from './components/EmailClient';
import { LanguageProvider } from './contexts/LanguageContext';
import { EmailProvider } from './contexts/EmailContext';
import { Toaster } from './components/ui/toaster';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  return (
    <div className="App">
      <LanguageProvider>
        {isAuthenticated ? (
          <EmailProvider>
            <EmailClient onLogout={handleLogout} />
          </EmailProvider>
        ) : (
          <LoginPage onLogin={handleLogin} />
        )}
        <Toaster />
      </LanguageProvider>
    </div>
  );
}

export default App;