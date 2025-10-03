import React from 'react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Paperclip, Star, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';
import { useEmail } from '../contexts/EmailContext';
import { useLanguage } from '../contexts/LanguageContext';

const EmailList = () => {
  const { emails, selectedEmail, setSelectedEmail, markAsRead, loading, error } = useEmail();
  const { t } = useLanguage();

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.abs(now - date) / 36e5;

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 168) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const handleEmailClick = async (email) => {
    setSelectedEmail(email);
    if (!email.is_read) {
      await markAsRead(email.id);
    }
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-gray-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-[#00FF88]" />
          <p>Loading emails...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 p-4">
        <Alert className="border-red-500 bg-red-500/10">
          <AlertDescription className="text-red-400">{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (emails.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-gray-400">
          <div className="text-6xl mb-4">📧</div>
          <h3 className="text-lg font-medium mb-2">No emails found</h3>
          <p>This folder is empty or no emails match your search.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4 space-y-2">
        {emails.map((email) => (
          <Card
            key={email.id}
            className={`p-4 cursor-pointer transition-all duration-200 border ${
              selectedEmail?.id === email.id
                ? 'bg-[#00FF88] border-[#00FF88] text-black'
                : email.is_read 
                  ? 'bg-[#1C2526] border-[#00B7EB] text-white hover:border-[#00FF88]'
                  : 'bg-[#1C2526] border-[#00FF88] text-white hover:bg-[#2A3132]'
            }`}
            onClick={() => handleEmailClick(email)}
          >
            <div className="flex items-center space-x-4">
              {/* Avatar */}
              <Avatar className="h-10 w-10">
                <AvatarFallback className={`${
                  selectedEmail?.id === email.id
                    ? 'bg-black text-[#00FF88]'
                    : 'bg-[#00FF88] text-black'
                } font-semibold`}>
                  {getInitials(email.from_name)}
                </AvatarFallback>
              </Avatar>

              {/* Email Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center space-x-2">
                    <span className={`font-semibold truncate ${
                      !email.is_read && selectedEmail?.id !== email.id ? 'text-[#00FF88]' : ''
                    }`}>
                      {email.from_name}
                    </span>
                    {email.is_important && (
                      <Star className={`w-4 h-4 ${
                        selectedEmail?.id === email.id ? 'text-black' : 'text-[#00FF88]'
                      }`} fill="currentColor" />
                    )}
                    {email.attachments && email.attachments.length > 0 && (
                      <Paperclip className={`w-4 h-4 ${
                        selectedEmail?.id === email.id ? 'text-black' : 'text-[#00B7EB]'
                      }`} />
                    )}
                  </div>
                  <span className={`text-sm ${
                    selectedEmail?.id === email.id ? 'text-black' : 'text-gray-400'
                  }`}>
                    {formatDate(email.created_at)}
                  </span>
                </div>
                
                <div className={`font-medium mb-1 truncate ${
                  !email.is_read && selectedEmail?.id !== email.id ? 'text-white' : ''
                }`}>
                  {email.subject}
                </div>
                
                <div className={`text-sm truncate ${
                  selectedEmail?.id === email.id ? 'text-black opacity-80' : 'text-gray-400'
                }`}>
                  {email.body}
                </div>
              </div>

              {/* Unread indicator */}
              {!email.is_read && selectedEmail?.id !== email.id && (
                <div className="w-2 h-2 bg-[#00FF88] rounded-full"></div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default EmailList;