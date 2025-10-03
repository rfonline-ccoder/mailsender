import React, { useState } from 'react';
import Sidebar from './Sidebar';
import EmailList from './EmailList';
import EmailView from './EmailView';
import ComposeEmail from './ComposeEmail';
import { useEmail } from '../contexts/EmailContext';
import { Button } from './ui/button';
import { ArrowLeft, Search, Globe } from 'lucide-react';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useLanguage } from '../contexts/LanguageContext';

const EmailClient = ({ onLogout }) => {
  const { selectedEmail, setSelectedEmail, searchQuery, setSearchQuery } = useEmail();
  const [isComposing, setIsComposing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { language, setLanguage, t } = useLanguage();

  const handleBackToList = () => {
    setSelectedEmail(null);
    setIsComposing(false);
  };

  const handleCompose = () => {
    setIsComposing(true);
    setSelectedEmail(null);
  };

  return (
    <div className="h-screen bg-[#0A0A0A] flex flex-col">
      {/* Header */}
      <header className="bg-[#1C2526] border-b border-[#00FF88] p-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-bold text-white">Email Client</h1>
          
          {/* Search */}
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#00FF88]" />
            <Input
              placeholder={t('search')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64 bg-[#0A0A0A] border-[#00B7EB] text-white placeholder:text-gray-400 focus:border-[#00FF88]"
            />
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {/* Language Selector */}
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-20 bg-[#0A0A0A] border-[#00FF88] text-white">
              <Globe className="w-4 h-4" />
            </SelectTrigger>
            <SelectContent className="bg-[#1C2526] border-[#00FF88]">
              <SelectItem value="ru" className="text-white focus:bg-[#00FF88] focus:text-black">RU</SelectItem>
              <SelectItem value="en" className="text-white focus:bg-[#00FF88] focus:text-black">EN</SelectItem>
              <SelectItem value="sl" className="text-white focus:bg-[#00FF88] focus:text-black">SL</SelectItem>
            </SelectContent>
          </Select>

          <Button
            onClick={onLogout}
            variant="outline"
            className="border-[#00B7EB] text-[#00B7EB] hover:bg-[#00B7EB] hover:text-black transition-colors"
          >
            Logout
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 overflow-hidden border-r border-[#00FF88]`}>
          <Sidebar onCompose={handleCompose} />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Mobile Search */}
          <div className="md:hidden p-4 border-b border-[#00FF88]">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#00FF88]" />
              <Input
                placeholder={t('search')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-[#1C2526] border-[#00B7EB] text-white placeholder:text-gray-400 focus:border-[#00FF88]"
              />
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 flex">
            {selectedEmail ? (
              <div className="flex-1">
                <div className="p-4 border-b border-[#00FF88] flex items-center space-x-2">
                  <Button
                    onClick={handleBackToList}
                    variant="ghost"
                    size="sm"
                    className="text-[#00FF88] hover:bg-[#00FF88] hover:text-black"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    {t('back')}
                  </Button>
                </div>
                <EmailView />
              </div>
            ) : isComposing ? (
              <div className="flex-1">
                <div className="p-4 border-b border-[#00FF88] flex items-center space-x-2">
                  <Button
                    onClick={handleBackToList}
                    variant="ghost"
                    size="sm"
                    className="text-[#00FF88] hover:bg-[#00FF88] hover:text-black"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    {t('back')}
                  </Button>
                </div>
                <ComposeEmail onCancel={handleBackToList} />
              </div>
            ) : (
              <>
                <div className="flex-1">
                  <EmailList />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailClient;