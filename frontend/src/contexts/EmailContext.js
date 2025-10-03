import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const EmailContext = createContext();

export const useEmail = () => {
  const context = useContext(EmailContext);
  if (!context) {
    throw new Error('useEmail must be used within an EmailProvider');
  }
  return context;
};

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const defaultFolders = [
  { id: 'inbox', name: 'Входящие', nameEn: 'Inbox', nameSl: 'Prejeto', icon: 'Inbox', count: 0 },
  { id: 'sent', name: 'Отправленные', nameEn: 'Sent', nameSl: 'Poslano', icon: 'Send', count: 0 },
  { id: 'drafts', name: 'Черновики', nameEn: 'Drafts', nameSl: 'Osnutki', icon: 'FileText', count: 0 },
  { id: 'trash', name: 'Корзина', nameEn: 'Trash', nameSl: 'Koš', icon: 'Trash2', count: 0 }
];

export const EmailProvider = ({ children }) => {
  const { isAuthenticated, token } = useAuth();
  const [emails, setEmails] = useState([]);
  const [folders, setFolders] = useState(defaultFolders);
  const [selectedFolder, setSelectedFolder] = useState('inbox');
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchEmails = async (folder = selectedFolder, search = searchQuery) => {
    if (!isAuthenticated()) return;

    setLoading(true);
    setError(null);
    
    try {
      const params = { folder };
      if (search) params.search = search;

      const response = await axios.get(`${API}/emails`, { params });
      setEmails(response.data);
    } catch (err) {
      setError('Failed to fetch emails');
      console.error('Error fetching emails:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFolderCounts = async () => {
    if (!isAuthenticated()) return;

    try {
      const response = await axios.get(`${API}/emails/folders/counts`);
      const counts = response.data;
      
      setFolders(prev => prev.map(folder => ({
        ...folder,
        count: counts.find(c => c.folder === folder.id)?.count || 0
      })));
    } catch (err) {
      console.error('Error fetching folder counts:', err);
    }
  };

  useEffect(() => {
    if (isAuthenticated()) {
      fetchEmails();
      fetchFolderCounts();
    }
  }, [selectedFolder, isAuthenticated, token]);

  useEffect(() => {
    if (searchQuery !== '') {
      const debounceTimer = setTimeout(() => {
        fetchEmails(selectedFolder, searchQuery);
      }, 500);
      
      return () => clearTimeout(debounceTimer);
    } else {
      fetchEmails(selectedFolder, '');
    }
  }, [searchQuery]);

  const getEmailById = async (emailId) => {
    try {
      const response = await axios.get(`${API}/emails/${emailId}`);
      return response.data;
    } catch (err) {
      console.error('Error fetching email:', err);
      return null;
    }
  };

  const markAsRead = async (emailId) => {
    try {
      await axios.patch(`${API}/emails/${emailId}`, {
        is_read: true
      });
      
      // Update local state
      setEmails(prev => prev.map(email =>
        email.id === emailId ? { ...email, is_read: true } : email
      ));
      
      // Update selected email if it's the same
      if (selectedEmail?.id === emailId) {
        setSelectedEmail(prev => ({ ...prev, is_read: true }));
      }
      
      fetchFolderCounts();
    } catch (err) {
      console.error('Error marking email as read:', err);
    }
  };

  const markAsUnread = async (emailId) => {
    try {
      await axios.patch(`${API}/emails/${emailId}`, {
        is_read: false
      });
      
      setEmails(prev => prev.map(email =>
        email.id === emailId ? { ...email, is_read: false } : email
      ));
      
      if (selectedEmail?.id === emailId) {
        setSelectedEmail(prev => ({ ...prev, is_read: false }));
      }
      
      fetchFolderCounts();
    } catch (err) {
      console.error('Error marking email as unread:', err);
    }
  };

  const deleteEmail = async (emailId) => {
    try {
      await axios.delete(`${API}/emails/${emailId}`);
      
      // Remove from local state or move to trash
      const email = emails.find(e => e.id === emailId);
      if (email?.folder === 'trash') {
        setEmails(prev => prev.filter(e => e.id !== emailId));
      } else {
        setEmails(prev => prev.map(e =>
          e.id === emailId ? { ...e, folder: 'trash' } : e
        ).filter(e => e.folder === selectedFolder));
      }
      
      // Clear selected email if it was deleted
      if (selectedEmail?.id === emailId) {
        setSelectedEmail(null);
      }
      
      fetchFolderCounts();
    } catch (err) {
      console.error('Error deleting email:', err);
      throw err;
    }
  };

  const sendEmail = async (emailData) => {
    try {
      const response = await axios.post(`${API}/emails`, {
        to_email: emailData.to,
        to_name: emailData.toName || '',
        subject: emailData.subject,
        body: emailData.body,
        attachments: emailData.attachments || []
      });

      // Refresh emails and folder counts
      fetchEmails();
      fetchFolderCounts();
      
      return { success: true, email: response.data };
    } catch (err) {
      console.error('Error sending email:', err);
      return { 
        success: false, 
        error: err.response?.data?.detail || 'Failed to send email' 
      };
    }
  };

  const saveDraft = async (emailData) => {
    try {
      // For now, create email with folder 'drafts'
      const response = await axios.post(`${API}/emails`, {
        to_email: emailData.to || 'draft@example.com',
        to_name: emailData.toName || '',
        subject: emailData.subject || 'Draft',
        body: emailData.body || '',
        attachments: emailData.attachments || []
      });

      // Update the email to be in drafts folder
      await axios.patch(`${API}/emails/${response.data.id}`, {
        folder: 'drafts'
      });

      fetchEmails();
      fetchFolderCounts();
      
      return { success: true };
    } catch (err) {
      console.error('Error saving draft:', err);
      return { 
        success: false, 
        error: err.response?.data?.detail || 'Failed to save draft' 
      };
    }
  };

  const changeFolder = async (newFolder) => {
    setSelectedFolder(newFolder);
    setSelectedEmail(null);
    setSearchQuery('');
  };

  return (
    <EmailContext.Provider value={{
      emails,
      folders,
      selectedFolder,
      setSelectedFolder: changeFolder,
      selectedEmail,
      setSelectedEmail,
      searchQuery,
      setSearchQuery,
      loading,
      error,
      fetchEmails,
      getEmailById,
      markAsRead,
      markAsUnread,
      deleteEmail,
      sendEmail,
      saveDraft,
      fetchFolderCounts
    }}>
      {children}
    </EmailContext.Provider>
  );
};