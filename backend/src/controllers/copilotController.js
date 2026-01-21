const aiService = require('../services/aiService');
const ttsService = require('../services/ttsService');
const { formatResponse } = require('../utils/responseFormatter');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parse/sync');

// ==========================================
// LOAD DATASETS (Market, Schemes, Chatbot)
// ==========================================
let marketData = [];
let schemesData = [];
let chatbotConfig = { intents: [], fallback_response: {} };

try {
    const dataDir = path.join(__dirname, '../../../CHATBOT'); // Adjusted path: copilot -> src -> backend -> root -> CHATBOT
    const mlDir = path.join(__dirname, '../../../ml_service/datasets/market');

    // 1. Load Market CSV
    const csvPath = path.join(mlDir, 'market_prices.csv');
    if (fs.existsSync(csvPath)) {
        marketData = csv.parse(fs.readFileSync(csvPath, 'utf-8'), { columns: true, skip_empty_lines: true });
        console.log(`✅ Loaded ${marketData.length} market records.`);
    }

    // 2. Load Schemes JSON
    const schemesPath = path.join(dataDir, 'schemes.json');
    if (fs.existsSync(schemesPath)) {
        schemesData = JSON.parse(fs.readFileSync(schemesPath, 'utf-8'));
        console.log(`✅ Loaded ${schemesData.length} schemes.`);
    }

    // 3. Load Chatbot Training Data
    const trainingPath = path.join(dataDir, 'voice_bot_training_data.json');
    if (fs.existsSync(trainingPath)) {
        chatbotConfig = JSON.parse(fs.readFileSync(trainingPath, 'utf-8'));
        console.log(`✅ Loaded Chatbot Config: ${chatbotConfig.intents.length} intents.`);
    }

} catch (err) {
    console.error("❌ Error loading datasets:", err.message);
}

// Helper to find price in CSV
function findMarketPrice(crop, location) {
    if (!marketData.length || !crop) return null;
    const cropRegex = new RegExp(crop, 'i');
    const locRegex = location ? new RegExp(location, 'i') : null;
    let matches = marketData.filter(row => cropRegex.test(row.Commodity));
    if (locRegex) {
        const locMatches = matches.filter(row => locRegex.test(row.Market));
        if (locMatches.length > 0) matches = locMatches;
    }
    matches.sort((a, b) => new Date(b.Date) - new Date(a.Date));
    return matches.length > 0 ? matches[0] : null;
}

// Helper to find Schemes
function findSchemes(state, crop) {
    if (!schemesData.length) return [];
    return schemesData.filter(s => {
        const stateMatch = !state || s.states.some(st => st.toLowerCase().includes(state.toLowerCase()));
        const cropMatch = !crop || s.eligible_crops.some(c => c.toLowerCase().includes(crop.toLowerCase()));
        return stateMatch && cropMatch;
    }).slice(0, 3); // Return top 3
}

// @desc    Convert text to speech
// @route   POST /api/ai/copilot/tts
// @access  Private
const handleTTS = async (req, res, next) => {
    console.log("DEBUG: handleTTS blocked:", req.body);
    try {
        const { text } = req.body;
        if (!text) {
            return res.status(400).json(formatResponse(false, 'Text is required'));
        }

        const audioStream = await ttsService.generateAudioStream(text);

        res.setHeader('Content-Type', 'audio/mpeg');
        audioStream.pipe(res);
    } catch (error) {
        console.error("TTS Controller Error:", error);
        res.status(500).json(formatResponse(false, 'TTS failed'));
    }
};

// @desc    Handle AI Copilot query using AI Service Abstraction
// @route   POST /api/ai/copilot/query
// @access  Private
// @desc    Handle AI Copilot query using Rule-Based Engine + AI Fallback
// @route   POST /api/ai/copilot/query
// @access  Private
// @desc    Handle AI Copilot query using Rule-Based Engine + AI Fallback
// @route   POST /api/ai/copilot/query
// @access  Private
const handleCopilotQuery = async (req, res, next) => {
    try {
        const { text, state, district, season, crop } = req.body;

        if (!text) {
            return res.status(400).json(formatResponse(false, 'Query text is required'));
        }

        const query = text.toLowerCase().trim();
        let lang = req.body.language || 'english';

        // 1. Language Auto-Detection
        if (lang === 'english' || !lang) {
            if (/[\u0C00-\u0C7F]/.test(query)) lang = 'telugu';
            else if (/[\u0900-\u097F]/.test(query)) lang = 'hindi';
        }

        // 2. Dynamic Intent Classification (Using chatbotConfig)
        let intent = 'unsupported';

        // Ensure chatbotConfig is loaded
        if (chatbotConfig && chatbotConfig.intents) {
            for (const intentObj of chatbotConfig.intents) {
                // Check English keywords
                if (intentObj.keywords.english && intentObj.keywords.english.some(kw => query.includes(kw))) {
                    intent = intentObj.id;
                    break;
                }
                // Check Telugu keywords
                if (intentObj.keywords.telugu && intentObj.keywords.telugu.some(kw => query.includes(kw))) {
                    intent = intentObj.id;
                    break;
                }
                // Check Hindi keywords
                if (intentObj.keywords.hindi && intentObj.keywords.hindi.some(kw => query.includes(kw))) {
                    intent = intentObj.id;
                    break;
                }
            }
        }

        // 3. Response Generation
        if (intent !== 'unsupported') {
            const guidance = getGuidance(intent, lang, district, season, crop, text, state); // Added state
            return res.status(200).json(formatResponse(true, 'Guidance retrieved', {
                language: lang.toLowerCase(),
                intent: intent,
                answer: guidance.answer,
                suggested_actions: guidance.actions,
                debug: {
                    configLoaded: chatbotConfig ? chatbotConfig.intents.length : 0,
                    dataDir: path.join(__dirname, '../../../CHATBOT')
                }
            }));
        }

        // 4. Fallback to AI Service for Unsupported Intents
        if (query.match(/^(hi|hello|namaste|help)/)) {
            // ... (existing greeting logic)
        }

        console.log("Intent unsupported by rules, fallback to AI Service...");

        try {
            const aiResponse = await aiService.generateAgriAdvice({ text, state, district, season, crop });
            // Inject debug info here too
            aiResponse.debug = {
                configLoaded: chatbotConfig ? chatbotConfig.intents.length : 0,
                testedPath: path.join(__dirname, '../../../CHATBOT'),
                query: query,
                marketDataCount: marketData.length
            };
            res.status(200).json(formatResponse(true, 'AI Guidance retrieved', aiResponse));
        } catch (aiError) {
            return res.status(200).json(formatResponse(true, 'Guidance retrieved', {
                language: lang.toLowerCase(),
                intent: 'greeting',
                answer: lang === 'telugu' ? "నమస్కారం! నేను అగ్రి అసిస్టెంట్." : "Hello! I am NEW BOT.",
                suggested_actions: ['Schemes', 'Market Prices', 'Crop Tips']
            }));
        }

        console.log("Intent unsupported by rules, fallback to AI Service...");

        try {
            const aiResponse = await aiService.generateAgriAdvice({ text, state, district, season, crop });
            res.status(200).json(formatResponse(true, 'AI Guidance retrieved', aiResponse));
        } catch (aiError) {
            console.error("AI Service Failed, using graceful fallback");
            // Use fallback from config if available
            const fb = chatbotConfig.fallback_response || {};
            const fbMsg = fb[lang] || fb['english'] || "Service temporarily unavailable.";

            res.status(200).json(formatResponse(true, 'Guidance retrieved (Offline)', {
                language: lang.toLowerCase(),
                intent: 'general_fallback',
                answer: fbMsg,
                suggested_actions: ['Schemes', 'Crop Advice', 'Market Prices']
            }));
        }

    } catch (error) {
        console.error("Copilot Controller Error:", error);
        res.status(503).json(formatResponse(false, 'AI Service currently unavailable.', { error: error.message }));
    }
};

// 6. Context-Aware Guidance Function (Dynamic)
function getGuidance(intent, lang, district, season, crop, originalText, state) {
    const isEnglish = lang === 'english';
    const isHindi = lang === 'hindi';
    const isTelugu = lang === 'telugu';

    const location = district || (isEnglish ? 'your district' : isHindi ? 'आपका जिला' : 'మీ జిల్లా');

    // Find intent config from loaded JSON
    const intentConfig = chatbotConfig.intents ? chatbotConfig.intents.find(i => i.id === intent) : null;

    let answer = "";
    let actions = ["Menu"];

    // A. SPECIAL LOGIC FOR SCHEMES (Using schemesData)
    if (intent === 'schemes') {
        const relevantSchemes = findSchemes(state, crop);
        if (relevantSchemes.length > 0) {
            const names = relevantSchemes.map(s => s.scheme_name).join(", ");
            answer = isTelugu
                ? `మీ కోసం కొన్ని పథకాలు: ${names}. సందర్శించండి: క్షేత్ర అధికారి.`
                : isHindi
                    ? `आपके लिए कुछ योजनाएं: ${names}. संपर्क करें: कृषि अधिकारी.`
                    : `Found relevant schemes for you: ${names}. Please check eligibility at your local office.`;
            actions = ["Check Eligibility", "Apply"];
            return { answer, actions };
        }
    }

    // B. SPECIAL LOGIC FOR MARKET (Using marketData)
    if (intent === 'market_economics') {
        const priceData = findMarketPrice(crop, district);
        if (priceData) {
            answer = isTelugu
                ? `ప్రస్తుతం ${priceData.Market} మార్కెట్లో ${priceData.Commodity} ధర క్వింటాల్‌కు ₹${priceData.Modal_Price} గా ఉంది.`
                : isHindi
                    ? `${priceData.Market} मंडी में ${priceData.Commodity} का भाव ₹${priceData.Modal_Price} प्रति क्विंटल है.`
                    : `The current price of ${priceData.Commodity} in ${priceData.Market} is ₹${priceData.Modal_Price}/quintal.`;
            actions = ["Price Trends", "Sell Now"];
            return { answer, actions };
        }
    }

    // C. GENERIC RESPONSE FROM JSON (Template Filling)
    if (intentConfig && intentConfig.sample_responses) {
        const rawResponse = intentConfig.sample_responses[lang] || intentConfig.sample_responses['english'];
        if (rawResponse) {
            // Simple template replacement
            answer = rawResponse.replace('${location}', location).replace('${crop}', crop || 'crop');
            // If the JSON didn't have placeholders but we want to be safe, logic handles it.
            // (The current JSON doesn't seem to use placeholders like ${location}, it has static text, but we support it if needed)
        }

        // Generate generic actions
        actions = ["More Info", "Related Topics"];
    }

    // Default if nothing found checks
    if (!answer) {
        answer = isEnglish ? "I have information on this topic. Please visit the dashboard." : "నాకు సమాచారం ఉంది.";
    }

    return { answer, actions };
}

// @desc    Get Fertilizer Plan (AI)
// @route   POST /api/ai/copilot/fertilizer
// @access  Private
const handleFertilizerAdvice = async (req, res, next) => {
    try {
        const { crop, growthStage, district, state } = req.body;
        const result = await aiService.generateFertilizerPlan({ crop, growthStage, district, state });
        res.status(200).json(formatResponse(true, 'Fertilizer plan generated', result));
    } catch (error) {
        next(error);
    }
};

// @desc    Get Crop Recommendations (AI)
// @route   POST /api/ai/copilot/recommend-crops
// @access  Private
const handleCropRecommendations = async (req, res, next) => {
    try {
        const { district, state, season } = req.body;
        const result = await aiService.generateCropRecommendations({ district, state, season });
        res.status(200).json(formatResponse(true, 'Crop recommendations generated', result));
    } catch (error) {
        next(error);
    }
};

module.exports = { handleCopilotQuery, handleTTS, handleFertilizerAdvice, handleCropRecommendations };
