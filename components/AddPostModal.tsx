import React, { useState } from 'react';
import { X as CloseIcon, MapPin, Send, MessageSquare, User, Globe } from 'lucide-react';
import { SocialPost } from '../types';

interface AddPostModalProps {
  onClose: () => void;
  onSubmit: (post: Partial<SocialPost>) => void;
  existingLocations?: string[];
}

const AddPostModal: React.FC<AddPostModalProps> = ({ onClose, onSubmit, existingLocations = [] }) => {
  const [formData, setFormData] = useState({
    platform: 'X',
    user: 'Analyst_Manual',
    location: '',
    content: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Basic validation
    if (!formData.content.trim()) return;

    onSubmit({
      platform: formData.platform as any,
      user: formData.user,
      location: formData.location || 'Unknown',
      content: formData.content,
      isRelevant: true, // Manual entries are assumed relevant
      sentiment: 'Neutral', // Default, can be improved with AI later
      timestamp: 'Just now'
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}>
      <div 
        className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <h3 className="font-bold text-slate-800">Add Manual Signal</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 bg-white hover:bg-slate-100 p-1.5 rounded-full transition-colors shadow-sm">
                <CloseIcon size={18} />
            </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
            
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">Platform</label>
                    <div className="relative">
                        <select
                            name="platform"
                            value={formData.platform}
                            onChange={handleChange}
                            className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none appearance-none bg-white"
                        >
                            <option value="X">X</option>
                            <option value="Facebook">Facebook</option>
                            <option value="Reddit">Reddit</option>
                            <option value="Instagram">Instagram</option>
                            <option value="LinkedIn">LinkedIn</option>
                            <option value="YouTube">YouTube</option>
                            <option value="Inshorts">Inshorts</option>
                            <option value="Way2News">Way2News</option>
                        </select>
                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">User Handle</label>
                    <div className="relative">
                        <input
                            type="text"
                            name="user"
                            value={formData.user}
                            onChange={handleChange}
                            className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                            placeholder="@username"
                        />
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    </div>
                </div>
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Location</label>
                <div className="relative group">
                    <input
                        type="text"
                        name="location"
                        value={formData.location}
                        onChange={handleChange}
                        list="city-suggestions"
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none group-hover:border-blue-300 transition-colors"
                        placeholder="e.g. New York, USA"
                    />
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-blue-500 transition-colors w-4 h-4" />
                    <datalist id="city-suggestions">
                        {existingLocations.slice(0, 50).map((loc, index) => (
                            <option key={index} value={loc} />
                        ))}
                    </datalist>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 ml-1">Manually specifying location aids in geographic clustering.</p>
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Post Content</label>
                <div className="relative">
                    <textarea
                        name="content"
                        value={formData.content}
                        onChange={handleChange}
                        rows={4}
                        className="w-full p-3 text-sm border border-slate-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none"
                        placeholder="Enter the social media post content here..."
                    />
                    <MessageSquare className="absolute right-3 bottom-3 text-slate-300 w-4 h-4" />
                </div>
            </div>

            <div className="pt-2">
                <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                    <Send size={16} />
                    Ingest Signal
                </button>
            </div>
        </form>
      </div>
    </div>
  );
};

export default AddPostModal;