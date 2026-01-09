import React from 'react';
import { SocialPost } from '../types';
import { X as CloseIcon, Facebook, MessageCircle, MapPin, Clock, Tag, AlertTriangle, CheckCircle, Smile, Frown, Meh, Instagram, Zap, Newspaper, Linkedin, Youtube } from 'lucide-react';

interface PostDetailModalProps {
  post: SocialPost | null;
  onClose: () => void;
}

const PostDetailModal: React.FC<PostDetailModalProps> = ({ post, onClose }) => {
  if (!post) return null;

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'X': return (
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-slate-900">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
      );
      case 'Facebook': return <Facebook className="text-blue-600 w-5 h-5" />;
      case 'Instagram': return <Instagram className="text-pink-500 w-5 h-5" />;
      case 'LinkedIn': return <Linkedin className="text-blue-700 w-5 h-5" />;
      case 'YouTube': return <Youtube className="text-red-600 w-5 h-5" />;
      case 'Inshorts': return <Zap className="text-orange-500 w-5 h-5" />;
      case 'Way2News': return <Newspaper className="text-emerald-600 w-5 h-5" />;
      default: return <MessageCircle className="text-orange-500 w-5 h-5" />;
    }
  };

  const getSentimentConfig = (sentiment?: string) => {
    switch(sentiment) {
        case 'Positive': return { icon: Smile, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' };
        case 'Negative': return { icon: Frown, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100' };
        default: return { icon: Meh, color: 'text-slate-500', bg: 'bg-slate-50', border: 'border-slate-200' };
    }
  };

  const sentimentConfig = getSentimentConfig(post.sentiment);
  const SentimentIcon = sentimentConfig.icon;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}>
      <div 
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden transform transition-all scale-100 opacity-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl bg-white border border-slate-200 shadow-sm`}>
              {getPlatformIcon(post.platform)}
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg leading-tight">{post.user}</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5 uppercase tracking-wide">{post.platform} Post</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="max-h-[80vh] overflow-y-auto">
            <div className="p-6">
            {/* Post Content */}
            <div className="mb-8">
                <div className="text-xl text-slate-800 leading-relaxed font-serif relative pl-4 border-l-4 border-slate-200 italic">
                    "{post.content}"
                </div>
            </div>

            {/* Meta Grid */}
            <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center gap-3">
                    <div className="p-2 bg-white rounded-full text-slate-400 border border-slate-100">
                        <Clock size={16} />
                    </div>
                    <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Posted</p>
                        <p className="text-sm font-medium text-slate-700">{post.timestamp}</p>
                    </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center gap-3">
                    <div className="p-2 bg-white rounded-full text-slate-400 border border-slate-100">
                        <MapPin size={16} />
                    </div>
                    <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Location</p>
                        <p className="text-sm font-medium text-slate-700">{post.location || 'Unknown'}</p>
                    </div>
                </div>
            </div>

            {/* Analysis Section */}
            <div className="border-t border-slate-100 pt-6">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <div className="w-1 h-1 rounded-full bg-indigo-500"></div>
                AI Analysis Results
                </h4>
                
                <div className="space-y-4">
                {/* Sentiment & Relevance Row */}
                <div className="flex gap-4">
                    <div className="flex-1">
                        <div className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border ${sentimentConfig.bg} ${sentimentConfig.border} ${sentimentConfig.color}`}>
                            <SentimentIcon size={24} />
                            <div className="text-center">
                                <span className="text-xs font-semibold uppercase opacity-70 block">Sentiment</span>
                                <span className="font-bold">{post.sentiment || 'Neutral'}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex-1">
                        <div className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border ${
                        post.isRelevant 
                            ? 'bg-amber-50 border-amber-100 text-amber-700' 
                            : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}>
                        {post.isRelevant ? <AlertTriangle size={24} /> : <CheckCircle size={24} />}
                        <div className="text-center">
                            <span className="text-xs font-semibold uppercase opacity-70 block">Relevance</span>
                            <span className="font-bold">{post.isRelevant ? 'Relevant' : 'Ignored'}</span>
                        </div>
                        </div>
                    </div>
                </div>

                {/* Risk Score */}
                {post.riskScore !== undefined && (
                   <div className="p-4 rounded-xl border border-slate-100 bg-slate-50">
                        <div className="flex justify-between items-end mb-2">
                             <span className="text-xs font-semibold uppercase text-slate-500">Risk Assessment</span>
                             <span className={`text-lg font-bold ${post.riskScore > 75 ? 'text-red-600' : post.riskScore > 40 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                {post.riskScore}/100
                             </span>
                        </div>
                        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                             <div 
                                className={`h-full rounded-full transition-all duration-500 ${post.riskScore > 75 ? 'bg-red-500' : post.riskScore > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                style={{ width: `${post.riskScore}%` }}
                             />
                        </div>
                   </div>
                )}

                {/* Keywords */}
                <div>
                    <span className="text-xs font-medium text-slate-500 block mb-3 ml-1">Detected Keywords & Topics</span>
                    <div className="flex flex-wrap gap-2">
                    {post.detectedKeywords && post.detectedKeywords.length > 0 ? (
                        post.detectedKeywords.map((k, i) => (
                        <span key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium border border-blue-100 shadow-sm">
                            <Tag size={14} /> {k}
                        </span>
                        ))
                    ) : (
                        <span className="text-sm text-slate-400 italic px-2">No specific keywords detected by the model.</span>
                    )}
                    </div>
                </div>
                </div>
            </div>
            </div>
        </div>
        
        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
            <button 
                onClick={onClose}
                className="px-5 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 font-medium text-sm hover:bg-slate-50 hover:text-slate-900 transition-all shadow-sm"
            >
                Close Details
            </button>
        </div>
      </div>
    </div>
  );
};

export default PostDetailModal;