import React, { useState, useRef, useMemo, useEffect } from 'react';
import { SocialPost, UserRole } from '../types';
import { Facebook, MessageCircle, Share2, ChevronDown, ChevronUp, Maximize2, Search, X as CloseIcon, SlidersHorizontal, Clock, Plus, Trash2, List, Map, Settings, Layers, Instagram, Zap, Newspaper, Smile, Frown, Meh, AlertTriangle, Sparkles, Linkedin, Youtube, MapPin } from 'lucide-react';
import PostDetailModal from './PostDetailModal';
import GeoHeatmap from './GeoHeatmap';
import ShareModal from './ShareModal';
import AddPostModal from './AddPostModal';
import AnalysisModal from './AnalysisModal';
import { refinePostAnalysis, analyzeTrendReport } from '../services/geminiService';

interface LiveFeedProps {
  posts: SocialPost[];
  userRole?: UserRole;
  onClearPosts: () => void;
  onAddPost: (post?: Partial<SocialPost>) => void;
  onUpdatePost?: (postId: string, updates: Partial<SocialPost>) => void;
}

const ROW_HEIGHT = 100; // Fixed height for virtualization efficiency
const BUFFER_ITEMS = 10; // Increased buffer for smoother scrolling

const LiveFeed: React.FC<LiveFeedProps> = ({ posts, userRole, onClearPosts, onAddPost, onUpdatePost }) => {
  const [selectedPost, setSelectedPost] = useState<SocialPost | null>(null);
  const [sharingPost, setSharingPost] = useState<SocialPost | null>(null);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [mapZoom, setMapZoom] = useState(1);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(600);
  const [mapCenter, setMapCenter] = useState<{lat: number, lng: number} | null>(null);
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [notification, setNotification] = useState<{ message: string, visible: boolean } | null>(null);
  const [isAddPostModalOpen, setIsAddPostModalOpen] = useState(false);
  
  // Analysis State
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [analysisContent, setAnalysisContent] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Advanced Filter States
  const [showFilters, setShowFilters] = useState(false);
  const [filterPlatform, setFilterPlatform] = useState<string>('All');
  const [filterText, setFilterText] = useState('');
  const [filterSentiment, setFilterSentiment] = useState('All');
  const [filterRelevance, setFilterRelevance] = useState('All');
  const [filterDateStart, setFilterDateStart] = useState('');
  const [filterDateEnd, setFilterDateEnd] = useState('');
  
  // Map Layers & Configuration
  const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false);
  const [isMapSettingsOpen, setIsMapSettingsOpen] = useState(false);
  const [mapLayers, setMapLayers] = useState({
      baseMap: true,
      referencePoints: false,
      heatmap: true,
      spreadPath: false // New Layer State
  });
  const [clusteringEnabled, setClusteringEnabled] = useState(true);
  const [clusterRadius, setClusterRadius] = useState(40);

  // Auto Fetch State
  const [autoFetch, setAutoFetch] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const lastPostIdRef = useRef<string | null>(posts.length > 0 ? posts[0].id : null);
  const processedRefinementIds = useRef<Set<string>>(new Set());
  
  // Ref to hold the latest onAddPost function to prevent interval resets
  const onAddPostRef = useRef(onAddPost);
  useEffect(() => {
    onAddPostRef.current = onAddPost;
  }, [onAddPost]);

  const hasActiveFilters = filterPlatform !== 'All' || filterText !== '' || filterSentiment !== 'All' || filterRelevance !== 'All' || filterDateStart !== '' || filterDateEnd !== '';
  const isViewer = userRole === 'Viewer';

  // Enhanced Risk Score Calculation Logic
  const calculateRiskScore = (post: SocialPost): number => {
    // 1. Baseline Validity: If not relevant, risk is 0
    if (!post.isRelevant) return 0;

    let score = 0;

    // 2. Sentiment Severity
    // Negative sentiment suggests concern/symptoms, Positive reduces risk
    switch (post.sentiment) {
        case 'Negative': 
            score += 40; 
            break;
        case 'Neutral': 
            score += 15; 
            break;
        case 'Positive': 
            score -= 10; 
            break;
        default:
            score += 0;
    }

    // 2.5 Secondary AI Refinement (The Multiplier)
    if (post.refinedAnalysis) {
        switch(post.refinedAnalysis.severity) {
            case 'Critical': score += 30; break;
            case 'High': score += 20; break;
            case 'Medium': score += 5; break;
            case 'Low': score -= 15; break; // Downrank trivial complaints
        }
        if (post.refinedAnalysis.isHealthEmergency) score += 20;
    }

    // 3. Keyword Analysis & Frequency
    if (post.detectedKeywords && post.detectedKeywords.length > 0) {
        // Frequency/Density: +5 per keyword, capped at 25 points
        // We use the length of detected keywords as a proxy for frequency/density of topics
        score += Math.min(post.detectedKeywords.length * 5, 25);

        // Severity: Bonus for specific urgent terms
        const criticalTerms = ['severe', 'fatal', 'death', 'outbreak', 'emergency', 'hospital', 'fever', 'critical', 'panic', 'dead', 'virus', 'infection', 'bleed', 'collapsed'];
        const hasCritical = post.detectedKeywords.some(k => 
            criticalTerms.some(term => k.toLowerCase().includes(term))
        );
        if (hasCritical) score += 20;
    }

    // 4. Location Relevance & Specificity
    // If specific coordinates exist, it implies high precision (+20)
    // If just location text (not Unknown), it is actionable (+10)
    if (post.coordinates && (post.coordinates.lat !== 0 || post.coordinates.lng !== 0)) {
        score += 20;
    } else if (post.location && post.location !== 'Unknown') {
        score += 10;
    }

    // 5. Platform Reliability/Urgency
    // News aggregators or major platforms might imply higher verification or reach
    if (['Inshorts', 'Way2News'].includes(post.platform)) {
        score += 10;
    }

    // Normalize: Clamp between 0 and 100
    return Math.max(0, Math.min(100, score));
  };

  // Secondary AI Refinement Loop
  // Watch for "Candidate" posts that haven't been refined yet
  useEffect(() => {
    if (!onUpdatePost) return; // Only if update capability exists

    posts.forEach(post => {
        // Condition: Negative Sentiment + Relevant + Not yet refined + Not processed in this session
        if (post.isRelevant && post.sentiment === 'Negative' && !post.refinedAnalysis && !processedRefinementIds.current.has(post.id)) {
            
            // Mark as processing to avoid dupes
            processedRefinementIds.current.add(post.id);

            // Trigger AI call
            refinePostAnalysis(post.content).then(analysis => {
                onUpdatePost(post.id, { refinedAnalysis: analysis });
            }).catch(err => {
                console.error("Refinement failed for", post.id, err);
            });
        }
    });
  }, [posts, onUpdatePost]);

  // Monitor for new critical posts
  useEffect(() => {
    if (posts.length === 0) return;

    const latestPost = posts[0];

    // Only trigger if the latest post ID is different from what we last saw
    if (latestPost.id !== lastPostIdRef.current) {
        lastPostIdRef.current = latestPost.id;

        const risk = calculateRiskScore(latestPost);

        // Check for Critical Threshold: Risk > 70
        if (risk > 70) {
            setNotification({
                message: `CRITICAL SIGNAL: High-risk report detected in ${latestPost.location || 'Unknown Location'} (Risk: ${risk})`,
                visible: true
            });

            const timer = setTimeout(() => {
                setNotification(prev => prev ? { ...prev, visible: false } : null);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }
  }, [posts]);

  // Auto Fetch Interval
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (autoFetch && !isViewer) {
        interval = setInterval(() => {
            onAddPostRef.current(); // Calls without args for simulation
        }, 15000); // 15 seconds
    }

    return () => clearInterval(interval);
  }, [autoFetch, isViewer]);

  // Update container height on resize
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [viewMode, showFilters]); // Re-run when layout changes

  // Reset scroll when filters change
  useEffect(() => {
    if (containerRef.current && viewMode === 'list') {
      containerRef.current.scrollTop = 0;
    }
  }, [filterPlatform, filterText, filterSentiment, filterRelevance, filterDateStart, filterDateEnd, viewMode]);

  const getIcon = (platform: string) => {
    switch (platform) {
      case 'X': 
        // Custom X Logo SVG
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-slate-900">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        );
      case 'Facebook': return <Facebook size={16} className="text-blue-600" />;
      case 'Instagram': return <Instagram size={16} className="text-pink-500" />;
      case 'LinkedIn': return <Linkedin size={16} className="text-blue-700" />;
      case 'YouTube': return <Youtube size={16} className="text-red-600" />;
      case 'Inshorts': return <Zap size={16} className="text-orange-500" />;
      case 'Way2News': return <Newspaper size={16} className="text-emerald-600" />;
      default: return <MessageCircle size={16} className="text-slate-500" />;
    }
  };

  const getSentimentBadge = (sentiment?: string) => {
    switch(sentiment) {
        case 'Positive':
            return (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100 whitespace-nowrap">
                    <Smile size={12} /> Positive
                </span>
            );
        case 'Negative':
            return (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-100 whitespace-nowrap">
                    <Frown size={12} /> Negative
                </span>
            );
        default:
            return (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium bg-slate-50 text-slate-600 border border-slate-200 whitespace-nowrap">
                    <Meh size={12} /> Neutral
                </span>
            );
    }
  };

  const highlightKeywords = (text: string, keywords?: string[]) => {
    if (!keywords || keywords.length === 0) return text;
    const distinctKeywords = Array.from(new Set(keywords.map(k => k.toLowerCase()))).sort((a, b) => b.length - a.length);
    if (distinctKeywords.length === 0) return text;

    const pattern = new RegExp(`(${distinctKeywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');

    return text.split(pattern).map((part, index) => {
        const isMatch = distinctKeywords.includes(part.toLowerCase());
        return isMatch ? (
            <span key={index} className="bg-yellow-200 text-yellow-900 font-medium rounded-[2px] px-0.5 box-decoration-clone">
                {part}
            </span>
        ) : (
            part
        );
    });
  };

  const toggleExpand = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpandedPostId(prev => prev === id ? null : id);
  };

  // Helper to parse relative time strings (e.g. "5 mins ago") to Date objects for filtering
  const parseRelativeTime = (timestamp: string): Date => {
    const now = new Date();
    if (timestamp === 'Just now') return now;
    if (timestamp.includes('mins ago')) {
        const mins = parseInt(timestamp.split(' ')[0]) || 0;
        return new Date(now.getTime() - mins * 60000);
    }
    if (timestamp.includes('hours ago')) {
        const hours = parseInt(timestamp.split(' ')[0]) || 0;
        return new Date(now.getTime() - hours * 3600000);
    }
    return now; // Default fallback
  };

  // Advanced Filter Logic
  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
        // 1. Platform Filter
        if (filterPlatform !== 'All' && post.platform !== filterPlatform) return false;

        // 2. Text Search (Content or User)
        if (filterText) {
            const lowerText = filterText.toLowerCase();
            const matchesContent = post.content.toLowerCase().includes(lowerText);
            const matchesUser = post.user.toLowerCase().includes(lowerText);
            if (!matchesContent && !matchesUser) return false;
        }

        // 3. Sentiment Filter
        if (filterSentiment !== 'All' && post.sentiment !== filterSentiment) return false;

        // 4. Relevance Filter
        if (filterRelevance !== 'All') {
            const isRelevant = filterRelevance === 'Relevant';
            if (post.isRelevant !== isRelevant) return false;
        }

        // 5. Date Range Filter
        if (filterDateStart || filterDateEnd) {
            const postDate = parseRelativeTime(post.timestamp);
            
            if (filterDateStart) {
                const startDate = new Date(filterDateStart);
                startDate.setHours(0, 0, 0, 0); // Start of day
                if (postDate < startDate) return false;
            }

            if (filterDateEnd) {
                const endDate = new Date(filterDateEnd);
                endDate.setHours(23, 59, 59, 999); // End of day
                if (postDate > endDate) return false;
            }
        }

        return true;
    });
  }, [posts, filterPlatform, filterText, filterSentiment, filterRelevance, filterDateStart, filterDateEnd]);

  // Prepare posts for Map with accurate Risk Score (critical for map markers)
  const postsWithCalculatedRisk = useMemo(() => {
    return filteredPosts.map(post => ({
        ...post,
        riskScore: calculateRiskScore(post)
    }));
  }, [filteredPosts]);

  // Virtualization Calculations
  const { visiblePosts, totalHeight } = useMemo(() => {
    const totalHeight = filteredPosts.length * ROW_HEIGHT;
    
    const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_ITEMS);
    const endIndex = Math.min(
      filteredPosts.length - 1,
      Math.floor((scrollTop + containerHeight) / ROW_HEIGHT) + BUFFER_ITEMS
    );

    if (filteredPosts.length === 0) {
        return { visiblePosts: [], totalHeight: 0 };
    }

    const visiblePosts = filteredPosts.slice(startIndex, endIndex + 1).map((post, index) => ({
      ...post,
      virtualIndex: startIndex + index,
      top: (startIndex + index) * ROW_HEIGHT
    }));

    return { visiblePosts, totalHeight };
  }, [filteredPosts, scrollTop, containerHeight]);

  const handleMapSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapSearchQuery.trim()) {
        setMapCenter(null);
        setMapZoom(1);
        return;
    }
    const targetPost = posts.find(p => 
        p.location && 
        p.coordinates && 
        p.location.toLowerCase().includes(mapSearchQuery.toLowerCase())
    );
    if (targetPost && targetPost.coordinates) {
        setMapCenter(targetPost.coordinates);
        setMapZoom(3);
    }
  };

  const handleClusterClick = (center: { lat: number, lng: number }) => {
      setMapCenter(center);
      setMapZoom(prev => Math.min(prev + 1, 4));
  };

  const handleMapShare = (post: SocialPost) => {
    if (isViewer) return;
    setSharingPost(post);
  };

  const handleQuickAnalysis = async () => {
    setIsAnalysisModalOpen(true);
    setAnalysisContent(null);
    setIsAnalyzing(true);
    
    // Use filteredPosts to analyze what the user is seeing
    try {
        const summary = await analyzeTrendReport(filteredPosts, 'Quick Feed Snapshot');
        setAnalysisContent(summary);
    } catch (e) {
        setAnalysisContent("Unable to generate analysis at this time.");
    } finally {
        setIsAnalyzing(false);
    }
  };

  const availableLocations = useMemo(() => {
    const locs = new Set(posts.map(p => p.location).filter(Boolean));
    return Array.from(locs) as string[];
  }, [posts]);

  const resetFilters = () => {
    setFilterPlatform('All');
    setFilterText('');
    setFilterSentiment('All');
    setFilterRelevance('All');
    setFilterDateStart('');
    setFilterDateEnd('');
  };

  const toggleLayer = (layer: keyof typeof mapLayers) => {
      setMapLayers(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  const GRID_TEMPLATE = "140px minmax(300px, 1fr) 200px 140px 140px";

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  const openDetailModal = (post: SocialPost) => {
      const risk = calculateRiskScore(post);
      setSelectedPost({ ...post, riskScore: risk });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full relative">
      {/* Header */}
      <div className="flex flex-col border-b border-slate-100 bg-slate-50 z-20 relative">
        <div className="p-4 flex justify-between items-center">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <span className="relative flex h-3 w-3">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 ${autoFetch ? 'duration-1000' : 'hidden'}`}></span>
                <span className={`relative inline-flex rounded-full h-3 w-3 ${autoFetch ? 'bg-green-500' : 'bg-slate-400'}`}></span>
            </span>
            Live Data Ingestion
            </h3>
            
            <div className="flex items-center gap-3">
                {/* Map Search Bar */}
                {viewMode === 'map' && (
                    <form onSubmit={handleMapSearch} className="relative group mr-2">
                        <input 
                            type="text"
                            value={mapSearchQuery}
                            onChange={(e) => setMapSearchQuery(e.target.value)}
                            list="locations"
                            placeholder="Find location..."
                            className="pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none w-48 transition-all"
                        />
                        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        {mapSearchQuery && (
                            <button
                                type="button"
                                onClick={() => {
                                    setMapSearchQuery('');
                                    setMapCenter(null);
                                    setMapZoom(1);
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                <CloseIcon size={14} />
                            </button>
                        )}
                        <datalist id="locations">
                            {availableLocations.slice(0, 50).map((loc, i) => (
                                <option key={i} value={loc} />
                            ))}
                        </datalist>
                    </form>
                )}

                {/* View Toggle */}
                <div className="flex bg-slate-200 p-0.5 rounded-lg border border-slate-300">
                    <button
                        onClick={() => setViewMode('list')}
                        className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        title="List View"
                    >
                        <List size={14} />
                    </button>
                    <button
                        onClick={() => setViewMode('map')}
                        className={`p-1.5 rounded-md transition-all ${viewMode === 'map' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        title="Map View"
                    >
                        <Map size={14} />
                    </button>
                </div>

                <div className="h-6 w-px bg-slate-300 mx-1"></div>

                 {/* Data Controls (Add/Clear/Analyze) */}
                <div className="flex gap-2">
                    <button
                        onClick={handleQuickAnalysis}
                        disabled={isViewer}
                        className={`p-1.5 rounded-lg border transition-all ${
                            isViewer
                            ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                            : 'bg-white text-indigo-600 border-indigo-200 hover:bg-indigo-50'
                        }`}
                        title={isViewer ? "Restricted: Viewers cannot run analysis" : "Quick Feed Analysis"}
                    >
                        <Sparkles size={14} />
                    </button>
                    <button
                        onClick={() => setIsAddPostModalOpen(true)}
                        disabled={isViewer}
                        className={`p-1.5 rounded-lg border transition-all ${
                            isViewer 
                            ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' 
                            : 'bg-white text-slate-600 border-slate-200 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50'
                        }`}
                        title={isViewer ? "Restricted: Viewers cannot add manual data" : "Add New Post"}
                    >
                        <Plus size={14} />
                    </button>
                    <button
                        onClick={() => setAutoFetch(!autoFetch)}
                        disabled={isViewer}
                        className={`p-1.5 rounded-lg border transition-all ${
                            isViewer
                            ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                            : (autoFetch 
                                ? 'bg-green-50 text-green-600 border-green-200' 
                                : 'bg-white text-slate-600 border-slate-200 hover:text-blue-600')
                        }`}
                        title={isViewer ? "Restricted: Viewers cannot toggle auto-fetch" : "Toggle Auto-Fetch"}
                    >
                        <Clock size={14} className={autoFetch ? "animate-spin" : ""} />
                    </button>
                    <button
                        onClick={onClearPosts}
                        disabled={isViewer}
                        className={`p-1.5 rounded-lg border transition-all ${
                            isViewer
                            ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-red-600 hover:border-red-200 hover:bg-red-50'
                        }`}
                        title={isViewer ? "Restricted: Viewers cannot clear data" : "Clear All Data"}
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
                
                <div className="h-6 w-px bg-slate-300 mx-1"></div>

                <button 
                    onClick={resetFilters}
                    className={`text-xs font-medium text-blue-600 hover:text-blue-800 underline transition-all ${hasActiveFilters ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                >
                    Clear Filters
                </button>

                <button 
                    onClick={() => setShowFilters(!showFilters)}
                    className={`p-1.5 rounded-lg border transition-all ${showFilters ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-white text-slate-500 border-slate-200 hover:text-slate-700'}`}
                    title="Toggle Advanced Filters"
                >
                    <SlidersHorizontal size={14} />
                </button>
            </div>
        </div>

        {/* Collapsible Advanced Filters */}
        <div className={`overflow-hidden transition-all duration-300 bg-slate-50 border-b border-slate-100 ${showFilters ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* 1. Platform Filter */}
                <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">Platform</label>
                    <div className="flex flex-wrap gap-1">
                        {['All', 'X', 'Facebook', 'Reddit', 'Instagram', 'LinkedIn', 'YouTube'].map(p => (
                             <button
                                key={p}
                                onClick={() => setFilterPlatform(p)}
                                className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
                                    filterPlatform === p 
                                    ? 'bg-blue-600 text-white border-blue-600' 
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                }`}
                             >
                                {p}
                             </button>
                        ))}
                    </div>
                </div>

                {/* 2. Text Search */}
                <div>
                     <label className="block text-xs font-semibold text-slate-500 mb-1.5">Keyword Search</label>
                     <div className="relative">
                        <input 
                            type="text" 
                            value={filterText} 
                            onChange={(e) => setFilterText(e.target.value)}
                            placeholder="Search content or user..."
                            className="w-full pl-8 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:ring-1 focus:ring-blue-400 outline-none"
                        />
                        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                     </div>
                </div>

                {/* 3. Sentiment & Relevance */}
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">Sentiment</label>
                        <select 
                            value={filterSentiment}
                            onChange={(e) => setFilterSentiment(e.target.value)}
                            className="w-full py-1.5 px-2 text-sm bg-white border border-slate-200 rounded-md focus:ring-1 focus:ring-blue-400 outline-none"
                        >
                            <option value="All">All</option>
                            <option value="Negative">Negative</option>
                            <option value="Neutral">Neutral</option>
                            <option value="Positive">Positive</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">Relevance</label>
                         <select 
                            value={filterRelevance}
                            onChange={(e) => setFilterRelevance(e.target.value)}
                            className="w-full py-1.5 px-2 text-sm bg-white border border-slate-200 rounded-md focus:ring-1 focus:ring-blue-400 outline-none"
                        >
                            <option value="All">All</option>
                            <option value="Relevant">Relevant Only</option>
                            <option value="Ignored">Ignored Only</option>
                        </select>
                    </div>
                </div>

                {/* 4. Date Range */}
                <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">Time Range</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="date" 
                            value={filterDateStart}
                            onChange={(e) => setFilterDateStart(e.target.value)}
                            className="w-full py-1.5 px-2 text-xs bg-white border border-slate-200 rounded-md focus:ring-1 focus:ring-blue-400 outline-none"
                        />
                        <span className="text-slate-400">-</span>
                        <input 
                            type="date" 
                            value={filterDateEnd}
                            onChange={(e) => setFilterDateEnd(e.target.value)}
                            className="w-full py-1.5 px-2 text-xs bg-white border border-slate-200 rounded-md focus:ring-1 focus:ring-blue-400 outline-none"
                        />
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && notification.visible && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 bg-red-600 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 max-w-lg">
            <div className="bg-white/20 p-1 rounded-full animate-pulse">
                <AlertTriangle size={18} />
            </div>
            <span className="text-sm font-semibold">{notification.message}</span>
            <button onClick={() => setNotification(null)} className="ml-2 hover:text-red-200"><CloseIcon size={16}/></button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 relative overflow-hidden" ref={containerRef} onScroll={handleScroll}>
        
        {viewMode === 'list' ? (
             <div className="relative w-full" style={{ height: `${totalHeight}px` }}>
                {/* Sticky Header Row */}
                <div className="sticky top-0 z-10 grid gap-4 px-6 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider" style={{ gridTemplateColumns: GRID_TEMPLATE }}>
                    <div>Source</div>
                    <div>Content</div>
                    <div>Location</div>
                    <div>Status</div>
                    <div className="text-right">Time</div>
                </div>
                
                {/* Empty State */}
                {visiblePosts.length === 0 && (
                     <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400" style={{ height: '400px' }}>
                        <Search className="w-12 h-12 mb-4 text-slate-200" />
                        <p className="font-medium">No signals found matching criteria.</p>
                        <button onClick={resetFilters} className="text-sm text-blue-500 hover:underline mt-2">Reset Filters</button>
                    </div>
                )}

                {/* Virtualized Rows */}
                {visiblePosts.map((post) => {
                    const isExpanded = expandedPostId === post.id;
                    const isCritical = post.riskScore !== undefined && post.riskScore > 75;
                    const risk = post.riskScore || 0;

                    return (
                        <div
                            key={post.id}
                            onClick={() => openDetailModal(post)}
                            className={`absolute w-full px-6 py-4 border-b border-slate-50 grid gap-4 items-start transition-colors hover:bg-slate-50 cursor-pointer ${
                                isCritical ? 'bg-red-50/30 border-l-4 border-l-red-500' : 'border-l-4 border-l-transparent'
                            } ${isExpanded ? 'z-50 bg-white shadow-xl !h-auto border-b-0' : ''}`}
                            style={{
                                top: isExpanded ? post.top : post.top, // In a real expanded virtual list, positioning is complex. Simple overlay here.
                                height: isExpanded ? 'auto' : `${ROW_HEIGHT}px`,
                                gridTemplateColumns: GRID_TEMPLATE,
                                minHeight: `${ROW_HEIGHT}px`
                            }}
                        >
                            {/* Source Column */}
                            <div className="flex flex-col gap-1">
                                <div className="font-bold text-slate-900 truncate" title={post.user}>
                                    {post.user}
                                </div>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                    {getIcon(post.platform)}
                                    <span className="truncate max-w-[80px]">{post.platform}</span>
                                </div>
                            </div>

                            {/* Content Column */}
                            <div className="pr-4">
                                <p className={`text-sm text-slate-700 leading-relaxed ${!isExpanded ? 'line-clamp-2' : ''}`}>
                                    {highlightKeywords(post.content, post.detectedKeywords)}
                                </p>
                                {isExpanded && (
                                    <button 
                                        className="mt-2 text-xs text-blue-600 font-medium flex items-center gap-1 hover:underline"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            openDetailModal(post);
                                        }}
                                    >
                                        <Maximize2 size={12} /> View Full Analysis
                                    </button>
                                )}
                            </div>

                            {/* Location Column */}
                            <div className="text-sm text-slate-600 flex items-center gap-1">
                                {post.location && post.location !== 'Unknown' && <MapPin size={14} className="text-slate-400 shrink-0" />}
                                <span className="truncate">{post.location || '-'}</span>
                            </div>

                            {/* Status/Risk Column */}
                            <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                     {getSentimentBadge(post.sentiment)}
                                     {post.refinedAnalysis && (
                                        <span title="Verified by Secondary AI" className="text-blue-500">
                                            <Sparkles size={12} fill="currentColor" />
                                        </span>
                                     )}
                                </div>
                                
                                {/* Risk Score Bar */}
                                {post.riskScore !== undefined && (
                                   <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1 overflow-hidden" title={`Risk Score: ${post.riskScore}/100`}>
                                       <div 
                                           className={`h-full rounded-full transition-all duration-500 ${risk > 75 ? 'bg-red-500' : risk > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                           style={{ width: `${risk}%` }}
                                       />
                                   </div>
                                )}
                            </div>

                            {/* Time & Actions Column */}
                            <div className="text-right flex flex-col items-end justify-between h-full">
                                <span className="text-xs text-slate-400 font-medium">{post.timestamp}</span>
                                
                                <div className="flex items-center gap-2 mt-auto">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (isViewer) return;
                                            setSharingPost(post);
                                        }}
                                        disabled={isViewer}
                                        className={`p-2 rounded-full transition-colors ${
                                            isViewer ? 'text-slate-200 cursor-not-allowed' : 'text-slate-400 hover:bg-slate-100 hover:text-blue-600'
                                        }`}
                                        title={isViewer ? "Sharing restricted" : "Share"}
                                    >
                                        <Share2 size={16} />
                                    </button>
                                    <button 
                                        onClick={(e) => toggleExpand(e, post.id)}
                                        className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                                    >
                                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
             </div>
        ) : (
             /* Map View */
             <div className="h-full w-full relative">
                <GeoHeatmap 
                    posts={postsWithCalculatedRisk} // Pass calculated risk for map logic
                    zoom={mapZoom}
                    center={mapCenter}
                    onShare={handleMapShare}
                    onClusterClick={handleClusterClick}
                    isReadOnly={isViewer}
                    clusteringEnabled={clusteringEnabled}
                    clusterRadius={clusterRadius}
                    showBaseMap={mapLayers.baseMap}
                    showReferencePoints={mapLayers.referencePoints}
                    showHeatmap={mapLayers.heatmap}
                    showSpreadPath={mapLayers.spreadPath}
                />
                
                {/* Map Controls Overlay */}
                <div className="absolute bottom-6 left-6 flex flex-col gap-2 z-10">
                    
                    {/* Layers Menu */}
                    <div className="bg-white rounded-lg shadow-lg border border-slate-200 overflow-hidden">
                        <button 
                            onClick={() => setIsLayerMenuOpen(!isLayerMenuOpen)}
                            className="p-3 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-2 font-medium text-sm w-48 justify-between"
                        >
                            <div className="flex items-center gap-2">
                                <Layers size={16} className="text-blue-600" />
                                Map Layers
                            </div>
                            {isLayerMenuOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                        </button>
                        
                        {isLayerMenuOpen && (
                            <div className="p-3 bg-slate-50 border-t border-slate-100 space-y-3 animate-in slide-in-from-top-2">
                                <label className="flex items-center justify-between cursor-pointer group">
                                    <span className="text-xs text-slate-600 group-hover:text-slate-900">Country Borders</span>
                                    <div className="relative inline-flex items-center cursor-pointer">
                                        <input type="checkbox" checked={mapLayers.baseMap} onChange={() => toggleLayer('baseMap')} className="sr-only peer" />
                                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                    </div>
                                </label>
                                <label className="flex items-center justify-between cursor-pointer group">
                                    <span className="text-xs text-slate-600 group-hover:text-slate-900">Major City Markers</span>
                                    <div className="relative inline-flex items-center cursor-pointer">
                                        <input type="checkbox" checked={mapLayers.referencePoints} onChange={() => toggleLayer('referencePoints')} className="sr-only peer" />
                                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                    </div>
                                </label>
                                <label className="flex items-center justify-between cursor-pointer group">
                                    <span className="text-xs text-slate-600 group-hover:text-slate-900">Density Heatmap</span>
                                    <div className="relative inline-flex items-center cursor-pointer">
                                        <input type="checkbox" checked={mapLayers.heatmap} onChange={() => toggleLayer('heatmap')} className="sr-only peer" />
                                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                    </div>
                                </label>
                                 <label className="flex items-center justify-between cursor-pointer group">
                                    <span className="text-xs text-slate-600 group-hover:text-slate-900">Spread Trajectory</span>
                                    <div className="relative inline-flex items-center cursor-pointer">
                                        <input type="checkbox" checked={mapLayers.spreadPath} onChange={() => toggleLayer('spreadPath')} className="sr-only peer" />
                                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-red-500"></div>
                                    </div>
                                </label>
                            </div>
                        )}
                    </div>

                    {/* Settings Menu (Clustering) */}
                    <div className="bg-white rounded-lg shadow-lg border border-slate-200 overflow-hidden">
                        <button 
                            onClick={() => setIsMapSettingsOpen(!isMapSettingsOpen)}
                            className="p-3 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-2 font-medium text-sm w-48 justify-between"
                        >
                            <div className="flex items-center gap-2">
                                <Settings size={16} className="text-slate-500" />
                                Map Settings
                            </div>
                            {isMapSettingsOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                        </button>
                        
                         {isMapSettingsOpen && (
                            <div className="p-3 bg-slate-50 border-t border-slate-100 space-y-4 animate-in slide-in-from-bottom-2">
                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-xs font-semibold text-slate-600">Cluster Points</span>
                                        <input 
                                            type="checkbox" 
                                            checked={clusteringEnabled} 
                                            onChange={() => setClusteringEnabled(!clusteringEnabled)}
                                            className="accent-blue-600"
                                        />
                                    </div>
                                    <p className="text-[10px] text-slate-400">Group nearby signals</p>
                                </div>
                                
                                {clusteringEnabled && (
                                    <div>
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-xs font-semibold text-slate-600">Radius</span>
                                            <span className="text-xs text-blue-600 font-bold">{clusterRadius}px</span>
                                        </div>
                                        <input 
                                            type="range" 
                                            min="20" 
                                            max="100" 
                                            value={clusterRadius} 
                                            onChange={(e) => setClusterRadius(parseInt(e.target.value))}
                                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                )}
                            </div>
                         )}
                    </div>
                </div>

                {/* Zoom Controls Overlay */}
                <div className="absolute bottom-6 right-6 flex flex-col gap-2 z-10">
                    <button 
                        onClick={() => setMapZoom(prev => Math.min(prev + 0.5, 5))}
                        className="p-2 bg-white rounded-lg shadow-md border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-slate-50 transition-colors"
                        title="Zoom In"
                    >
                        <Plus size={20} />
                    </button>
                    <button 
                        onClick={() => setMapZoom(prev => Math.max(prev - 0.5, 0.5))}
                        className="p-2 bg-white rounded-lg shadow-md border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-slate-50 transition-colors"
                        title="Zoom Out"
                    >
                        <Trash2 size={20} className="rotate-45" /> {/* Using Trash2 rotated as a minus/close approximate or use proper Minus icon if available */}
                    </button>
                </div>
             </div>
        )}

      </div>

      {/* Modals */}
      {selectedPost && (
        <PostDetailModal 
          post={selectedPost} 
          onClose={() => setSelectedPost(null)} 
        />
      )}
      {sharingPost && (
        <ShareModal 
          post={sharingPost} 
          onClose={() => setSharingPost(null)} 
        />
      )}
      {isAddPostModalOpen && (
          <AddPostModal 
            onClose={() => setIsAddPostModalOpen(false)}
            onSubmit={onAddPost}
            existingLocations={availableLocations}
          />
      )}
      {isAnalysisModalOpen && (
        <AnalysisModal 
            content={analysisContent}
            isLoading={isAnalyzing}
            onClose={() => setIsAnalysisModalOpen(false)}
        />
      )}
    </div>
  );
};

export default LiveFeed;