const express = require('express');
const router = express.Router();
const { getCropMarketStats, getMarketOpportunities, analyzeSupplyChain, draftMessage } = require('../controllers/marketController');
const { protect } = require('../middlewares/authMiddleware');

router.get('/stats/:crop', protect, getCropMarketStats);
router.get('/opportunities', protect, getMarketOpportunities);
router.post('/analyze-supply', protect, analyzeSupplyChain);
router.post('/draft-message', protect, draftMessage);

module.exports = router;
