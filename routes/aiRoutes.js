const express = require('express');
const router = express.Router();
const { extractExpense, generateInsights, chatAssistant } = require('../controllers/aiController');
const protect = require('../middleware/authMiddleware');

router.post('/extract', protect, extractExpense);
router.get('/insights', protect, generateInsights);
router.post('/chat', protect, chatAssistant);

module.exports = router;
