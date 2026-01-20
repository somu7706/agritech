const express = require('express');
const router = express.Router();
const copilotController = require('../controllers/copilotController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/query', copilotController.handleCopilotQuery);
router.post('/tts', copilotController.handleTTS);
router.post('/fertilizer', copilotController.handleFertilizerAdvice);
router.post('/recommend-crops', copilotController.handleCropRecommendations);

module.exports = router;
