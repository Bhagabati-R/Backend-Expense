const express = require('express');
const router = express.Router();
const { getGoals, addGoal, deleteGoal } = require('../controllers/goalController');
const protect = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getGoals)
  .post(protect, addGoal);
  
router.route('/:id')
  .delete(protect, deleteGoal);

module.exports = router;
