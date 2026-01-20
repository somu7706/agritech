const aiService = require('../services/aiService');
const ttsService = require('../services/ttsService');
const { formatResponse } = require('../utils/responseFormatter');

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
const handleCopilotQuery = async (req, res, next) => {
    console.log("DEBUG: handleCopilotQuery called:", req.body);
    try {
        const { text, state, district, season, crop } = req.body;

        if (!text) {
            return res.status(400).json(formatResponse(false, 'Query text is required'));
        }

        // Call the Abstracted AI Service
        const aiResponse = await aiService.generateAgriAdvice({
            text,
            state,
            district,
            season,
            crop
        });

        res.status(200).json(formatResponse(true, 'AI Guidance retrieved', aiResponse));

    } catch (error) {
        console.error("Copilot Controller Error:", error);
        res.status(503).json(formatResponse(false, 'AI Service currently unavailable.', { error: error.message }));
    }
};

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
