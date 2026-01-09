import React, { useState } from 'react';
import { FileText, RefreshCw, Calendar, TrendingUp, Download, Share2, Lock, FileSpreadsheet, FileType } from 'lucide-react';
import { analyzeTrendReport } from '../services/geminiService';
import { SocialPost, UserRole } from '../types';

interface TrendAnalysisProps {
  posts: SocialPost[];
  userRole?: UserRole;
}

type TimeRange = 'Weekly' | 'Monthly';

const TrendAnalysis: React.FC<TrendAnalysisProps> = ({ posts, userRole }) => {
  const [report, setReport] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState<TimeRange>('Weekly');
  const [lastGenerated, setLastGenerated] = useState<Date | null>(null);
  
  // Export State
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  // Custom Date Range State
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [useCustomRange, setUseCustomRange] = useState(false);

  const canGenerate = userRole === 'Admin' || userRole === 'Analyst';

  const generateReport = async () => {
    if (!canGenerate) return;
    setLoading(true);
    
    let rangeLabel = timeRange;
    if (useCustomRange && startDate && endDate) {
        rangeLabel = `Custom Range (${startDate} to ${endDate})`;
    }

    const result = await analyzeTrendReport(posts, rangeLabel);
    setReport(result);
    setLastGenerated(new Date());
    setLoading(false);
  };

  const handleDownloadReport = () => {
    if (!report) return;
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Epidemiological_Report_${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setIsExportMenuOpen(false);
  };

  const handleDownloadCSV = () => {
     if (!posts.length) return;
     const headers = ['id', 'platform', 'user', 'content', 'timestamp', 'location', 'sentiment', 'riskScore', 'isRelevant'];
     const csvContent = [
        headers.join(','),
        ...posts.map(p => [
            p.id,
            p.platform,
            p.user,
            `"${p.content.replace(/"/g, '""')}"`, // escape quotes
            p.timestamp,
            `"${p.location || ''}"`,
            p.sentiment,
            p.riskScore || 0,
            p.isRelevant
        ].join(','))
     ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Surveillance_Data_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setIsExportMenuOpen(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 h-full flex flex-col overflow-hidden" onClick={() => setIsExportMenuOpen(false)}>
      {/* Configuration Header */}
      <div className="p-6 border-b border-slate-100 bg-slate-50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                    <TrendingUp className="text-blue-600" size={20} />
                    Epidemiological Trend Analysis
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                    Generate AI-driven insights on disease patterns over time.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <div className="flex items-center gap-2">
                    {!useCustomRange ? (
                        <div className="bg-white p-1 rounded-lg border border-slate-200 flex">
                            <button 
                                onClick={() => setTimeRange('Weekly')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                    timeRange === 'Weekly' 
                                    ? 'bg-blue-600 text-white shadow-sm' 
                                    : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                Weekly
                            </button>
                            <button 
                                onClick={() => setTimeRange('Monthly')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                    timeRange === 'Monthly' 
                                    ? 'bg-blue-600 text-white shadow-sm' 
                                    : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                Monthly
                            </button>
                        </div>
                    ) : (
                        <div className="flex gap-2 items-center bg-white p-1 rounded-lg border border-slate-200">
                             <input 
                                type="date" 
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="text-xs border-none focus:ring-0 text-slate-600 bg-transparent"
                             />
                             <span className="text-slate-400">-</span>
                             <input 
                                type="date" 
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="text-xs border-none focus:ring-0 text-slate-600 bg-transparent"
                             />
                        </div>
                    )}
                    
                    <button 
                        onClick={() => setUseCustomRange(!useCustomRange)}
                        className={`p-2 rounded-lg border transition-colors ${useCustomRange ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'}`}
                        title="Toggle Custom Date Range"
                    >
                        <Calendar size={18} />
                    </button>
                </div>

                {canGenerate ? (
                    <button
                        onClick={generateReport}
                        disabled={loading}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all shadow-sm ${
                            loading 
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
                        }`}
                    >
                        {loading ? <RefreshCw className="animate-spin w-4 h-4" /> : <FileText className="w-4 h-4" />}
                        {loading ? 'Analyzing...' : 'Generate Report'}
                    </button>
                ) : (
                    <button
                        disabled
                        className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                        title="Viewers cannot generate new reports"
                    >
                        <Lock className="w-4 h-4" />
                        Generate Report
                    </button>
                )}
            </div>
        </div>
      </div>

      {/* Report Content Area */}
      <div className="flex-1 overflow-y-auto bg-white p-8">
        {!report ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-100 rounded-xl m-4">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                <Calendar className="w-10 h-10 text-slate-300" />
            </div>
            <h4 className="text-lg font-semibold text-slate-600 mb-2">No Report Generated</h4>
            <p className="text-sm max-w-md text-center mb-4">
                Select a time range (Weekly, Monthly, or Custom) above and click "Generate Report" to aggregate social media signals into a cohesive trend analysis.
            </p>
            {!canGenerate && (
                <div className="px-3 py-1 bg-amber-50 text-amber-700 text-xs rounded border border-amber-200">
                    Restricted: You do not have permission to generate reports.
                </div>
            )}
          </div>
        ) : (
          <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
             {/* Report Meta Header */}
             <div className="mb-8 pb-6 border-b border-slate-100 flex justify-between items-end">
                <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wide mb-2">
                        {useCustomRange ? 'Custom' : timeRange} Analysis
                    </span>
                    <h1 className="text-3xl font-bold text-slate-900">Disease Surveillance SitRep</h1>
                    <p className="text-slate-500 mt-2 flex items-center gap-2 text-sm">
                        Generated on {lastGenerated?.toLocaleString()} 
                        <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                        Source: {posts.length} Analyzed Posts
                    </p>
                </div>
                <div className="flex gap-2 relative">
                    <div className="relative">
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsExportMenuOpen(!isExportMenuOpen);
                            }}
                            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" 
                            title="Export Report"
                        >
                            <Download size={20} />
                        </button>
                        
                        {isExportMenuOpen && (
                            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 z-20 overflow-hidden animate-in fade-in zoom-in duration-100">
                                <div className="p-2 border-b border-slate-50 bg-slate-50/50">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">Export Options</span>
                                </div>
                                <button 
                                    onClick={handleDownloadReport}
                                    className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2 transition-colors"
                                >
                                    <FileType size={16} />
                                    Download Report (.md)
                                </button>
                                <button 
                                    onClick={handleDownloadCSV}
                                    className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2 transition-colors"
                                >
                                    <FileSpreadsheet size={16} />
                                    Export Raw Data (.csv)
                                </button>
                            </div>
                        )}
                    </div>
                    
                    <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" title="Share">
                        <Share2 size={20} />
                    </button>
                </div>
             </div>

             {/* Markdown Content Renderer */}
             <div className="prose prose-slate prose-headings:text-slate-800 prose-p:text-slate-600 prose-li:text-slate-600 max-w-none">
                {report.split('\n').map((line, i) => {
                    // Simple parser for standard markdown elements
                    if (line.startsWith('###')) return <h3 key={i} className="text-xl font-bold mt-8 mb-4">{line.replace('###', '')}</h3>;
                    if (line.startsWith('##')) return <h2 key={i} className="text-2xl font-bold mt-10 mb-6 pb-2 border-b border-slate-200">{line.replace('##', '')}</h2>;
                    if (line.startsWith('**')) return <strong key={i} className="block mt-4 mb-2">{line.replace(/\*\*/g, '')}</strong>;
                    if (line.trim().startsWith('-')) return <li key={i} className="ml-4 mb-2 list-disc">{line.replace('-', '')}</li>;
                    if (line.trim().startsWith('1.')) return <li key={i} className="ml-4 mb-2 list-decimal">{line.replace(/^\d+\./, '')}</li>;
                    if (line.trim() === '') return <br key={i} />;
                    return <p key={i} className="mb-4 leading-relaxed">{line}</p>;
                })}
             </div>

             {/* Disclaimer Footer */}
             <div className="mt-12 p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-500 text-center">
                <strong>Disclaimer:</strong> This report is automatically generated by AI based on unstructured social media data. 
                It serves as an early warning signal and should be cross-referenced with clinical laboratory data before official public health action.
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrendAnalysis;