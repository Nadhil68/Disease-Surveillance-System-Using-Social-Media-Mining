import React, { useState } from 'react';
import { FileText, RefreshCw, AlertCircle, Cpu } from 'lucide-react';
import { analyzeTrendReport } from '../services/geminiService';
import { SocialPost } from '../types';

interface AIReportProps {
  posts: SocialPost[];
}

const AIReport: React.FC<AIReportProps> = ({ posts }) => {
  const [report, setReport] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    const result = await analyzeTrendReport(posts, "24 Hours");
    setReport(result);
    setLoading(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 h-full flex flex-col">
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50/50">
        <div>
            <h3 className="font-bold text-indigo-900 flex items-center gap-2">
                <Cpu size={18} className="text-indigo-600" />
                AI Outbreak Analysis
            </h3>
            <p className="text-xs text-indigo-600/70 mt-1">Powered by Google Gemini 2.5 Flash</p>
        </div>
        <button
          onClick={generateReport}
          disabled={loading}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            loading 
              ? 'bg-indigo-100 text-indigo-400 cursor-not-allowed' 
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg'
          }`}
        >
          {loading ? <RefreshCw className="animate-spin w-4 h-4" /> : <FileText className="w-4 h-4" />}
          {loading ? 'Analyzing Data...' : 'Generate SitRep'}
        </button>
      </div>
      
      <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50">
        {!report ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-sm">Click "Generate SitRep" to analyze current social media signals.</p>
          </div>
        ) : (
          <div className="prose prose-sm prose-indigo max-w-none">
             {/* Simple markdown-ish rendering */}
            {report.split('\n').map((line, i) => {
                if (line.startsWith('###')) return <h3 key={i} className="text-lg font-bold text-slate-800 mt-4 mb-2">{line.replace('###', '')}</h3>;
                if (line.startsWith('**')) return <strong key={i} className="block mt-2 text-slate-900">{line.replace(/\*\*/g, '')}</strong>;
                if (line.startsWith('-')) return <li key={i} className="ml-4 text-slate-600">{line.replace('-', '')}</li>;
                return <p key={i} className="text-slate-600 mb-2 leading-relaxed">{line}</p>;
            })}
          </div>
        )}
      </div>
      
      <div className="p-3 bg-yellow-50 border-t border-yellow-100 flex items-start gap-2 text-xs text-yellow-800">
        <AlertCircle size={14} className="mt-0.5 shrink-0" />
        <p>This report is AI-generated based on unverified social media data. Verify with clinical data before taking public health actions.</p>
      </div>
    </div>
  );
};

export default AIReport;