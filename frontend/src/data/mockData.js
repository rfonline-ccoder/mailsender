// Mock данные для email клиента
export const mockEmails = [
  {
    id: 1,
    from: 'john.doe@example.com',
    fromName: 'John Doe',
    to: 'user@email.com',
    subject: 'Важное деловое предложение',
    body: 'Привет! У меня есть отличное предложение для сотрудничества. Давайте обсудим детали на встрече в следующий вторник.',
    date: '2024-09-15T10:30:00Z',
    isRead: false,
    isImportant: true,
    folder: 'inbox',
    attachments: ['proposal.pdf', 'presentation.pptx']
  },
  {
    id: 2,
    from: 'newsletter@tech.com',
    fromName: 'Tech Newsletter',
    to: 'user@email.com',
    subject: 'Последние новости технологий',
    body: 'В этом выпуске: новые возможности React 19, обновления в мире ИИ, и многое другое...',
    date: '2024-09-15T08:15:00Z',
    isRead: true,
    isImportant: false,
    folder: 'inbox',
    attachments: []
  },
  {
    id: 3,
    from: 'support@service.com',
    fromName: 'Customer Support',
    to: 'user@email.com',
    subject: 'Ваш тикет #12345 решен',
    body: 'Здравствуйте! Мы рады сообщить, что ваша проблема была успешно решена нашей технической командой.',
    date: '2024-09-14T16:45:00Z',
    isRead: true,
    isImportant: false,
    folder: 'inbox',
    attachments: []
  },
  {
    id: 4,
    from: 'user@email.com',
    fromName: 'You',
    to: 'colleague@work.com',
    subject: 'Отчет по проекту',
    body: 'Прикладываю финальный отчет по нашему проекту. Все задачи выполнены в срок.',
    date: '2024-09-14T14:20:00Z',
    isRead: true,
    isImportant: false,
    folder: 'sent',
    attachments: ['project_report.docx']
  },
  {
    id: 5,
    from: 'user@email.com',
    fromName: 'You', 
    to: 'client@business.com',
    subject: 'Черновик предложения',
    body: 'Уважаемые коллеги, хотел бы представить на ваше рассмотрение новое коммерческое предложение...',
    date: '2024-09-15T12:00:00Z',
    isRead: false,
    isImportant: false,
    folder: 'drafts',
    attachments: []
  }
];

export const mockFolders = [
  { id: 'inbox', name: 'Входящие', nameEn: 'Inbox', nameSl: 'Prejeto', icon: 'Inbox', count: 3 },
  { id: 'sent', name: 'Отправленные', nameEn: 'Sent', nameSl: 'Poslano', icon: 'Send', count: 1 },
  { id: 'drafts', name: 'Черновики', nameEn: 'Drafts', nameSl: 'Osnutki', icon: 'FileText', count: 1 },
  { id: 'trash', name: 'Корзина', nameEn: 'Trash', nameSl: 'Koš', icon: 'Trash2', count: 0 }
];

export const mockUser = {
  email: 'user@email.com',
  name: 'Пользователь',
  avatar: null
};