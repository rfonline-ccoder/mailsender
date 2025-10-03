import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Send, Save, Paperclip, X, Upload } from 'lucide-react';
import { useEmail } from '../contexts/EmailContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../hooks/use-toast';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const ComposeEmail = ({ onCancel, replyTo = null }) => {
  const [to, setTo] = useState(replyTo?.from_email || '');
  const [subject, setSubject] = useState(replyTo ? `Re: ${replyTo.subject}` : '');
  const [body, setBody] = useState(replyTo ? `\n\n--- Original Message ---\nFrom: ${replyTo.from_name} <${replyTo.from_email}>\nDate: ${new Date(replyTo.created_at).toLocaleString()}\nSubject: ${replyTo.subject}\n\n${replyTo.body}` : '');
  const [attachments, setAttachments] = useState([]);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const { sendEmail, saveDraft } = useEmail();
  const { t } = useLanguage();
  const { toast } = useToast();

  const handleSend = async (e) => {
    e.preventDefault();
    
    if (!to || !subject || !body) {
      setError("Please fill in all required fields");
      return;
    }

    setSending(true);
    setError('');
    
    const result = await sendEmail({ 
      to, 
      subject, 
      body, 
      attachments: attachments.map(att => att.filename) 
    });
    
    if (result.success) {
      toast({
        title: "Success",
        description: "Email sent successfully!"
      });
      onCancel();
    } else {
      setError(result.error);
    }
    
    setSending(false);
  };

  const handleSaveDraft = async () => {
    if (!to && !subject && !body) {
      toast({
        title: "Nothing to save",
        description: "Please write something before saving draft"
      });
      return;
    }

    const result = await saveDraft({ 
      to, 
      subject, 
      body, 
      attachments: attachments.map(att => att.filename) 
    });
    
    if (result.success) {
      toast({
        title: "Success",
        description: "Draft saved successfully!"
      });
      onCancel();
    } else {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive"
      });
    }
  };

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files);
    
    if (files.length === 0) return;
    
    setUploading(true);
    
    try {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });

      const response = await axios.post(`${BACKEND_URL}/api/files/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const uploadedFiles = response.data.files;
      setAttachments(prev => [...prev, ...uploadedFiles]);
      
      toast({
        title: "Success",
        description: `${uploadedFiles.length} file(s) uploaded successfully`
      });
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Failed to upload files';
      toast({
        title: "Upload Error",
        description: errorMsg,
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = async (index) => {
    const attachment = attachments[index];
    
    try {
      await axios.delete(`${BACKEND_URL}/api/files/delete/${attachment.filename}`);
      setAttachments(prev => prev.filter((_, i) => i !== index));
      
      toast({
        title: "File removed",
        description: `${attachment.original_name} removed successfully`
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to remove file",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="flex-1 bg-[#0A0A0A] overflow-y-auto">
      <div className="p-6 max-w-4xl mx-auto">
        <Card className="bg-[#1C2526] border-[#00FF88] p-6">
          <h2 className="text-2xl font-bold text-white mb-6">
            {replyTo ? `${t('reply')}: ${replyTo.subject}` : t('compose')}
          </h2>
          
          {error && (
            <Alert className="mb-4 border-red-500 bg-red-500/10">
              <AlertDescription className="text-red-400">{error}</AlertDescription>
            </Alert>
          )}
          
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
                <div className="flex items-center space-x-2">
                  <input
                    type="file"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                    disabled={uploading}
                  />
                  <Button
                    type="button"
                    onClick={() => document.getElementById('file-upload').click()}
                    variant="outline"
                    size="sm"
                    className="border-[#00B7EB] text-[#00B7EB] hover:bg-[#00B7EB] hover:text-black transition-colors"
                    disabled={uploading}
                  >
                    {uploading ? (
                      <div className="flex items-center space-x-1">
                        <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        <span>Uploading...</span>
                      </div>
                    ) : (
                      <>
                        <Paperclip className="w-4 h-4 mr-2" />
                        Attach Files
                      </>
                    )}
                  </Button>
                </div>
              </div>
              
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {attachments.map((attachment, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="border-[#00FF88] text-[#00FF88] pr-1 flex items-center"
                    >
                      <span className="mr-2 truncate max-w-32">{attachment.original_name}</span>
                      <button
                        type="button"
                        onClick={() => removeAttachment(index)}
                        className="hover:bg-red-500 hover:text-white rounded-full p-1 transition-colors ml-1"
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
                  disabled={sending || uploading}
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
                  disabled={sending || uploading}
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