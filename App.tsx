import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import StatCard from './components/StatCard';
import LiveFeed from './components/LiveFeed';
import Analytics from './components/Analytics';
import TrendAnalysis from './components/TrendAnalysis';
import LoginPage from './components/LoginPage';
import ChatBot from './components/ChatBot';
import SystemConfig from './components/SystemConfig';
import { MOCK_POSTS } from './constants';
import { SocialPost, User } from './types';
import { Activity, Users, AlertTriangle, Database, Search, Lock } from 'lucide-react';
import { simulateIncomingPost } from './services/geminiService';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [posts, setPosts] = useState<SocialPost[]>(MOCK_POSTS);
  const [isSimulating, setIsSimulating] = useState(false);

  // Simulation effect to add posts periodically
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    if (isSimulating && isAuthenticated) {
        interval = setInterval(async () => {
            // Fetch a simulated post from Gemini or Fallback
            const newPost = await simulateIncomingPost();
            setPosts(prev => [newPost, ...prev].slice(0, 5000)); // Keep last 5000 posts for virtualization demo
        }, 3000); // New post every 3 seconds
    }

    return () => {
        if (interval) clearInterval(interval);
    };
  }, [isSimulating, isAuthenticated]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsSimulating(false);
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  const handleClearPosts = () => {
    setPosts([]);
  };

  const handleUpdatePost = (postId: string, updates: Partial<SocialPost>) => {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, ...updates } : p));
  };

  const handleAddPost = async (manualPost?: Partial<SocialPost>) => {
    if (manualPost) {
        // Manual Entry
        const newPost: SocialPost = {
            id: Math.random().toString(36).substring(7),
            platform: manualPost.platform || 'X',
            user: manualPost.user || 'System Operator',
            content: manualPost.content || 'No content provided',
            timestamp: 'Just now',
            location: manualPost.location || 'Unknown',
            coordinates: { lat: 0, lng: 0 }, // Default, geolocation would require external service
            isRelevant: true,
            sentiment: 'Neutral',
            detectedKeywords: [],
            riskScore: 0, // Will be calculated dynamically in LiveFeed
            ...manualPost
        };
        setPosts(prev => [newPost, ...prev]);
    } else {
        // Simulation
        const newPost = await simulateIncomingPost();
        setPosts(prev => [newPost, ...prev]);
    }
  };

  const renderContent = () => {
    const relevantCount = posts.filter(p => p.isRelevant).length;
    const canControlSimulation = currentUser?.role === 'Admin' || currentUser?.role === 'Analyst';
    
    switch (currentView) {
      case 'dashboard':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                title="Total Posts Analyzed" 
                value={posts.length + 1420} 
                icon={Database} 
                color="text-blue-600"
                change="+12%"
                isPositive={true}
              />
              <StatCard 
                title="Potential Outbreaks" 
                value="2" 
                icon={AlertTriangle} 
                color="text-red-500"
                change="+1"
                isPositive={false}
              />
              <StatCard 
                title="Active Mentions" 
                value={relevantCount + 89} 
                icon={Activity} 
                color="text-orange-500" 
                change="+5%"
                isPositive={false}
              />
              <StatCard 
                title="Population Covered" 
                value="1.2M" 
                icon={Users} 
                color="text-emerald-500" 
              />
            </div>

            {/* Main Content Grid - Adjusted height to allow Analytics to wrap if needed */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Analytics posts={posts} />
              </div>
              <div className="lg:col-span-1 h-[600px]">
                <LiveFeed 
                  posts={posts} 
                  userRole={currentUser?.role}
                  onClearPosts={handleClearPosts}
                  onAddPost={handleAddPost}
                  onUpdatePost={handleUpdatePost}
                />
              </div>
            </div>
          </div>
        );
      case 'surveillance':
        return (
            <div className="h-[calc(100vh-8rem)] flex flex-col gap-4">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">Real-time Data Ingestion</h2>
                        <p className="text-sm text-slate-500">Monitoring X (Twitter), Reddit, and Facebook APIs via SNScrape</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400">
                            {posts.length} posts in memory
                        </span>
                        
                        {canControlSimulation ? (
                            <button 
                                onClick={() => setIsSimulating(!isSimulating)}
                                className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${isSimulating ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-green-600 text-white hover:bg-green-700'}`}
                            >
                                {isSimulating ? 'Stop Simulation' : 'Start Simulation'}
                            </button>
                        ) : (
                             <button 
                                disabled
                                className="px-4 py-2 rounded-lg font-medium text-sm bg-slate-100 text-slate-400 cursor-not-allowed flex items-center gap-2"
                                title="Viewers cannot control simulation"
                            >
                                <Lock size={14} /> Simulation Locked
                            </button>
                        )}
                    </div>
                </div>
                <div className="flex-1">
                    <LiveFeed 
                        posts={posts} 
                        userRole={currentUser?.role} 
                        onClearPosts={handleClearPosts}
                        onAddPost={handleAddPost}
                        onUpdatePost={handleUpdatePost}
                    />
                </div>
            </div>
        );
      case 'analytics':
        return (
            <div className="h-[calc(100vh-8rem)]">
                 <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-6">
                    <h2 className="text-xl font-bold text-slate-800 mb-2">Algorithm Performance Analysis</h2>
                    <p className="text-slate-600">Comparison of Machine Learning Classifiers (Naïve Bayes vs SVM vs Random Forest) based on study data.</p>
                 </div>
                 <div className="h-[600px]">
                    <Analytics posts={posts} />
                 </div>
            </div>
        );
      case 'reports':
        return (
            <div className="h-[calc(100vh-8rem)]">
                <TrendAnalysis posts={posts} userRole={currentUser?.role} />
            </div>
        );
      case 'settings':
        return (
            <div className="h-[calc(100vh-8rem)]">
                <SystemConfig />
            </div>
        );
      default:
        return <div>Select a view</div>;
    }
  };

  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      <Sidebar 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        onLogout={handleLogout} 
        user={currentUser}
      />
      
      <main className="flex-1 ml-64 p-8 overflow-y-auto h-screen relative">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {currentView === 'dashboard' && 'Operations Dashboard'}
              {currentView === 'surveillance' && 'Live Surveillance'}
              {currentView === 'analytics' && 'Analytics & Models'}
              {currentView === 'reports' && 'Generated Reports'}
              {currentView === 'settings' && 'System Configuration'}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-4">
             <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                    type="text" 
                    placeholder="Search keywords..." 
                    className="pl-10 pr-4 py-2 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                />
             </div>
             <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
                <div className="text-right hidden md:block">
                    <p className="text-sm font-medium text-slate-700">{currentUser?.name}</p>
                    <p className="text-xs text-slate-500">{currentUser?.email}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm overflow-hidden">
                    <img src={currentUser?.avatar || "https://picsum.photos/100/100"} alt="User" className="w-full h-full object-cover" />
                </div>
             </div>
          </div>
        </header>
        
        {renderContent()}

        {/* Floating Chatbot Widget */}
        <ChatBot />
      </main>
    </div>
  );
};

export default App;