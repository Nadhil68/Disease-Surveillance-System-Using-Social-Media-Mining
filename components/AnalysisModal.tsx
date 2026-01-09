import React from 'react';
import { X, Sparkles } from 'lucide-react';

interface AnalysisModalProps {
  content: string | null;
  onClose: () => void;
  isLoading: boolean;
}

const AnalysisModal: React.FC<AnalysisModalProps> = ({ content, onClose, isLoading }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}>
      <div 
        className="bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[85vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <Sparkles size={18} className="text-indigo-600" />
                Quick Feed Analysis
            </h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 bg-white hover:bg-slate-100 p-1.5 rounded-full transition-colors shadow-sm">
                <X size={18} />
            </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar">
            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                    <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                    <p className="font-medium text-slate-600">Generating AI insights from current feed view...</p>
                </div>
            ) : content ? (
                <div className="prose prose-sm prose-slate max-w-none">
                     {content.split('\n').map((line, i) => {
                        if (line.startsWith('###')) return <h3 key={i} className="text-lg font-bold text-slate-800 mt-4 mb-2">{line.replace('###', '')}</h3>;
                        if (line.startsWith('**')) return <strong key={i} className="block mt-2 text-slate-900">{line.replace(/\*\*/g, '')}</strong>;
                        if (line.trim().startsWith('-')) return <li key={i} className="ml-4 text-slate-600 list-disc">{line.replace('-', '')}</li>;
                         if (line.trim().startsWith('1.')) return <li key={i} className="ml-4 text-slate-600 list-decimal">{line.replace(/^\d+\./, '')}</li>;
                        return <p key={i} className="text-slate-600 mb-2 leading-relaxed">{line}</p>;
                    })}
                </div>
            ) : (
                <div className="text-center py-8 text-slate-400">
                    No analysis available.
                </div>
            )}
        </div>
        
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
            <button 
                onClick={onClose}
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm"
            >
                Close
            </button>
        </div>
      </div>
    </div>
  );
};

export default AnalysisModal;