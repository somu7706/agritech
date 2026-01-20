const Groq = require("groq-sdk");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Constants
const PROVIDERS = {
    GROQ: 'groq',
    OLLAMA: 'ollama',
    GEMINI: 'gemini'
};

// System Prompt Template
const getSystemPrompt = (context) => `
You are an expert Agricultural AI Assistant for Indian farmers.
Your goal is to provide accurate, practical, and scientific farming advice.

**Context:**
- Location: ${context.district}, ${context.state}
- Season: ${context.season}
- Crop of Interest: ${context.crop || 'General'}
- User Query: "${context.text}"

**Strict Instructions:**
1. **Language & Tone:** Identify the language of the user's query (e.g., Telugu, Hindi, English). Respond in the **SAME LANGUAGE**. Using simple, farmer-friendly terms.
2. **Scope:** ONLY answer agriculture-related queries (crops, soil, weather, market, schemes, diseases). If the query is unrelated (e.g., politics, movies), polite decline and say you only know about farming.
3. **Safety:** Do NOT recommend banned chemicals. Suggest organic alternatives where possible.
4. **Format:** You MUST output your response in valid JSON format ONLY. Do not wrap in markdown code blocks like \`\`\`json. Just the raw JSON string.

**JSON Structure:**
{
  "language": "english|telugu|hindi|etc",
  "intent": "crop_advice|disease|market|weather|general",
  "answer": "The main response text to display to the user. Follow the mandatory structure: Problem Summary, Context, Analysis, Recommendations, Precautions.",
  "suggested_actions": ["Short action 1", "Short action 2", "Short action 3" (max 3)]
}
`;

class AiService {
    constructor() {
        this.provider = process.env.AI_PROVIDER || PROVIDERS.GEMINI;
        this.apiKey = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY;

        // Initialize Gemini
        if (this.provider === PROVIDERS.GEMINI) {
            const key = process.env.GEMINI_API_KEY;
            if (!key) console.warn("WARNING: GEMINI_API_KEY is missing.");
            this.genAI = new GoogleGenerativeAI(key);
            this.model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            this.visionModel = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); // Vision capable
        }

        // Initialize Groq
        else if (this.provider === PROVIDERS.GROQ) {
            if (!this.apiKey) console.warn("WARNING: GROQ_API_KEY is missing.");
            this.groq = new Groq({ apiKey: this.apiKey });
            this.textModel = "llama-3.3-70b-versatile";
            this.visionModel = "llama-3.2-11b-vision-preview"; // 90b-preview often decommissioned
        }
    }

    async generateAgriAdvice(context) {
        if (this.provider === PROVIDERS.GEMINI) {
            return this.callGemini(context);
        }
        if (this.provider === PROVIDERS.GROQ) {
            return this.callGroq(context);
        }
        throw new Error(`Unsupported/Configured AI Provider: ${this.provider}`);
    }

    async callGemini(context) {
        try {
            const prompt = getSystemPrompt(context) + "\nUser Query: " + context.text;
            const result = await this.model.generateContent(prompt);
            const response = result.response;
            const text = response.text();
            return this.parseResponse(text);
        } catch (error) {
            console.error("Gemini API Error:", error.message);
            return {
                language: "english",
                intent: "general",
                answer: `AI Error: ${error.message}. Please check API Key.`,
                suggested_actions: ["Retry"]
            };
        }
    }

    async callGroq(context) {
        try {
            const prompt = getSystemPrompt(context);
            const chatCompletion = await this.groq.chat.completions.create({
                messages: [
                    { role: "system", content: prompt },
                    { role: "user", content: context.text }
                ],
                model: this.textModel,
                temperature: 0.2, // Low temp for factual responses
                response_format: { type: "json_object" } // Force JSON
            });

            return this.parseResponse(chatCompletion.choices[0]?.message?.content);
        } catch (error) {
            console.error("Groq API Error:", error.message);
            return {
                language: "english",
                intent: "general",
                answer: `Groq AI Error: ${error.message}. Please check API Key.`,
                suggested_actions: ["Retry"]
            };
        }
    }

    async generateImageAnalysis(imagePart, mimeType, imageFilePath) {
        let mlResult = null;

        // 1. Try ML Prediction First
        if (imageFilePath) {
            console.log("Attempting ML Service prediction...");
            try {
                const mlAdapter = require('./mlAdapter');
                mlResult = await mlAdapter.predictDisease(imageFilePath);
            } catch (e) {
                console.log("ML Service failed cleanly:", e.message);
            }
        }

        // 2. Prepare Prompt based on ML Result
        let prompt;
        if (mlResult && mlResult.success && mlResult.prediction !== "Analysis Pending Integration") {
            // ML Success: Ask AI to EXPLAIN the valid ML result
            prompt = `
            You are an expert agricultural pathologist.
            A specialized ML model has analyzed this crop image and detected:
            - Disease/Condition: "${mlResult.prediction}"
            - Confidence: ${mlResult.confidence * 100}%
            
            Your task is to EXPLAIN this finding to a farmer.
            1. Confirm if the visual evidence in the image matches this diagnosis.
            2. Provide symptoms, remedies, and prevention methods for "${mlResult.prediction}".
            3. If the visual evidence strongly contradicts the ML model, politely correct it.

            Return a STRICT JSON object:
            {
                "cropName": "Identified Crop",
                "diseaseName": "${mlResult.prediction}",
                "severity": ${mlResult.severity || 50},
                "confidence": ${mlResult.confidence * 100},
                "results": {
                    "symptoms": ["symptom 1", "symptom 2"],
                    "remedies": ["remedy 1", "remedy 2"],
                    "prevention": ["prevention 1", "prevention 2"]
                }
            }
            `;
        } else {
            // Fallback: ML failed or not ready -> Use AI Vision for prediction
            console.log("ML Service unavailable or pending. Using AI Vision Fallback.");
            prompt = `
                Analyze this agricultural crop image.
                Strictly identify the crop, any disease/pest, and health status.
                
                Return a STRICT JSON object with this structure:
                {
                  "cropName": "Name of crop",
                  "diseaseName": "Specific disease name or 'Healthy'",
                  "severity": 0 to 100 (percentage),
                  "confidence": 0 to 100 (percentage),
                  "results": {
                    "symptoms": ["symptom 1", "symptom 2"],
                    "remedies": ["remedy 1", "remedy 2"],
                    "prevention": ["prevention 1", "prevention 2"]
                  }
                }
                If no crop is detected, set cropName to 'Unknown' and diseaseName to 'Not a crop'.
                `;
        }

        if (this.provider === PROVIDERS.GEMINI) {
            try {
                const image = {
                    inlineData: {
                        data: imagePart,
                        mimeType: mimeType
                    }
                };

                const result = await this.visionModel.generateContent([prompt, image]);
                const response = result.response;
                const text = response.text();
                return this.parseResponse(text);

            } catch (error) {
                console.error("Gemini Vision Error:", error);
                return this.getErrorResponse(error.message);
            }
        }

        if (this.provider === PROVIDERS.GROQ) {
            try {
                // Provide Base64 image to Groq Vision
                const chatCompletion = await this.groq.chat.completions.create({
                    messages: [
                        {
                            role: "user",
                            content: [
                                { type: "text", text: prompt },
                                {
                                    type: "image_url",
                                    image_url: {
                                        url: `data:${mimeType};base64,${imagePart}`
                                    }
                                }
                            ]
                        }
                    ],
                    model: this.visionModel,
                    response_format: { type: "json_object" }
                });

                return this.parseResponse(chatCompletion.choices[0]?.message?.content);

            } catch (error) {
                console.error("Groq Vision Error:", error);
                return this.getErrorResponse(error.message);
            }
        }
        throw new Error("Vision analysis currently only supports Gemini or Groq Provider.");
    }

    async generateFertilizerPlan(context) {
        // ... (ML check same as before) ...
        // 1. Try ML Service
        try {
            const mlAdapter = require('./mlAdapter');
            const mlResult = await mlAdapter.predictFertilizer(context);

            if (mlResult && mlResult.status !== 'dataset_not_provided' && mlResult.plan) {
                console.log("Using ML Fertilizer Plan");
                return mlResult.plan;
            }
        } catch (e) {
            console.log("ML Fertilizer Check Failed, falling back to Groq");
        }


        const prompt = `
            You are an expert agronomist. 
            Create a specialized fertilizer plan for:
            - Crop: ${context.crop || 'Unknown'}
            - Stage: ${context.growthStage || 'General'}
            - Soil: ${context.soilType || 'General'}
            
            NOTE: No local soil dataset was found, so provide general BEST PRACTICES based on the parameters.
            
            Return a RAW JSON ARRAY ONLY (no markdown) of objects:
            [
              {
                "name": "Fertilizer Name",
                "dosage": "Amount per acre",
                "type": "Organic/Chemical",
                "timing": "When to apply",
                "npk": "N-P-K value",
                "safety": "Safety precaution",
                "stage": "${context.growthStage}"
              }
            ]
            `;

        if (this.provider === PROVIDERS.GEMINI) {
            try {
                const result = await this.model.generateContent(prompt);
                return this.parseResponse(result.response.text());
            } catch (e) { return []; }
        }

        // Groq Fallback
        try {
            const chatCompletion = await this.groq.chat.completions.create({
                messages: [{ role: "user", content: prompt }],
                model: this.textModel,
                response_format: { type: "json_object" }
            });

            const result = JSON.parse(chatCompletion.choices[0]?.message?.content);
            if (Array.isArray(result)) return result;
            if (result.plan) return result.plan;
            if (result.fertilizers) return result.fertilizers;

            return result;

        } catch (error) {
            console.error("Groq Fertilizer Error:", error.message);
            return [];
        }
    }

    async generateCropRecommendations(context) {
        // ... (ML check same as before) ...
        // 1. Try ML Service
        try {
            const mlAdapter = require('./mlAdapter');
            const mlResult = await mlAdapter.predictYield(context);

            if (mlResult && mlResult.status !== 'dataset_not_provided' && mlResult.crops) {
                return mlResult.crops;
            }
        } catch (e) {
            console.log("ML Yield Check Failed, falling back to Groq");
        }

        const prompt = `
            Recommend 3 profitable crops for:
            - Location: ${context.district}, ${context.state}
            - Season: ${context.season}
            
            NOTE: This is an AI estimate as local yield datasets are unavailable.
            
            Return a RAW JSON ARRAY ONLY of objects:
            [
              {
                "name": "Crop Name",
                "profit": "Estimated Profit per acre",
                "risk": "High/Medium/Low",
                "water": "High/Medium/Low",
                "soil": "Preferred Soil",
                "description": "Short reason why",
                "icon": "Emoji"
              }
            ]
        `;

        if (this.provider === PROVIDERS.GEMINI) {
            try {
                const result = await this.model.generateContent(prompt);
                return this.parseResponse(result.response.text());
            } catch (e) { return []; }
        }

        try {
            const chatCompletion = await this.groq.chat.completions.create({
                messages: [{ role: "user", content: prompt }],
                model: this.textModel,
                response_format: { type: "json_object" }
            });

            const result = JSON.parse(chatCompletion.choices[0]?.message?.content);
            if (Array.isArray(result)) return result;
            if (result.crops) return result.crops;
            if (result.recommendations) return result.recommendations;
            return result;

        } catch (error) {
            console.error("Groq Recommendations Error:", error.message);
            return [];
        }
    }

    async generateDashboardAlerts(context) {
        const prompt = `
        You are an intelligent agricultural monitoring system.
        Generate 3-4 URGENT "Real-Time" alerts for a farmer in:
        - Location: ${context.district || 'Guntur'}, ${context.state || 'Andhra Pradesh'}
        - Date: ${new Date().toDateString()}
        - Season: ${context.season || 'Kharif'}
        
        Create REALISTIC alerts based on current weather patterns, crop seasons, and market trends for this region.
        Include diverse types: 'weather', 'pest', 'disease', 'market', 'irrigation'.
        
        Return a RAW JSON ARRAY of objects:
        [
          {
            "type": "weather|pest|disease|market|irrigation",
            "title": "Short, punchy title (e.g., 'Heavy Rain expected')",
            "message": "Detailed actionable advice (2 sentences).",
            "severity": "critical|warning|info"
          }
        ]
        `;

        if (this.provider === PROVIDERS.GEMINI) {
            try {
                const result = await this.model.generateContent(prompt);
                const text = result.response.text();
                const parsed = this.parseResponse(text);
                return Array.isArray(parsed) ? parsed : (parsed.alerts || []);
            } catch (e) {
                console.error("Gemini Alerts Error:", e);
                return [];
            }
        }

        // Groq Fallback
        try {
            const chatCompletion = await this.groq.chat.completions.create({
                messages: [{ role: "user", content: prompt }],
                model: this.textModel,
                response_format: { type: "json_object" }
            });

            const result = JSON.parse(chatCompletion.choices[0]?.message?.content);
            if (Array.isArray(result)) return result;
            return result.alerts || [];

        } catch (error) {
            console.error("Groq Alerts Error:", error.message);
            return [];
        }
    }

    getErrorResponse(errorMsg = "") {
        return {
            cropName: "Unknown Crop",
            diseaseName: "Error",
            severity: 0,
            confidence: 0,
            results: {
                symptoms: ["Analysis failed.", `Details: ${errorMsg}`],
                remedies: ["Try again later.", "Check server logs."],
                prevention: []
            }
        };
    }

    parseResponse(text) {
        if (!text) return {};
        try {
            // First try direct parse
            return JSON.parse(text);
        } catch (e) {
            console.warn("JSON Parse Failed, returning raw text wrapper:", e);
            // Try cleaning markdown
            const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
            try { return JSON.parse(clean); } catch (e2) {
                // Even cleaner attempt for Gemini which sometimes adds extra text
                const jsonMatch = clean.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    try { return JSON.parse(jsonMatch[0]); } catch (e3) { }
                }
                const arrayMatch = clean.match(/\[[\s\S]*\]/);
                if (arrayMatch) {
                    try { return JSON.parse(arrayMatch[0]); } catch (e3) { }
                }

                return {
                    language: "english",
                    intent: "general",
                    answer: text || "Error processing response",
                    suggested_actions: ["Ask Again"]
                };
            }
        }
    }
    async analyzeMarketSupplyDemand(crop, shortageRegion) {
        const prompt = `
        You are an agricultural market intelligence expert.
        Problem: There is a severe SHORTAGE of "${crop}" in "${shortageRegion}".
        
        Task: Identify SURPLUS regions where this crop is likely abundant right now (based on season/geography) and suggest a supply chain.
        
        Return a RAW JSON OBJECT:
        {
            "crop": "${crop}",
            "shortage_region": "${shortageRegion}",
            "suggested_supply_regions": [
                {
                    "region": "State/District Name",
                    "confidence": "High/Medium",
                    "distance_km": "Approx Distance",
                    "reason": "Why this region has surplus (e.g., Harvest season involved)"
                }
            ],
            "logistics_advice": "Actionable transport advice (e.g., Use cold chain, fast route)",
            "risk_analysis": ["Risk 1", "Risk 2"],
            "ai_estimated": true
        }
        `;

        if (this.provider === PROVIDERS.GEMINI) {
            try {
                const result = await this.model.generateContent(prompt);
                return this.parseResponse(result.response.text());
            } catch (e) { return this.getErrorResponse(e.message); }
        }

        try {
            const chatCompletion = await this.groq.chat.completions.create({
                messages: [{ role: "user", content: prompt }],
                model: this.textModel,
                response_format: { type: "json_object" }
            });
            return this.parseResponse(chatCompletion.choices[0]?.message?.content);
        } catch (error) {
            console.error("Groq Market Analysis Error:", error.message);
            return this.getErrorResponse(error.message);
        }
    }

    async draftDealerMessage(context) {
        const prompt = `
        Draft a professional yet friendly message for a farmer to send to a dealer/buyer.
        Context:
        - Farmer Location: ${context.location}
        - Crop: ${context.crop}
        - Quantity: ${context.quantity}
        - Expected Price: ${context.price}
        
        Task: Create 3 versions of the message in a JSON object.
        1. English (Professional)
        2. Hindi (Polite/Formal) - script in Devanagari
        3. Telugu (Polite/Formal) - script in Telugu
        
        Return RAW JSON:
        {
            "english": "Message string...",
            "hindi": "Message string...",
            "telugu": "Message string..."
        }
        `;

        if (this.provider === PROVIDERS.GEMINI) {
            try {
                const result = await this.model.generateContent(prompt);
                return this.parseResponse(result.response.text());
            } catch (e) { return {}; }
        }

        try {
            const chatCompletion = await this.groq.chat.completions.create({
                messages: [{ role: "user", content: prompt }],
                model: this.textModel,
                response_format: { type: "json_object" }
            });
            return this.parseResponse(chatCompletion.choices[0]?.message?.content);
        } catch (error) {
            return {};
        }
    }
}

module.exports = new AiService();

// System Prompt Template

