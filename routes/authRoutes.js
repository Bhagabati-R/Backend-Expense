const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getMe, updateSalary } = require('../controllers/authController');
const protect = require('../middleware/authMiddleware');

// Public routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Protected routes (requires valid JWT)
router.get('/me', protect, getMe);
router.put('/salary', protect, updateSalary);

module.exports = router;
