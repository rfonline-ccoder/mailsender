import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Reply, Forward, Trash2, Download, ExternalLink } from 'lucide-react';
import { useEmail } from '../contexts/EmailContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../hooks/use-toast';
import ComposeEmail from './ComposeEmail';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const EmailView = () => {
  const { selectedEmail, deleteEmail, markAsUnread } = useEmail();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [showReply, setShowReply] = useState(false);
  const [showForward, setShowForward] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (showReply) {
    return (
      <ComposeEmail 
        replyTo={selectedEmail} 
        onCancel={() => setShowReply(false)} 
      />
    );
  }

  if (showForward) {
    return (
      <ComposeEmail 
        replyTo={{
          ...selectedEmail,
          subject: `Fwd: ${selectedEmail.subject}`,
          from_email: '',
          from_name: ''
        }}
        onCancel={() => setShowForward(false)} 
      />
    );
  }

  if (!selectedEmail) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0A0A0A]">
        <div className="text-center text-gray-400">
          <div className="text-6xl mb-4">📧</div>
          <h3 className="text-lg font-medium">Select an email to view</h3>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleDelete = async () => {
    if (deleting) return;
    
    setDeleting(true);
    try {
      await deleteEmail(selectedEmail.id);
      toast({
        title: "Success",
        description: selectedEmail.folder === 'trash' 
          ? "Email permanently deleted" 
          : "Email moved to trash"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete email",
        variant: "destructive"
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkUnread = async () => {
    try {
      await markAsUnread(selectedEmail.id);
      toast({
        title: "Success",
        description: "Email marked as unread"
      });
    } catch (error) {
      toast({
        title: "Error", 
        description: "Failed to mark as unread",
        variant: "destructive"
      });
    }
  };

  const downloadAttachment = async (filename, originalName) => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/files/download/${filename}`, {
        responseType: 'blob'
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', originalName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Success",
        description: `${originalName} downloaded successfully`
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download file",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="flex-1 bg-[#0A0A0A] overflow-y-auto">
      <div className="p-6 max-w-4xl mx-auto">
        {/* Header */}
        <Card className="bg-[#1C2526] border-[#00FF88] p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <h1 className="text-2xl font-bold text-white">{selectedEmail.subject}</h1>
            <div className="flex items-center space-x-2">
              <Button
                onClick={handleMarkUnread}
                variant="ghost"
                size="sm"
                className="text-[#00B7EB] hover:bg-[#00B7EB] hover:text-black"
              >
                {t('markAsUnread')}
              </Button>
              <Button
                onClick={handleDelete}
                variant="ghost"
                size="sm"
                className="text-red-400 hover:bg-red-500 hover:text-white"
                disabled={deleting}
              >
                {deleting ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="flex items-center space-x-4 mb-4">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-[#00FF88] text-black font-semibold text-lg">
                {getInitials(selectedEmail.from_name)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-semibold text-white">{selectedEmail.from_name}</span>
                <span className="text-gray-400">&lt;{selectedEmail.from_email}&gt;</span>
              </div>
              <div className="text-sm text-gray-400">
                <span className="font-medium">{t('to')}: </span>
                <span>{selectedEmail.to_email}</span>
              </div>
              <div className="text-sm text-gray-400">
                <span className="font-medium">{t('date')}: </span>
                <span>{formatDate(selectedEmail.created_at)}</span>
              </div>
            </div>
          </div>

          {/* Attachments */}
          {selectedEmail.attachments && selectedEmail.attachments.length > 0 && (
            <div className="border-t border-[#00B7EB] pt-4">
              <h4 className="text-sm font-medium text-white mb-3 flex items-center">
                <Download className="w-4 h-4 mr-2" />
                {t('attachments')} ({selectedEmail.attachments.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedEmail.attachments.map((attachment, index) => {
                  // If attachment is just a string, it's the old format
                  const isOldFormat = typeof attachment === 'string';
                  const filename = isOldFormat ? attachment : attachment.filename;
                  const originalName = isOldFormat ? attachment : attachment.original_name;
                  
                  return (
                    <Button
                      key={index}
                      onClick={() => downloadAttachment(filename, originalName)}
                      variant="outline"
                      size="sm"
                      className="border-[#00FF88] text-[#00FF88] hover:bg-[#00FF88] hover:text-black transition-colors"
                    >
                      <Download className="w-3 h-3 mr-1" />
                      {originalName}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Email Body */}
        <Card className="bg-[#1C2526] border-[#00B7EB] p-6 mb-6">
          <div className="text-white whitespace-pre-wrap leading-relaxed">
            {selectedEmail.body}
          </div>
        </Card>

        {/* Actions */}
        <div className="flex items-center space-x-3">
          <Button 
            onClick={() => setShowReply(true)}
            className="bg-gradient-to-r from-[#00FF88] to-[#00B7EB] text-black font-semibold hover:from-[#00B7EB] hover:to-[#00FF88] transition-all duration-300"
          >
            <Reply className="w-4 h-4 mr-2" />
            {t('reply')}
          </Button>
          
          <Button
            onClick={() => setShowForward(true)}
            variant="outline"
            className="border-[#00B7EB] text-[#00B7EB] hover:bg-[#00B7EB] hover:text-black transition-colors"
          >
            <Forward className="w-4 h-4 mr-2" />
            {t('forward')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EmailView;