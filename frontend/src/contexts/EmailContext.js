import React, { createContext, useContext, useState, useEffect } from 'react';
import { mockEmails, mockFolders } from '../data/mockData';

const EmailContext = createContext();

export const useEmail = () => {
  const context = useContext(EmailContext);
  if (!context) {
    throw new Error('useEmail must be used within an EmailProvider');
  }
  return context;
};

export const EmailProvider = ({ children }) => {
  const [emails, setEmails] = useState(mockEmails);
  const [folders, setFolders] = useState(mockFolders);
  const [selectedFolder, setSelectedFolder] = useState('inbox');
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const getEmailsByFolder = (folderId) => {
    return emails.filter(email => email.folder === folderId);
  };

  const getFilteredEmails = () => {
    let filteredEmails = getEmailsByFolder(selectedFolder);
    
    if (searchQuery) {
      filteredEmails = filteredEmails.filter(email =>
        email.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        email.fromName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        email.body.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    return filteredEmails.sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const markAsRead = (emailId) => {
    setEmails(prev => prev.map(email =>
      email.id === emailId ? { ...email, isRead: true } : email
    ));
  };

  const markAsUnread = (emailId) => {
    setEmails(prev => prev.map(email =>
      email.id === emailId ? { ...email, isRead: false } : email
    ));
  };

  const deleteEmail = (emailId) => {
    setEmails(prev => prev.map(email =>
      email.id === emailId ? { ...email, folder: 'trash' } : email
    ));
  };

  const sendEmail = (emailData) => {
    const newEmail = {
      id: Date.now(),
      from: 'user@email.com',
      fromName: 'You',
      to: emailData.to,
      subject: emailData.subject,
      body: emailData.body,
      date: new Date().toISOString(),
      isRead: true,
      isImportant: false,
      folder: 'sent',
      attachments: emailData.attachments || []
    };
    
    setEmails(prev => [...prev, newEmail]);
  };

  const saveDraft = (emailData) => {
    const draftEmail = {
      id: Date.now(),
      from: 'user@email.com',
      fromName: 'You',
      to: emailData.to,
      subject: emailData.subject,
      body: emailData.body,
      date: new Date().toISOString(),
      isRead: false,
      isImportant: false,
      folder: 'drafts',
      attachments: emailData.attachments || []
    };
    
    setEmails(prev => [...prev, draftEmail]);
  };

  // Update folder counts
  useEffect(() => {
    const updatedFolders = folders.map(folder => ({
      ...folder,
      count: getEmailsByFolder(folder.id).length
    }));
    setFolders(updatedFolders);
  }, [emails]);

  return (
    <EmailContext.Provider value={{
      emails: getFilteredEmails(),
      folders,
      selectedFolder,
      setSelectedFolder,
      selectedEmail,
      setSelectedEmail,
      searchQuery,
      setSearchQuery,
      markAsRead,
      markAsUnread,
      deleteEmail,
      sendEmail,
      saveDraft
    }}>
      {children}
    </EmailContext.Provider>
  );
};