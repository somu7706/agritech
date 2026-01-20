const Analysis = require('../models/Analysis');
const CropDisease = require('../models/CropDisease');
const { formatResponse } = require('../utils/responseFormatter');
const path = require('path');
const fs = require('fs');
const aiService = require('../services/aiService');

// @desc    Analyze crop image (AI-Based)
// @route   POST /api/crop/analyze
// @access  Private
exports.analyzeCrop = async (req, res, next) => {
    try {
        if (!req.file) {
            res.status(400);
            throw new Error('Please upload an image');
        }

        const filePath = req.file.path;
        const mimeType = req.file.mimetype;

        // Read file as base64
        const imageBuffer = fs.readFileSync(filePath);
        const imageBase64 = imageBuffer.toString('base64');

        // Call Gemini Vision via aiService (Hybrid: ML first, then AI)
        const aiResult = await aiService.generateImageAnalysis(imageBase64, mimeType, filePath);

        // Save to History (Handle Guest Mode)
        const farmerId = req.user ? req.user.id : '000000000000000000000000'; // Dummy ID for Guest

        let analysis;
        try {
            analysis = await Analysis.create({
                farmerId: farmerId,
                imageUrl: `/uploads/${req.file.filename}`,
                cropName: aiResult.cropName,
                diseaseName: aiResult.diseaseName,
                severity: aiResult.severity,
                confidence: aiResult.confidence,
                results: {
                    symptoms: aiResult.results.symptoms,
                    remedies: aiResult.results.remedies,
                    prevention: aiResult.results.prevention
                }
            });
        } catch (dbError) {
            console.warn("Failed to save analysis to history (likely Guest mode or Schema mismatch):", dbError.message);
            // Non-blocking: Still return the AI result
            analysis = aiResult;
        }

        res.status(200).json(formatResponse(true, 'Analysis complete', analysis));
    } catch (error) {
        next(error);
    }
};

// @desc    Get analysis history
// @route   GET /api/crop/history
// @access  Private
exports.getHistory = async (req, res, next) => {
    try {
        const history = await Analysis.find({ farmerId: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json(formatResponse(true, 'History retrieved', history));
    } catch (error) {
        next(error);
    }
};
