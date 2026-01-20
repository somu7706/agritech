const Alert = require('../models/Alert');
const { formatResponse } = require('../utils/responseFormatter');
const aiService = require('../services/aiService');

// @desc    Get alerts for farmer
// @route   GET /api/alerts
// @access  Private
exports.getAlerts = async (req, res, next) => {
    try {
        const alerts = await Alert.find({ farmerId: req.user.id }).sort({ createdAt: -1 });

        // If no alerts found (or maybe refresh logic?), generate via AI
        if (alerts.length === 0) {
            console.log("No existing alerts. Generating Real-Time AI Alerts...");

            // Context could come from User Profile, for now default
            const context = {
                district: req.user.district || 'Guntur',
                state: req.user.state || 'Andhra Pradesh',
                season: 'Rabi' // Could be dynamic
            };

            const aiAlerts = await aiService.generateDashboardAlerts(context);

            // Save to DB
            const savedAlerts = [];
            for (const alertData of aiAlerts) {
                const newAlert = await Alert.create({
                    farmerId: req.user.id,
                    type: alertData.type.toLowerCase(), // Ensure lowercase match with frontend
                    title: alertData.title,
                    message: alertData.message,
                    severity: alertData.severity,
                    isRead: false
                });
                savedAlerts.push(newAlert);
            }

            return res.status(200).json(formatResponse(true, 'Real-time Alerts generated', savedAlerts));
        }

        res.status(200).json(formatResponse(true, 'Alerts retrieved', alerts));
    } catch (error) {
        next(error);
    }
};

// @desc    Mark alert as read
// @route   POST /api/alerts/:id/read
// @access  Private
exports.markAsRead = async (req, res, next) => {
    try {
        const alert = await Alert.findOneAndUpdate(
            { _id: req.params.id, farmerId: req.user.id },
            { isRead: true },
            { new: true }
        );

        res.status(200).json(formatResponse(true, 'Alert marked as read', alert));
    } catch (error) {
        next(error);
    }
};
