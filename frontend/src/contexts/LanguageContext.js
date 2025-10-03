import React, { createContext, useContext, useState } from 'react';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

const translations = {
  ru: {
    // Auth
    login: 'Вход',
    email: 'Email',
    password: 'Пароль',
    signIn: 'Войти',
    
    // Navigation
    inbox: 'Входящие',
    sent: 'Отправленные',
    drafts: 'Черновики',
    trash: 'Корзина',
    compose: 'Написать',
    
    // Email actions
    reply: 'Ответить',
    forward: 'Переслать',
    delete: 'Удалить',
    markAsRead: 'Отметить как прочитанное',
    markAsUnread: 'Отметить как непрочитанное',
    
    // Compose
    to: 'Кому',
    subject: 'Тема',
    message: 'Сообщение',
    send: 'Отправить',
    saveDraft: 'Сохранить черновик',
    attachFiles: 'Прикрепить файлы',
    
    // Common
    back: 'Назад',
    cancel: 'Отмена',
    save: 'Сохранить',
    search: 'Поиск',
    from: 'От',
    date: 'Дата',
    attachments: 'Вложения'
  },
  en: {
    // Auth
    login: 'Login',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign In',
    
    // Navigation
    inbox: 'Inbox',
    sent: 'Sent',
    drafts: 'Drafts',
    trash: 'Trash',
    compose: 'Compose',
    
    // Email actions
    reply: 'Reply',
    forward: 'Forward',
    delete: 'Delete',
    markAsRead: 'Mark as Read',
    markAsUnread: 'Mark as Unread',
    
    // Compose
    to: 'To',
    subject: 'Subject',
    message: 'Message',
    send: 'Send',
    saveDraft: 'Save Draft',
    attachFiles: 'Attach Files',
    
    // Common
    back: 'Back',
    cancel: 'Cancel',
    save: 'Save',
    search: 'Search',
    from: 'From',
    date: 'Date',
    attachments: 'Attachments'
  },
  sl: {
    // Auth
    login: 'Prijava',
    email: 'Email',
    password: 'Geslo',
    signIn: 'Prijavite se',
    
    // Navigation
    inbox: 'Prejeto',
    sent: 'Poslano',
    drafts: 'Osnutki',
    trash: 'Koš',
    compose: 'Sestavi',
    
    // Email actions
    reply: 'Odgovori',
    forward: 'Posreduj',
    delete: 'Izbriši',
    markAsRead: 'Označi kot prebrano',
    markAsUnread: 'Označi kot neprebrano',
    
    // Compose
    to: 'Za',
    subject: 'Zadeva',
    message: 'Sporočilo',
    send: 'Pošlji',
    saveDraft: 'Shrani osnutek',
    attachFiles: 'Priloži datoteke',
    
    // Common
    back: 'Nazaj',
    cancel: 'Prekliči',
    save: 'Shrani',
    search: 'Iskanje',
    from: 'Od',
    date: 'Datum',
    attachments: 'Priloge'
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('ru');

  const t = (key) => translations[language][key] || key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};