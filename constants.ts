import { ModelPerformance, SocialPost } from './types';

export const APP_NAME = "Disease Surveillance System Using Social Media Mining";

// Data from TABLE 1 in the paper
export const MODEL_PERFORMANCE_DATA: ModelPerformance[] = [
  { model: 'Naïve Bayes', precision: 0.84, recall: 0.80, f1Score: 0.82, accuracy: 82 },
  { model: 'Logistic Regression', precision: 0.88, recall: 0.85, f1Score: 0.86, accuracy: 86 },
  { model: 'Random Forest', precision: 0.91, recall: 0.87, f1Score: 0.89, accuracy: 89 },
];

export const MOCK_POSTS: SocialPost[] = [
  {
    id: '1',
    platform: 'X',
    user: '@user123',
    content: 'Feeling terrible today, high fever and chills. #flu',
    timestamp: '2 mins ago',
    location: 'New York, USA',
    coordinates: { lat: 40.7128, lng: -74.0060 },
    isRelevant: true,
    sentiment: 'Negative',
    detectedKeywords: ['fever', 'chills', 'flu'],
    riskScore: 75
  },
  {
    id: '2',
    platform: 'Reddit',
    user: 'health_conscious',
    content: 'Just got my annual checkup, everything looks good!',
    timestamp: '5 mins ago',
    location: 'London, UK',
    coordinates: { lat: 51.5074, lng: -0.1278 },
    isRelevant: false,
    sentiment: 'Positive',
    detectedKeywords: ['checkup'],
    riskScore: 10
  },
  {
    id: '3',
    platform: 'Instagram',
    user: 'travel_blogger_jen',
    content: 'Back from Brazil! 🇧🇷🌴 But feeling super weak and have this weird rash on my arm. 🤒 Not the souvenir I wanted. #sick #travel',
    timestamp: '8 mins ago',
    location: 'Miami, FL',
    coordinates: { lat: 25.7617, lng: -80.1918 },
    isRelevant: true,
    sentiment: 'Negative',
    detectedKeywords: ['weak', 'rash', 'sick'],
    riskScore: 85
  },
  {
    id: '4',
    platform: 'Inshorts',
    user: 'NewsDesk',
    content: '60 words: Local authorities in Mumbai report a sudden spike in Dengue cases following heavy monsoons. Hospitals are on high alert.',
    timestamp: '10 mins ago',
    location: 'Mumbai, India',
    coordinates: { lat: 19.0760, lng: 72.8777 },
    isRelevant: true,
    sentiment: 'Negative',
    detectedKeywords: ['dengue', 'spike', 'hospitals'],
    riskScore: 90
  },
  {
    id: '5',
    platform: 'Way2News',
    user: 'Hyderabad_Reporter',
    content: 'Viral fever gripping the city? Many schools reporting low attendance due to students falling ill.',
    timestamp: '15 mins ago',
    location: 'Hyderabad, India',
    coordinates: { lat: 17.3850, lng: 78.4867 },
    isRelevant: true,
    sentiment: 'Neutral',
    detectedKeywords: ['viral fever', 'ill'],
    riskScore: 60
  },
  {
    id: '6',
    platform: 'X',
    user: '@news_bot',
    content: 'Breaking: Local sports team wins championship!',
    timestamp: '20 mins ago',
    location: 'Chicago, IL',
    coordinates: { lat: 41.8781, lng: -87.6298 },
    isRelevant: false,
    sentiment: 'Neutral',
    detectedKeywords: [],
    riskScore: 5
  },
  {
    id: '7',
    platform: 'Facebook',
    user: 'Sarah Jenkins',
    content: 'My whole family is coughing non-stop. Is there a bug going around?',
    timestamp: '25 mins ago',
    location: 'Seattle, WA',
    coordinates: { lat: 47.6062, lng: -122.3321 },
    isRelevant: true,
    sentiment: 'Negative',
    detectedKeywords: ['coughing', 'bug'],
    riskScore: 65
  }
];

export const CHART_COLORS = {
  primary: '#3b82f6', // Blue 500
  secondary: '#10b981', // Emerald 500
  accent: '#f59e0b', // Amber 500
  danger: '#ef4444', // Red 500
  background: '#1e293b', // Slate 800
};