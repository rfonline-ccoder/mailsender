import React from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Inbox, Send, FileText, Trash2, Edit } from 'lucide-react';
import { useEmail } from '../contexts/EmailContext';
import { useLanguage } from '../contexts/LanguageContext';

const iconMap = {
  Inbox,
  Send,
  FileText,
  Trash2
};

const Sidebar = ({ onCompose }) => {
  const { folders, selectedFolder, setSelectedFolder } = useEmail();
  const { language, t } = useLanguage();

  const getFolderName = (folder) => {
    switch (language) {
      case 'en':
        return folder.nameEn;
      case 'sl':
        return folder.nameSl;
      default:
        return folder.name;
    }
  };

  return (
    <div className="h-full bg-[#1C2526] flex flex-col">
      {/* Compose Button */}
      <div className="p-4">
        <Button
          onClick={onCompose}
          className="w-full bg-gradient-to-r from-[#00FF88] to-[#00B7EB] text-black font-semibold hover:from-[#00B7EB] hover:to-[#00FF88] transition-all duration-300 transform hover:scale-[1.02]"
        >
          <Edit className="w-4 h-4 mr-2" />
          {t('compose')}
        </Button>
      </div>

      {/* Folders */}
      <nav className="flex-1 px-4 space-y-1">
        {folders.map((folder) => {
          const IconComponent = iconMap[folder.icon];
          const isSelected = selectedFolder === folder.id;
          
          return (
            <Button
              key={folder.id}
              onClick={() => setSelectedFolder(folder.id)}
              variant="ghost"
              className={`w-full justify-between p-3 transition-all duration-200 ${
                isSelected 
                  ? 'bg-[#00FF88] text-black hover:bg-[#00FF88]' 
                  : 'text-white hover:bg-[#00FF88] hover:text-black'
              }`}
            >
              <div className="flex items-center space-x-3">
                <IconComponent className="w-4 h-4" />
                <span className="font-medium">{getFolderName(folder)}</span>
              </div>
              {folder.count > 0 && (
                <Badge 
                  variant="secondary" 
                  className={`${
                    isSelected 
                      ? 'bg-black text-[#00FF88]' 
                      : 'bg-[#00B7EB] text-black'
                  } transition-colors`}
                >
                  {folder.count}
                </Badge>
              )}
            </Button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-[#00FF88]">
        <div className="text-center text-gray-400 text-sm">
          <div className="text-[#00FF88] font-semibold">user@email.com</div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;