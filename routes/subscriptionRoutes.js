const express = require('express');
const router = express.Router();
const { getSubscriptions, addSubscription, deleteSubscription, detectSubscriptions } = require('../controllers/subscriptionController');
const protect = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getSubscriptions)
  .post(protect, addSubscription);

router.get('/detect', protect, detectSubscriptions);

router.route('/:id')
  .delete(protect, deleteSubscription);

module.exports = router;
