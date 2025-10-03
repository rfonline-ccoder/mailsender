import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Send, Save, Paperclip, X } from 'lucide-react';
import { useEmail } from '../contexts/EmailContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../hooks/use-toast';

const ComposeEmail = ({ onCancel }) => {
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [sending, setSending] = useState(false);
  const { sendEmail, saveDraft } = useEmail();
  const { t } = useLanguage();
  const { toast } = useToast();

  const handleSend = async (e) => {
    e.preventDefault();
    
    if (!to || !subject || !body) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    setSending(true);
    
    // Имитация отправки
    setTimeout(() => {
      sendEmail({ to, subject, body, attachments });
      toast({
        title: "Success",
        description: "Email sent successfully!"
      });
      onCancel();
      setSending(false);
    }, 1000);
  };

  const handleSaveDraft = () => {
    if (to || subject || body) {
      saveDraft({ to, subject, body, attachments });
      toast({
        title: "Success",
        description: "Draft saved successfully!"
      });
      onCancel();
    }
  };

  const handleFileAttachment = () => {
    // Имитация прикрепления файла
    const fileName = `document_${Date.now()}.pdf`;
    setAttachments(prev => [...prev, fileName]);
    toast({
      title: "File attached",
      description: `${fileName} has been attached`
    });
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="flex-1 bg-[#0A0A0A] overflow-y-auto">
      <div className="p-6 max-w-4xl mx-auto">
        <Card className="bg-[#1C2526] border-[#00FF88] p-6">
          <h2 className="text-2xl font-bold text-white mb-6">{t('compose')}</h2>
          
          <form onSubmit={handleSend} className="space-y-6">
            {/* To Field */}
            <div className="space-y-2">
              <Label htmlFor="to" className="text-white font-medium">
                {t('to')} *
              </Label>
              <Input
                id="to"
                type="email"
                placeholder="recipient@example.com"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="bg-[#0A0A0A] border-[#00B7EB] text-white placeholder:text-gray-400 focus:border-[#00FF88] transition-colors"
                required
              />
            </div>

            {/* Subject Field */}
            <div className="space-y-2">
              <Label htmlFor="subject" className="text-white font-medium">
                {t('subject')} *
              </Label>
              <Input
                id="subject"
                placeholder="Enter email subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="bg-[#0A0A0A] border-[#00B7EB] text-white placeholder:text-gray-400 focus:border-[#00FF88] transition-colors"
                required
              />
            </div>

            {/* Attachments */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-white font-medium">{t('attachFiles')}</Label>
                <Button
                  type="button"
                  onClick={handleFileAttachment}
                  variant="outline"
                  size="sm"
                  className="border-[#00B7EB] text-[#00B7EB] hover:bg-[#00B7EB] hover:text-black transition-colors"
                >
                  <Paperclip className="w-4 h-4 mr-2" />
                  Attach File
                </Button>
              </div>
              
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {attachments.map((attachment, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="border-[#00FF88] text-[#00FF88] pr-1"
                    >
                      <span className="mr-2">{attachment}</span>
                      <button
                        type="button"
                        onClick={() => removeAttachment(index)}
                        className="hover:bg-red-500 hover:text-white rounded-full p-1 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Body Field */}
            <div className="space-y-2">
              <Label htmlFor="body" className="text-white font-medium">
                {t('message')} *
              </Label>
              <Textarea
                id="body"
                placeholder="Write your email here..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={12}
                className="bg-[#0A0A0A] border-[#00B7EB] text-white placeholder:text-gray-400 focus:border-[#00FF88] transition-colors resize-none"
                required
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-[#00B7EB]">
              <div className="flex items-center space-x-3">
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-[#00FF88] to-[#00B7EB] text-black font-semibold hover:from-[#00B7EB] hover:to-[#00FF88] transition-all duration-300"
                  disabled={sending}
                >
                  {sending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin mr-2"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      {t('send')}
                    </>
                  )}
                </Button>
                
                <Button
                  type="button"
                  onClick={handleSaveDraft}
                  variant="outline"
                  className="border-[#00B7EB] text-[#00B7EB] hover:bg-[#00B7EB] hover:text-black transition-colors"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {t('saveDraft')}
                </Button>
              </div>

              <Button
                type="button"
                onClick={onCancel}
                variant="ghost"
                className="text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
              >
                {t('cancel')}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default ComposeEmail;