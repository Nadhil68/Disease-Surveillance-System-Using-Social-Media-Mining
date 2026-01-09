import React, { useMemo, useState } from 'react';
import { SocialPost } from '../types';
import { X, Share2, MapPin, User, Lock, Activity, ArrowRight } from 'lucide-react';

interface GeoHeatmapProps {
  posts: SocialPost[];
  zoom: number;
  center?: { lat: number; lng: number } | null;
  onShare: (post: SocialPost) => void;
  onClusterClick?: (center: { lat: number, lng: number }) => void;
  isReadOnly?: boolean;
  clusteringEnabled?: boolean;
  clusterRadius?: number;
  showBaseMap?: boolean;
  showReferencePoints?: boolean;
  showHeatmap?: boolean;
  showSpreadPath?: boolean;
}

const REFERENCE_CITIES = [
    { name: 'New York', lat: 40.7128, lng: -74.0060 },
    { name: 'London', lat: 51.5074, lng: -0.1278 },
    { name: 'Tokyo', lat: 35.6762, lng: 139.6503 },
    { name: 'Sydney', lat: -33.8688, lng: 151.2093 },
    { name: 'Mumbai', lat: 19.0760, lng: 72.8777 },
    { name: 'Cairo', lat: 30.0444, lng: 31.2357 },
    { name: 'Rio', lat: -22.9068, lng: -43.1729 },
];

const GeoHeatmap: React.FC<GeoHeatmapProps> = ({ 
  posts, 
  zoom, 
  center, 
  onShare, 
  onClusterClick, 
  isReadOnly,
  clusteringEnabled = true,
  clusterRadius = 40,
  showBaseMap = true,
  showReferencePoints = false,
  showHeatmap = true,
  showSpreadPath = false
}) => {
  const [activePostId, setActivePostId] = useState<string | null>(null);

  // Simplified World Map Path
  const worldPath = "M 50 25 L 55 22 L 60 25 L 65 20 L 70 20 L 75 15 L 80 18 L 85 15 L 90 10 L 100 10 L 110 5 L 120 5 L 130 10 L 140 10 L 150 15 L 160 10 L 170 15 L 180 10 L 190 10 L 200 15 L 210 10 L 220 15 L 230 15 L 240 20 L 250 15 L 260 20 L 270 15 L 280 10 L 290 5 L 300 5 L 310 10 L 320 5 L 330 10 L 340 10 L 350 15 L 360 15 L 370 20 L 380 25 L 390 30 L 400 35 L 410 40 L 420 50 L 430 60 L 440 70 L 450 80 L 460 80 L 470 90 L 480 90 L 490 100 L 500 110 L 500 120 L 490 130 L 480 140 L 470 150 L 460 150 L 450 160 L 440 160 L 430 170 L 420 170 L 410 180 L 400 180 L 390 190 L 380 190 L 370 200 L 360 200 L 350 210 L 340 210 L 330 220 L 320 220 L 310 230 L 300 230 L 290 240 L 280 240 L 270 250 L 260 250 L 250 260 L 240 260 L 230 270 L 220 270 L 210 280 L 200 280 L 190 290 L 180 290 L 170 300 L 160 300 L 150 310 L 140 310 L 130 320 L 120 320 L 110 330 L 100 330 L 90 340 L 80 340 L 70 350 L 60 350 L 50 360 L 40 360 L 30 370 L 20 370 L 10 380 L 0 380 L 0 0 L 50 0 Z";
  
  const MAP_WIDTH = 800;
  const MAP_HEIGHT = 400;

  const project = (lat: number, lng: number) => {
    const x = (lng + 180) * (MAP_WIDTH / 360);
    const y = (90 - lat) * (MAP_HEIGHT / 180);
    return { x, y };
  };

  const inverseProject = (x: number, y: number) => {
    const lng = (x / (MAP_WIDTH / 360)) - 180;
    const lat = 90 - (y / (MAP_HEIGHT / 180));
    return { lat, lng };
  };

  const parseTimestampValue = (ts: string): number => {
      const now = Date.now();
      if (ts === 'Just now') return now;
      if (ts.includes('mins ago')) {
          return now - (parseInt(ts.split(' ')[0]) || 0) * 60000;
      }
      if (ts.includes('hours ago')) {
          return now - (parseInt(ts.split(' ')[0]) || 0) * 3600000;
      }
      return now;
  };

  const projectedPoints = useMemo(() => {
    if (!showHeatmap) return [];
    return posts
      .filter(p => p.coordinates)
      .map(p => {
        const { x, y } = project(p.coordinates!.lat, p.coordinates!.lng);
        return { ...p, x, y };
      });
  }, [posts, showHeatmap]);

  const projectedReferenceCities = useMemo(() => {
      if (!showReferencePoints) return [];
      return REFERENCE_CITIES.map(city => {
          const { x, y } = project(city.lat, city.lng);
          return { ...city, x, y };
      });
  }, [showReferencePoints]);

  // Efficient Disease Spread Path Calculation
  const spreadPathData = useMemo(() => {
    if (!showSpreadPath) return { path: '', points: [], locations: [] };

    // 1. Filter relevant/critical posts
    const criticalPosts = projectedPoints.filter(p => 
        (p.riskScore && p.riskScore > 60) || (p.isRelevant && p.sentiment === 'Negative')
    );

    // 2. Sort Chronologically
    const sortedCritical = criticalPosts.sort((a, b) => 
        parseTimestampValue(a.timestamp) - parseTimestampValue(b.timestamp)
    );

    if (sortedCritical.length < 2) return { path: '', points: sortedCritical, locations: sortedCritical.map(p => p.location) };

    // 3. Deduplicate consecutive locations for the text list
    const distinctLocations: string[] = [];
    sortedCritical.forEach(p => {
        const loc = p.location || 'Unknown';
        if (distinctLocations.length === 0 || distinctLocations[distinctLocations.length - 1] !== loc) {
            distinctLocations.push(loc);
        }
    });

    // 4. Generate SVG Path
    const pathD = sortedCritical.map((p, i) => 
        `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
    ).join(' ');

    return { path: pathD, points: sortedCritical, locations: distinctLocations };
  }, [projectedPoints, showSpreadPath]);

  const highlightPoint = useMemo(() => {
    if (!center) return null;
    const { x, y } = project(center.lat, center.lng);
    return { x, y };
  }, [center]);

  // OPTIMIZED CLUSTERING: Spatial Grid Hashing (O(N) instead of O(N^2))
  const clusters = useMemo(() => {
    const result: Array<{
        x: number;
        y: number;
        points: typeof projectedPoints;
        id: string;
        isCritical: boolean;
    }> = [];

    // If clustering is disabled, treat every point as a cluster of 1, UNLESS heatmap logic handles dots.
    // However, this component renders interactions on clusters/points. 
    // So we need "clusters" even if clustering is off (they become single points).
    // Note: HeatmapOverlay handles the ambient glow. This block handles the markers.
    
    // We only skip marker generation if we ONLY want heatmap. But usually we want markers on top.
    
    const SCREEN_THRESHOLD = clusterRadius; 
    const mapThreshold = SCREEN_THRESHOLD / Math.max(0.5, zoom); 

    // Grid cell size matches the clustering threshold
    const gridSize = mapThreshold;
    const grid = new Map<string, typeof result[0]>();

    const getGridKey = (x: number, y: number) => {
        const gx = Math.floor(x / gridSize);
        const gy = Math.floor(y / gridSize);
        return `${gx},${gy}`;
    };

    projectedPoints.forEach(point => {
        const isPointCritical = (point.riskScore !== undefined && point.riskScore > 75) || (point.isRelevant && point.sentiment === 'Negative');

        // Force critical points to display individually
        if (!clusteringEnabled || isPointCritical) {
            result.push({
                x: point.x,
                y: point.y,
                points: [point],
                id: `point-${point.id}`,
                isCritical: isPointCritical
            });
            return;
        }

        // Check neighbor cells for existing clusters
        const key = getGridKey(point.x, point.y);
        const gx = Math.floor(point.x / gridSize);
        const gy = Math.floor(point.y / gridSize);
        
        let closestCluster = null;
        let minDist = Infinity;

        // Check 3x3 grid around the point
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                const neighborKey = `${gx + i},${gy + j}`;
                const existingCluster = grid.get(neighborKey);
                
                if (existingCluster && !existingCluster.isCritical) {
                    const dx = existingCluster.x - point.x;
                    const dy = existingCluster.y - point.y;
                    const dist = Math.sqrt(dx*dx + dy*dy);

                    if (dist < mapThreshold && dist < minDist) {
                        minDist = dist;
                        closestCluster = existingCluster;
                    }
                }
            }
        }

        if (closestCluster) {
            closestCluster.points.push(point);
            // Optionally update cluster center? Keeping simple (first point center) for stability
        } else {
            const newCluster = {
                x: point.x,
                y: point.y,
                points: [point],
                id: `cluster-${point.id}`,
                isCritical: false
            };
            result.push(newCluster);
            grid.set(key, newCluster);
        }
    });

    return result.sort((a, b) => (a.isCritical === b.isCritical ? 0 : a.isCritical ? 1 : -1));
  }, [projectedPoints, zoom, clusteringEnabled, clusterRadius]);

  const { translateX, translateY } = useMemo(() => {
    if (!center) return { translateX: 0, translateY: 0 };
    
    const target = project(center.lat, center.lng);
    const centerX = MAP_WIDTH / 2;
    const centerY = MAP_HEIGHT / 2;
    
    return {
        translateX: centerX - target.x,
        translateY: centerY - target.y
    };
  }, [center]);

  const activePoint = useMemo(() => {
    for (const cluster of clusters) {
        const found = cluster.points.find(p => p.id === activePostId);
        if (found) return found;
    }
    return null;
  }, [clusters, activePostId]);

  const handleClusterClick = (e: React.MouseEvent, cluster: typeof clusters[0]) => {
    e.stopPropagation();
    if (cluster.points.length === 1) {
        setActivePostId(cluster.points[0].id);
    } else {
        if (onClusterClick) {
            const coords = inverseProject(cluster.x, cluster.y);
            onClusterClick(coords);
        }
    }
  };

  const HeatmapOverlay = useMemo(() => {
    if (!showHeatmap) return null;
    return (
        <g filter="url(#heat-blur)">
            {projectedPoints.map((p, i) => (
                <circle 
                    key={`heat-${i}`}
                    cx={p.x} 
                    cy={p.y} 
                    r={20 / Math.max(0.5, zoom)} 
                    fill={p.sentiment === 'Negative' ? '#ef4444' : '#f59e0b'}
                    fillOpacity="0.3"
                />
            ))}
        </g>
    );
  }, [projectedPoints, showHeatmap, zoom]);

  return (
    <div className="h-full flex flex-col bg-slate-900 rounded-xl overflow-hidden relative" onClick={() => setActivePostId(null)}>
      
      {/* Spread List Overlay - Optimized Layout */}
      {showSpreadPath && spreadPathData.locations.length > 0 && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-slate-800/90 backdrop-blur border border-red-500/30 text-white p-3 rounded-lg shadow-2xl max-w-md animate-in slide-in-from-top-4 max-h-48 overflow-y-auto custom-scrollbar">
              <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-700 sticky top-0 bg-slate-800/95 z-20">
                  <Activity size={14} className="text-red-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Disease Spread Trajectory</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs leading-relaxed">
                  {spreadPathData.locations.map((loc, i) => (
                      <React.Fragment key={i}>
                          <span className={`${i === 0 ? 'text-red-400 font-bold bg-red-900/30 px-1.5 py-0.5 rounded' : 'text-slate-300'}`}>
                              {loc}
                          </span>
                          {i < spreadPathData.locations.length - 1 && <ArrowRight size={10} className="text-slate-600" />}
                      </React.Fragment>
                  ))}
              </div>
          </div>
      )}

      <div className="flex-1 overflow-hidden flex items-center justify-center cursor-move">
        <div 
            style={{ 
                transform: `scale(${zoom}) translate(${translateX}px, ${translateY}px)`, 
                transformOrigin: 'center',
                transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
            className="relative"
        >
            <svg width={MAP_WIDTH} height={MAP_HEIGHT} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>
                <defs>
                    <filter id="heat-blur" x="-100%" y="-100%" width="300%" height="300%">
                        <feGaussianBlur in="SourceGraphic" stdDeviation="8" />
                    </filter>
                    <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
                        <path d="M0,0 L0,6 L9,3 z" fill="#ef4444" />
                    </marker>
                </defs>

                <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#0f172a" />
                
                {showBaseMap && (
                    <>
                        {Array.from({ length: 9 }).map((_, i) => (
                            <line key={`lat-${i}`} x1="0" y1={i * 50} x2={MAP_WIDTH} y2={i * 50} stroke="#1e293b" strokeWidth="1" />
                        ))}
                        {Array.from({ length: 17 }).map((_, i) => (
                            <line key={`lon-${i}`} x1={i * 50} y1="0" x2={i * 50} y2={MAP_HEIGHT} stroke="#1e293b" strokeWidth="1" />
                        ))}
                        <path d="M 100 60 Q 150 50 180 60 Q 200 100 180 150 Q 120 180 100 150 Q 50 100 100 60" fill="#1e293b" stroke="#334155" />
                        <path d="M 180 190 Q 220 200 240 250 Q 220 320 190 350 Q 160 300 180 190" fill="#1e293b" stroke="#334155" />
                        <path d="M 380 50 Q 550 50 650 100 Q 680 200 600 250 Q 500 220 450 180 Q 400 150 380 50" fill="#1e293b" stroke="#334155" />
                        <path d="M 380 160 Q 450 160 480 220 Q 450 300 400 320 Q 350 250 380 160" fill="#1e293b" stroke="#334155" />
                        <path d="M 620 280 Q 680 280 700 320 Q 650 350 620 320 Q 600 300 620 280" fill="#1e293b" stroke="#334155" />
                    </>
                )}

                {HeatmapOverlay}

                {highlightPoint && (
                    <g className="pointer-events-none">
                        <circle 
                            cx={highlightPoint.x} 
                            cy={highlightPoint.y} 
                            r={60 / Math.max(0.5, zoom)} 
                            fill="#3b82f6" 
                            fillOpacity="0.15" 
                            stroke="#3b82f6" 
                            strokeWidth={1 / Math.max(0.5, zoom)}
                            strokeDasharray="4 2"
                        >
                             <animate attributeName="opacity" values="0.15;0.3;0.15" dur="3s" repeatCount="indefinite" />
                        </circle>
                         <circle 
                            cx={highlightPoint.x} 
                            cy={highlightPoint.y} 
                            r={3 / Math.max(0.5, zoom)} 
                            fill="#3b82f6" 
                            fillOpacity="0.5"
                        />
                    </g>
                )}

                {showSpreadPath && spreadPathData.path && (
                    <g>
                        <path 
                            d={spreadPathData.path} 
                            fill="none" 
                            stroke="#ef4444" 
                            strokeWidth={2 / Math.max(0.5, zoom)} 
                            strokeDasharray="4 4"
                            opacity="0.8"
                            markerEnd="url(#arrow)"
                        >
                             <animate attributeName="stroke-dashoffset" from="100" to="0" dur="5s" repeatCount="indefinite" />
                        </path>
                        {spreadPathData.points.map((p, i) => (
                             <text 
                                key={`seq-${i}`}
                                x={p.x}
                                y={p.y}
                                dy={-10 / Math.max(0.5, zoom)}
                                textAnchor="middle"
                                fill="#ef4444"
                                fontSize={12 / Math.max(0.5, zoom)}
                                fontWeight="bold"
                            >
                                {i + 1}
                            </text>
                        ))}
                    </g>
                )}

                {showReferencePoints && projectedReferenceCities.map((city, i) => (
                    <g key={i} className="pointer-events-none opacity-60">
                         <circle cx={city.x} cy={city.y} r={2 / Math.max(0.5, zoom/2)} fill="#94a3b8" />
                         <text 
                            x={city.x} 
                            y={city.y} 
                            dy={-5 / Math.max(0.5, zoom/2)}
                            textAnchor="middle" 
                            fill="#94a3b8" 
                            fontSize={10 / Math.max(0.5, zoom/2)}
                            fontFamily="sans-serif"
                        >
                            {city.name}
                        </text>
                    </g>
                ))}

                {clusters.map((cluster) => {
                    const isSingle = cluster.points.length === 1;
                    const point = cluster.points[0];
                    const isCritical = cluster.isCritical;
                    const count = cluster.points.length;
                    
                    const baseRadius = isSingle 
                        ? (isCritical ? 6 : 3) 
                        : (Math.min(20, 5 + count * 0.5));

                    const scaledRadius = baseRadius / Math.max(0.5, zoom / 2.5);

                    return (
                        <g 
                            key={cluster.id} 
                            onClick={(e) => handleClusterClick(e, cluster)}
                            className="cursor-pointer hover:opacity-90 transition-opacity"
                        >
                            {isCritical && (
                                <g>
                                    <circle cx={cluster.x} cy={cluster.y} r={scaledRadius} fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.8">
                                        <animate attributeName="r" values={`${scaledRadius};${scaledRadius * 3}`} dur="2s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.2 1" />
                                        <animate attributeName="opacity" values="0.8;0" dur="2s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.2 1" />
                                        <animate attributeName="stroke-width" values="1.5;0" dur="2s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.2 1" />
                                    </circle>
                                </g>
                            )}
                            
                            <circle 
                                cx={cluster.x} 
                                cy={cluster.y} 
                                r={scaledRadius} 
                                fill={
                                    activePostId === point.id && isSingle
                                        ? '#ffffff' 
                                        : (isCritical ? '#ef4444' : (point.isRelevant ? '#f59e0b' : '#3b82f6'))
                                } 
                                stroke={activePostId === point.id ? '#3b82f6' : '#fff'}
                                strokeWidth={isSingle ? (activePostId === point.id ? 2 : 0.5) : 1}
                            />

                            {!isSingle && (
                                <text
                                    x={cluster.x}
                                    y={cluster.y}
                                    dy=".3em"
                                    textAnchor="middle"
                                    fill="white"
                                    fontSize={scaledRadius}
                                    fontWeight="bold"
                                    pointerEvents="none"
                                >
                                    {count > 99 ? '99+' : count}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>

            {activePoint && (
                <div 
                    className="absolute bg-white rounded-lg shadow-xl p-3 w-56 text-left origin-bottom z-50 pointer-events-auto"
                    style={{
                        left: activePoint.x,
                        top: activePoint.y,
                        transform: `translate(-50%, -105%) scale(${1/zoom})`,
                        transformOrigin: 'bottom center'
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex justify-between items-start mb-2">
                         <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                            <User size={12} className="text-blue-500" />
                            <span className="truncate max-w-[120px]">{activePoint.user}</span>
                         </div>
                         <button 
                            onClick={() => setActivePostId(null)}
                            className="text-slate-400 hover:text-slate-600"
                         >
                            <X size={14} />
                         </button>
                    </div>
                    
                    <p className="text-xs text-slate-600 mb-3 leading-snug line-clamp-3">
                        "{activePoint.content}"
                    </p>
                    
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                        <div className="flex items-center gap-1 text-[10px] text-slate-400">
                             <MapPin size={10} />
                             {activePoint.location || 'Unknown'}
                        </div>
                        {isReadOnly ? (
                            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-300 px-2 py-1 cursor-not-allowed">
                                <Lock size={10} />
                                Share Locked
                            </div>
                        ) : (
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onShare(activePoint);
                                }}
                                className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:bg-blue-50 px-2 py-1 rounded transition-colors"
                            >
                                <Share2 size={10} />
                                Share
                            </button>
                        )}
                    </div>
                    <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45 shadow-sm"></div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default GeoHeatmap;