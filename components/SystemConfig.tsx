import React, { useState } from 'react';
import { Save, Server, Shield, Database, Bell, Activity, ToggleLeft, ToggleRight, Settings, Plus, X, AlertTriangle, Sliders } from 'lucide-react';

const SystemConfig: React.FC = () => {
  // General Settings
  const [retention, setRetention] = useState(30);
  const [apiLimit, setApiLimit] = useState(5000);
  
  // Data Sources
  const [sources, setSources] = useState({
    x: true,
    reddit: true,
    facebook: false,
    instagram: true,
    linkedin: false,
    youtube: false
  });

  // Watchlist Settings
  const [watchlist, setWatchlist] = useState(['Dengue', 'Malaria', 'Covid-19', 'Flu', 'Ebola']);
  const [newKeyword, setNewKeyword] = useState('');

  // Risk Model Settings
  const [riskThreshold, setRiskThreshold] = useState(75);
  const [modelSensitivity, setModelSensitivity] = useState('Balanced');

  const handleSave = () => {
    // Mock save functionality
    alert("System configuration updated successfully. New parameters will be applied to the next data ingestion cycle.");
  };

  const toggleSource = (source: keyof typeof sources) => {
    setSources(prev => ({ ...prev, [source]: !prev[source] }));
  };

  const addKeyword = () => {
    if (newKeyword && !watchlist.includes(newKeyword)) {
        setWatchlist([...watchlist, newKeyword]);
        setNewKeyword('');
    }
  };

  const removeKeyword = (keyword: string) => {
    setWatchlist(watchlist.filter(k => k !== keyword));
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
        <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Settings className="text-slate-600" size={20} /> System Configuration
            </h3>
            <p className="text-sm text-slate-500">Manage surveillance parameters, risk models, and data sources.</p>
        </div>
        <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
            <Save size={16} /> Save Changes
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
        <div className="max-w-5xl mx-auto space-y-8">
            
            {/* 1. Disease Watchlist */}
            <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h4 className="flex items-center gap-2 font-bold text-slate-800 mb-4 pb-2 border-b border-slate-100">
                    <Activity size={18} className="text-red-500"/> Disease Watchlist
                </h4>
                <div className="mb-4">
                    <p className="text-sm text-slate-600 mb-3">
                        Define high-priority pathogens or symptoms. The system will prioritize posts containing these keywords during risk assessment.
                    </p>
                    <div className="flex gap-2 mb-4">
                        <input 
                            type="text" 
                            value={newKeyword}
                            onChange={(e) => setNewKeyword(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && addKeyword()}
                            placeholder="Add new pathogen (e.g. Zika)"
                            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none"
                        />
                        <button 
                            onClick={addKeyword}
                            className="px-4 py-2 bg-slate-100 text-slate-600 font-medium rounded-lg hover:bg-slate-200 transition-colors flex items-center gap-1"
                        >
                            <Plus size={16} /> Add
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {watchlist.map(word => (
                            <span key={word} className="px-3 py-1 bg-red-50 text-red-700 rounded-full text-sm font-medium border border-red-100 flex items-center gap-2">
                                {word}
                                <button onClick={() => removeKeyword(word)} className="hover:text-red-900"><X size={14}/></button>
                            </span>
                        ))}
                    </div>
                </div>
            </section>

            {/* 2. Risk Model Calibration */}
            <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h4 className="flex items-center gap-2 font-bold text-slate-800 mb-4 pb-2 border-b border-slate-100">
                    <Sliders size={18} className="text-amber-500"/> Risk Model Calibration
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Critical Threshold */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Critical Risk Threshold</label>
                        <div className="flex items-center gap-4 mb-2">
                            <input 
                                type="range" 
                                min="50" 
                                max="95" 
                                step="5"
                                value={riskThreshold}
                                onChange={(e) => setRiskThreshold(parseInt(e.target.value))}
                                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
                            />
                            <span className="font-bold text-amber-600 w-12 text-right">{riskThreshold}</span>
                        </div>
                        <p className="text-xs text-slate-400">
                            Posts with a calculated risk score above <strong>{riskThreshold}</strong> will trigger an immediate "Critical Alert" notification to dashboard operators.
                        </p>
                    </div>

                    {/* Sensitivity */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Model Sensitivity Strategy</label>
                        <select 
                            value={modelSensitivity}
                            onChange={(e) => setModelSensitivity(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none bg-white"
                        >
                            <option value="High Recall">High Recall (Catch all potential threats)</option>
                            <option value="Balanced">Balanced (Recommended)</option>
                            <option value="High Precision">High Precision (Minimize false alarms)</option>
                        </select>
                        <div className="mt-2 flex items-start gap-2 text-xs text-slate-500 bg-slate-50 p-2 rounded">
                            <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                            {modelSensitivity === 'High Recall' 
                                ? "Warning: High Recall may result in more noise/irrelevant posts being flagged."
                                : modelSensitivity === 'High Precision'
                                ? "Warning: High Precision might miss subtle early warning signals."
                                : "Balanced mode optimizes F1-score for standard surveillance."}
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Data Sources */}
            <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h4 className="flex items-center gap-2 font-bold text-slate-800 mb-4 pb-2 border-b border-slate-100">
                    <Server size={18} className="text-blue-500"/> Data Ingestion Sources
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {Object.entries(sources).map(([key, active]) => (
                        <button
                            key={key}
                            onClick={() => toggleSource(key as keyof typeof sources)}
                            className={`flex items-center justify-between p-4 rounded-lg border transition-all ${
                                active 
                                ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-sm' 
                                : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
                            }`}
                        >
                            <span className="capitalize font-medium">{key}</span>
                            {active ? <ToggleRight className="text-blue-600" size={24} /> : <ToggleLeft className="text-slate-300" size={24} />}
                        </button>
                    ))}
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Max Daily API Requests (Quota)</label>
                    <div className="flex items-center gap-4">
                        <input 
                            type="number" 
                            value={apiLimit}
                            onChange={(e) => setApiLimit(parseInt(e.target.value))}
                            step="1000"
                            className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none"
                        />
                        <span className="text-sm text-slate-500">requests/day</span>
                    </div>
                </div>
            </section>

            {/* 4. Data Retention */}
            <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h4 className="flex items-center gap-2 font-bold text-slate-800 mb-4 pb-2 border-b border-slate-100">
                    <Database size={18} className="text-emerald-500"/> Storage & Privacy
                </h4>
                <div className="flex items-center gap-4">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-slate-700 mb-1">Raw Data Retention Policy</label>
                        <p className="text-xs text-slate-400 mb-2">Period before PII (Personally Identifiable Information) is scrubbed.</p>
                        <div className="flex items-center gap-2">
                             <select 
                                value={retention}
                                onChange={(e) => setRetention(parseInt(e.target.value))}
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                             >
                                <option value={7}>7 Days</option>
                                <option value={30}>30 Days</option>
                                <option value={90}>90 Days</option>
                                <option value={365}>1 Year</option>
                             </select>
                        </div>
                    </div>
                    <div className="flex-1 p-4 bg-emerald-50 rounded-lg border border-emerald-100">
                        <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm mb-1">
                            <Shield size={16} /> Compliance Status
                        </div>
                        <p className="text-xs text-emerald-600">
                            System is currently <strong>HIPAA</strong> and <strong>GDPR</strong> compliant based on current anonymization settings.
                        </p>
                    </div>
                </div>
            </section>
        </div>
      </div>
    </div>
  );
};

export default SystemConfig;