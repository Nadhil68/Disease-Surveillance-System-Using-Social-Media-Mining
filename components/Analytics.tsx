import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { CHART_COLORS } from '../constants';
import { SocialPost } from '../types';

interface AnalyticsProps {
  posts: SocialPost[];
}

const Analytics: React.FC<AnalyticsProps> = ({ posts }) => {
  
  // Helper to parse "X mins ago" into a comparable number (minutes)
  const parseMinutesAgo = (str: string) => {
    if (str === 'Just now') return 0;
    const match = str.match(/(\d+)\s+mins?\s+ago/);
    if (match) return parseInt(match[1]);
    const hourMatch = str.match(/(\d+)\s+hours?\s+ago/);
    if (hourMatch) return parseInt(hourMatch[1]) * 60;
    return 999; // Older
  };

  // Calculate Symptom Trends dynamically from Live Posts
  const symptomTrendData = useMemo(() => {
    // Define time buckets for the x-axis
    const buckets = [
        { label: '60m ago', min: 46, max: 999 },
        { label: '45m ago', min: 31, max: 45 },
        { label: '30m ago', min: 16, max: 30 },
        { label: '15m ago', min: 6, max: 15 },
        { label: '5m ago', min: 3, max: 5 },
        { label: 'Now', min: 0, max: 2 },
    ];

    // Initialize data structure
    const data = buckets.map(b => ({
        time: b.label,
        flu: 0,     // fever, flu, cough, chills
        viral: 0,   // viral, fatigue, headache, body pain
        dengue: 0,  // dengue, rash, mosquito, joint pain
    }));

    posts.forEach(post => {
        const minutesAgo = parseMinutesAgo(post.timestamp);
        
        // Find the correct bucket
        const bucketIndex = buckets.findIndex(b => minutesAgo >= b.min && minutesAgo <= b.max);
        
        if (bucketIndex !== -1) {
            // Check content for specific symptom keywords
            const text = (post.content + ' ' + (post.detectedKeywords?.join(' ') || '')).toLowerCase();
            
            // Heuristic Keyword Matching
            if (text.includes('flu') || text.includes('fever') || text.includes('cough') || text.includes('chill')) {
                data[bucketIndex].flu += 1;
            }
            if (text.includes('viral') || text.includes('fatigue') || text.includes('headache') || text.includes('weak')) {
                data[bucketIndex].viral += 1;
            }
            if (text.includes('dengue') || text.includes('rash') || text.includes('mosquito') || text.includes('joint')) {
                data[bucketIndex].dengue += 1;
            }
        }
    });

    // Return reversed so "Now" is on the right
    return data.reverse();
  }, [posts]);

  // Calculate Sentiment Distribution from Live Posts
  const sentimentData = useMemo(() => {
    const counts = { Positive: 0, Negative: 0, Neutral: 0 };
    let total = 0;
    
    posts.forEach(post => {
        const sentiment = post.sentiment || 'Neutral';
        if (sentiment in counts) {
            counts[sentiment as keyof typeof counts]++;
            total++;
        }
    });

    if (total === 0) return [];

    return [
        { name: 'Positive', value: counts.Positive, color: '#10b981' }, // emerald-500
        { name: 'Negative', value: counts.Negative, color: '#ef4444' }, // red-500
        { name: 'Neutral', value: counts.Neutral, color: '#94a3b8' },  // slate-400
    ].filter(item => item.value > 0);
  }, [posts]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
      {/* 1. Sentiment Distribution */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col min-h-[350px]">
        <div className="mb-4">
            <h3 className="font-bold text-slate-800">Public Sentiment</h3>
            <p className="text-sm text-slate-500">Distribution of analyzed posts</p>
        </div>
        <div className="flex-1 relative">
            {sentimentData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={sentimentData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                        >
                            {sentimentData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} stroke={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip 
                             contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                        />
                        <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                </ResponsiveContainer>
            ) : (
                <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                    No data available
                </div>
            )}
            {/* Center Text Overlay */}
            {sentimentData.length > 0 && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-[60%] text-center pointer-events-none">
                    <span className="text-2xl font-bold text-slate-800">{posts.length}</span>
                    <span className="block text-[10px] text-slate-400 uppercase tracking-wider">Total</span>
                </div>
            )}
        </div>
      </div>

      {/* 2. Outbreak Detection Trend (Live Area Chart) */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col min-h-[350px]">
        <div className="mb-4">
            <h3 className="font-bold text-slate-800">Live Symptom Trends</h3>
            <p className="text-sm text-slate-500">Real-time keyword frequency (Last 60 mins)</p>
        </div>
        <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
            <AreaChart
                data={symptomTrendData}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
                <defs>
                    <linearGradient id="colorFlu" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.danger} stopOpacity={0.2}/>
                        <stop offset="95%" stopColor={CHART_COLORS.danger} stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorDengue" x1="0" y1="0" x2="0" y2="1">
                         <stop offset="5%" stopColor={CHART_COLORS.accent} stopOpacity={0.2}/>
                         <stop offset="95%" stopColor={CHART_COLORS.accent} stopOpacity={0}/>
                    </linearGradient>
                </defs>
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} allowDecimals={false} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                
                <Area type="monotone" dataKey="flu" name="Flu/Fever" stroke={CHART_COLORS.danger} fillOpacity={1} fill="url(#colorFlu)" strokeWidth={2} />
                <Area type="monotone" dataKey="dengue" name="Dengue/Rash" stroke={CHART_COLORS.accent} fillOpacity={1} fill="url(#colorDengue)" strokeWidth={2} />
                <Area type="monotone" dataKey="viral" name="Viral/Fatigue" stroke={CHART_COLORS.primary} fillOpacity={0.1} fill={CHART_COLORS.primary} strokeWidth={2} strokeDasharray="4 4" />
                
                <Legend iconType="circle" wrapperStyle={{fontSize: '12px', paddingTop: '10px'}}/>
            </AreaChart>
            </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Analytics;