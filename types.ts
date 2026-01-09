export enum RiskLevel {
  LOW = 'Low',
  MODERATE = 'Moderate',
  HIGH = 'High',
  CRITICAL = 'Critical'
}

export type UserRole = 'Admin' | 'Analyst' | 'Viewer';

export interface User {
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface SocialPost {
  id: string;
  platform: 'X' | 'Reddit' | 'Facebook' | 'Instagram' | 'Inshorts' | 'Way2News' | 'LinkedIn' | 'YouTube';
  user: string;
  content: string;
  timestamp: string;
  location?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  isRelevant: boolean;
  sentiment?: 'Positive' | 'Negative' | 'Neutral';
  detectedKeywords?: string[];
  riskScore?: number; // 0-100
  refinedAnalysis?: {
    severity: 'Low' | 'Medium' | 'High' | 'Critical';
    isHealthEmergency: boolean;
    confidence: number; // 0-1
  };
}

export interface DiseaseStat {
  name: string;
  count: number;
  trend: 'up' | 'down' | 'stable';
}

export interface ModelPerformance {
  model: string;
  precision: number;
  recall: number;
  f1Score: number;
  accuracy: number;
}