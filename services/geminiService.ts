import { GoogleGenAI } from "@google/genai";
import { SocialPost } from "../types";

// Safe API Key retrieval that works across different environments (Node, Vite, etc.) without crashing
const getApiKey = (): string | undefined => {
    try {
        // @ts-ignore - Process might not be defined in some browser environments
        return typeof process !== 'undefined' && process.env ? process.env.API_KEY : undefined;
    } catch (e) {
        return undefined;
    }
};

const getClient = () => {
    const apiKey = getApiKey();
    if (!apiKey) {
        throw new Error("API Key not found in environment variables");
    }
    return new GoogleGenAI({ apiKey });
};

// Helper to check network status
const isOnline = () => {
    if (typeof navigator !== 'undefined') {
        return navigator.onLine;
    }
    return true; // Default to true on server-side
};

// Mock Report Generator for Offline/Demo Mode
// Now enhanced to calculate REAL stats from the provided data
const generateMockReport = (posts: SocialPost[], timeRange: string): string => {
    const totalCount = posts.length;
    const relevantPosts = posts.filter(p => p.isRelevant);
    const relevantCount = relevantPosts.length;
    
    // Risk Stats
    const criticalCount = posts.filter(p => (p.riskScore || 0) > 70).length;
    const avgRisk = totalCount > 0 
        ? (posts.reduce((sum, p) => sum + (p.riskScore || 0), 0) / totalCount).toFixed(1)
        : '0';

    // Location Stats
    const locationCounts = posts
        .map(p => p.location)
        .filter(l => l && l !== 'Unknown')
        .reduce((acc, loc) => {
            acc[loc!] = (acc[loc!] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    
    const topLocations = Object.entries(locationCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([loc, count]) => `${loc} (${count})`)
        .join(', ');

    // Sentiment Stats
    const sentimentCounts = posts.reduce((acc, p) => {
        acc[p.sentiment || 'Neutral'] = (acc[p.sentiment || 'Neutral'] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    
    const negativePct = totalCount > 0 ? ((sentimentCounts['Negative'] || 0) / totalCount * 100).toFixed(1) : '0';
    const dominantSentiment = Number(negativePct) > 30 ? 'Concerned' : 'Stable';

    // Keyword Stats (Simple frequency)
    const allKeywords = posts.flatMap(p => p.detectedKeywords || []);
    const keywordCounts = allKeywords.reduce((acc, k) => {
        acc[k] = (acc[k] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    const topKeywords = Object.entries(keywordCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([k]) => k)
        .join(', ');

    return `### ${timeRange} Epidemiological Trend Analysis (Offline Mode)

**System Status**: Offline Simulation
**Date Generated**: ${new Date().toLocaleString()}
**Data Source**: Local Cache (${totalCount} records)

**Executive Summary**
The system is currently operating in offline mode. This analysis is derived deterministically from **${totalCount}** locally cached social media signals.
Overall Threat Level: **${criticalCount > 5 ? 'ELEVATED' : 'MODERATE'}**.

**Key Metrics**
- **Total Volume**: ${totalCount} posts processed.
- **Relevant Signals**: ${relevantCount} identified as health-related.
- **Critical Alerts**: ${criticalCount} posts flagged with high risk score (>70).
- **Average Risk Index**: ${avgRisk}/100.

**Emerging Clusters**
- **Geographic Hotspots**: Activity is highest in: ${topLocations || 'No specific clustering detected'}.
- **Trending Keywords**: ${topKeywords || 'None detected'}.

**Sentiment Analysis**
Public sentiment is currently **${dominantSentiment}**.
- Negative: ${sentimentCounts['Negative'] || 0} (${negativePct}%)
- Neutral: ${sentimentCounts['Neutral'] || 0}
- Positive: ${sentimentCounts['Positive'] || 0}

**Strategic Recommendations (Offline)**
1. **Manual Review**: Check "Live Surveillance" for the ${criticalCount} critical alerts.
2. **Data Backup**: Use the "Export Raw Data" feature to save the current dataset.
3. **Connectivity**: Restore internet access to enable predictive AI modeling.

*Note: This report was generated using the local rules engine because the AI service is unreachable.*`;
};

// Mock Chat Response for Offline/Demo Mode
const generateMockChatResponse = (message: string): string => {
    const lower = message.toLowerCase();
    
    if (lower.includes('flu') || lower.includes('fever') || lower.includes('symptom')) {
        return "Offline Assistant: I am detecting keywords related to symptoms in the local cache. Please check the Analytics tab for frequency charts.";
    }
    if (lower.includes('risk') || lower.includes('alert') || lower.includes('critical')) {
        return "Offline Assistant: High-risk posts are highlighted in red in the Live Feed. You can filter by 'Risk Score' to see them.";
    }
    if (lower.includes('export') || lower.includes('download')) {
        return "Offline Assistant: You can download reports and data even while offline. Look for the download button in the Reports section.";
    }
    if (lower.includes('hello') || lower.includes('hi')) {
        return "Offline Assistant: Hello! I am currently operating in offline mode. I can still help you navigate the dashboard data.";
    }
    
    return "Offline Assistant: I am currently offline and cannot access the generative AI model. However, your Dashboard and Live Feed are still fully functional with local data.";
};

export const analyzeTrendReport = async (posts: SocialPost[], timeRange: string): Promise<string> => {
    // 1. Immediate Offline Check
    if (!isOnline()) {
        console.log("Offline mode detected, generating mock report.");
        return generateMockReport(posts, timeRange);
    }

    try {
        const apiKey = getApiKey();
        if (!apiKey) {
            console.warn("API Key missing, returning mock report.");
            return generateMockReport(posts, timeRange);
        }

        const client = getClient();
        
        // Prepare a summary of the input data for the model
        const relevantPosts = posts.filter(p => p.isRelevant);
        const postSummaries = relevantPosts.map(p => 
            `- [${p.platform}] ${p.timestamp} - ${p.location || 'Unknown'}: "${p.content}" (Sentiment: ${p.sentiment})`
        ).join('\n');

        const prompt = `
        Act as the 'Analysis and Trend Detection Module' of a Disease Surveillance System.
        
        You are analyzing social media data for a ${timeRange} Epidemiological Report.
        
        Data Sample (recent relevant posts):
        ${postSummaries.substring(0, 15000)} // Truncate to avoid token limits if list is huge

        Please generate a comprehensive ${timeRange} Trend Analysis Report.
        
        The report must include:
        1. **Executive Summary**: High-level overview of health trends observed over the selected period (${timeRange}).
        2. **Emerging Clusters**: Identify specific diseases or symptoms that are trending up.
        3. **Location Impact**: List specific cities or regions mentioned in the data that are showing high activity.
        4. **Sentiment Analysis**: How is the public reacting? (e.g., Panic vs. Information seeking).
        5. **Predictive Outlook**: Based on the trajectory, what should health authorities expect next week?
        6. **Strategic Recommendations**: Concrete steps for intervention.

        Format the output in clean Markdown with clear headings. Use bold text for key metrics or warnings.
        `;

        const response = await client.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text || "Unable to generate report.";
    } catch (error) {
        console.error("Error generating report:", error);
        // Fallback to mock report on error to prevent UI breakage
        return generateMockReport(posts, timeRange);
    }
};

export const refinePostAnalysis = async (content: string): Promise<{ severity: 'Low' | 'Medium' | 'High' | 'Critical', isHealthEmergency: boolean, confidence: number }> => {
    // Offline Check
    if (!isOnline()) {
        // Simple offline heuristic
        const lower = content.toLowerCase();
        const criticalWords = ['death', 'severe', 'emergency', 'outbreak', 'fatal', 'died'];
        const isCritical = criticalWords.some(w => lower.includes(w));
        return {
            severity: isCritical ? 'Critical' : 'Medium',
            isHealthEmergency: isCritical,
            confidence: 0.8
        };
    }

    try {
        const apiKey = getApiKey();
        if (!apiKey) throw new Error("No API Key");

        const client = getClient();
        const prompt = `
        Analyze the following social media post text for PUBLIC HEALTH URGENCY.
        Post: "${content}"

        Determine:
        1. Severity: How severe is the health condition described? (Low = minor complaint, Critical = potential outbreak/fatality).
        2. Is it a Health Emergency? (True/False)
        3. Confidence: 0.0 to 1.0.

        Return JSON ONLY:
        {
            "severity": "Low" | "Medium" | "High" | "Critical",
            "isHealthEmergency": boolean,
            "confidence": number
        }
        `;

        const response = await client.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        const text = response.text;
        if (!text) throw new Error("No data");
        return JSON.parse(text);

    } catch (error) {
        // Fallback Mock Logic if API fails
        const lower = content.toLowerCase();
        const criticalWords = ['death', 'severe', 'emergency', 'outbreak', 'fatal'];
        const isCritical = criticalWords.some(w => lower.includes(w));
        return {
            severity: isCritical ? 'Critical' : 'Medium',
            isHealthEmergency: isCritical,
            confidence: 0.7
        };
    }
};

export const simulateIncomingPost = async (): Promise<SocialPost> => {
    // For simulation, we can often rely on local mock logic even if online, 
    // but using LLM gives better variety. If offline, use purely random generation.
    
    if (!isOnline()) {
        // Purely local random generator
        const platforms = ['X', 'Reddit', 'Facebook', 'Instagram', 'Inshorts', 'Way2News', 'LinkedIn', 'YouTube'];
        const randomPlatform = platforms[Math.floor(Math.random() * platforms.length)] as any;
        const isCritical = Math.random() > 0.8;
        const locations = ['New York', 'London', 'Mumbai', 'Tokyo', 'Berlin', 'Sydney'];
        const randomLoc = locations[Math.floor(Math.random() * locations.length)];

        return {
            id: Math.random().toString(36).substring(7),
            platform: randomPlatform,
            user: isCritical ? '@health_alert_bot' : '@user_' + Math.floor(Math.random() * 1000),
            content: isCritical 
                ? `OFFLINE SIMULATION: Urgent reports of high fever cases in ${randomLoc}. #outbreak` 
                : `Just enjoying the day in ${randomLoc}. No health issues here.`,
            timestamp: 'Just now',
            location: randomLoc,
            coordinates: { lat: 0, lng: 0 }, // Would need real geocoding lib for offline
            isRelevant: isCritical,
            sentiment: isCritical ? 'Negative' : 'Positive',
            detectedKeywords: isCritical ? ['fever', 'outbreak'] : [],
            riskScore: isCritical ? 85 : 5
        };
    }

    try {
        const apiKey = getApiKey();
        if (!apiKey) throw new Error("No API Key");

        const client = getClient();
        const prompt = `
        Generate a single, realistic social media post (JSON format) that might appear in a disease surveillance stream.
        It should be either relevant (someone mentioning symptoms like fever, cough, rash) or irrelevant (general chatter).
        Platforms: X, Reddit, Facebook, Instagram, Inshorts, Way2News, LinkedIn, YouTube.
        
        Return ONLY the JSON object with this schema:
        {
            "platform": "X" | "Reddit" | "Facebook" | "Instagram" | "Inshorts" | "Way2News" | "LinkedIn" | "YouTube",
            "user": "string",
            "content": "string",
            "location": "string (City, Country)",
            "coordinates": { "lat": number, "lng": number },
            "isRelevant": boolean,
            "sentiment": "Positive" | "Negative" | "Neutral",
            "detectedKeywords": ["string"],
            "riskScore": number // 0-100
        }
        
        Ensure coordinates are roughly accurate for the named location.
        `;

        const response = await client.models.generateContent({
             model: 'gemini-2.5-flash',
             contents: prompt,
             config: {
                responseMimeType: "application/json"
             }
        });

        const text = response.text;
        if (!text) throw new Error("No data returned");
        
        const data = JSON.parse(text);
        
        return {
            id: Math.random().toString(36).substring(7),
            timestamp: 'Just now',
            ...data
        };

    } catch (error) {
        // Robust Fallback
        const platforms = ['X', 'Reddit', 'Facebook', 'Instagram', 'Inshorts', 'Way2News', 'LinkedIn', 'YouTube'];
        const randomPlatform = platforms[Math.floor(Math.random() * platforms.length)] as any;
        const isCritical = Math.random() > 0.7;

        return {
            id: Math.random().toString(36).substring(7),
            platform: randomPlatform,
            user: isCritical ? '@health_monitor' : '@user_' + Math.floor(Math.random() * 1000),
            content: isCritical 
                ? 'Hearing reports of strange rashes and high fever in the downtown area. Anyone else? #outbreak' 
                : 'Beautiful weather today! Going for a run.',
            timestamp: 'Just now',
            location: isCritical ? 'Downtown Metro' : 'Unknown',
            coordinates: { lat: 0, lng: 0 },
            isRelevant: isCritical,
            sentiment: isCritical ? 'Negative' : 'Positive',
            detectedKeywords: isCritical ? ['rash', 'fever', 'outbreak'] : [],
            riskScore: isCritical ? 85 : 5
        };
    }
};

export const getChatResponse = async (message: string): Promise<string> => {
    // 1. Immediate Offline Check
    if (!isOnline()) {
        return generateMockChatResponse(message);
    }

    try {
        const apiKey = getApiKey();
        if (!apiKey) {
            return generateMockChatResponse(message);
        }

        const client = getClient();
        
        const chat = client.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: `You are the AI Assistant for the 'Disease Surveillance System Using Social Media Mining'. 
                Your role is to help public health officials navigate the dashboard, understand epidemiological terms, and interpret data patterns.
                
                The system has these features:
                1. Dashboard: Overview of stats.
                2. Live Surveillance: Real-time social media feed.
                3. Analytics: Charts and model performance.
                4. Reports: AI-generated situation reports.

                Keep answers concise, professional, and helpful. If asked for medical advice, disclaim that you are an AI and they should consult clinical data.`
            }
        });

        const result = await chat.sendMessage({ message });
        return result.text || "I'm sorry, I couldn't process that request.";
    } catch (error) {
        console.error("Error in chat:", error);
        return generateMockChatResponse(message);
    }
};