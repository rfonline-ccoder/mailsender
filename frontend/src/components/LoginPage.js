import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Mail, Lock, Globe } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

const LoginPage = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { language, setLanguage, t } = useLanguage();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Имитация загрузки
    setTimeout(() => {
      onLogin();
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Language Selector */}
        <div className="flex justify-end">
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-32 bg-[#1C2526] border-[#00FF88] text-white">
              <Globe className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#1C2526] border-[#00FF88]">
              <SelectItem value="ru" className="text-white focus:bg-[#00FF88] focus:text-black">RU</SelectItem>
              <SelectItem value="en" className="text-white focus:bg-[#00FF88] focus:text-black">EN</SelectItem>
              <SelectItem value="sl" className="text-white focus:bg-[#00FF88] focus:text-black">SL</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Logo/Title */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto bg-gradient-to-br from-[#00FF88] to-[#00B7EB] rounded-xl flex items-center justify-center">
            <Mail className="w-8 h-8 text-black" />
          </div>
          <h1 className="text-3xl font-bold text-white">Email Client</h1>
          <p className="text-gray-400">Secure email management</p>
        </div>

        {/* Login Form */}
        <Card className="bg-[#1C2526] border-[#00FF88] shadow-2xl">
          <CardHeader>
            <CardTitle className="text-xl text-white text-center">{t('login')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white">{t('email')}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-[#00FF88]" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="user@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-[#0A0A0A] border-[#00B7EB] text-white placeholder:text-gray-400 focus:border-[#00FF88] transition-colors"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white">{t('password')}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-[#00FF88]" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 bg-[#0A0A0A] border-[#00B7EB] text-white placeholder:text-gray-400 focus:border-[#00FF88] transition-colors"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-[#00FF88] to-[#00B7EB] text-black font-semibold hover:from-[#00B7EB] hover:to-[#00FF88] transition-all duration-300 transform hover:scale-[1.02]"
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                    <span>Loading...</span>
                  </div>
                ) : (
                  t('signIn')
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center text-gray-500 text-sm">
          Demo: use any email and password to login
        </div>
      </div>
    </div>
  );
};

export default LoginPage;