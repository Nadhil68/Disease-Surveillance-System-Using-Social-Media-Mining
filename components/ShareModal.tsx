import React, { useState } from 'react';
import { SocialPost } from '../types';
import { X, Link, Mail, Check, Copy } from 'lucide-react';

interface ShareModalProps {
  post: SocialPost | null;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ post, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!post) return null;

  const shareUrl = `https://episocial-surveillance.org/post/${post.id}`;
  const shareText = `Check out this ${post.platform} post on the Disease Surveillance System:\n\n"${post.content}"`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEmail = () => {
    const subject = `Disease Surveillance Alert: Post by ${post.user}`;
    const body = encodeURIComponent(`${shareText}\n\nLink: ${shareUrl}`);
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${body}`;
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}>
      <div
        className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800">Share Signal</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-full transition-colors">
                <X size={18} />
            </button>
        </div>

        <div className="p-6 space-y-4">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-sm text-slate-600 italic">
                "{post.content.length > 100 ? post.content.substring(0, 100) + '...' : post.content}"
            </div>

            <button
                onClick={handleCopy}
                className="w-full flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all group"
            >
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-100 rounded-full group-hover:bg-blue-100 text-slate-500 group-hover:text-blue-600 transition-colors">
                        <Link size={18} />
                    </div>
                    <div className="text-left">
                        <p className="font-semibold text-slate-700 text-sm">Copy Link</p>
                        <p className="text-xs text-slate-400">Copy direct URL to clipboard</p>
                    </div>
                </div>
                {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} className="text-slate-300 group-hover:text-blue-400" />}
            </button>

            <button
                onClick={handleEmail}
                className="w-full flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all group"
            >
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-100 rounded-full group-hover:bg-blue-100 text-slate-500 group-hover:text-blue-600 transition-colors">
                        <Mail size={18} />
                    </div>
                    <div className="text-left">
                        <p className="font-semibold text-slate-700 text-sm">Send via Email</p>
                        <p className="text-xs text-slate-400">Draft a new email</p>
                    </div>
                </div>
            </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;