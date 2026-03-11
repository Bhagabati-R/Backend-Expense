const Subscription = require('../models/Subscription');
const Expense = require('../models/Expense');

// @desc    Get all subscriptions for the logged in user
// @route   GET /api/subscriptions
const getSubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json(subscriptions);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching subscriptions' });
  }
};

// @desc    Add a subscription
// @route   POST /api/subscriptions
const addSubscription = async (req, res) => {
  const { name, amount, billing_cycle, billing_date } = req.body;
  if (!name || !amount) {
    return res.status(400).json({ message: 'Name and amount are required' });
  }
  try {
    const subscription = await Subscription.create({
      userId: req.user.id,
      name,
      amount,
      billingDate: billing_date || 1,
      billingCycle: billing_cycle || 'monthly'
    });
    res.status(201).json(subscription);
  } catch (error) {
    res.status(500).json({ message: 'Server error adding subscription' });
  }
};

// @desc    Delete a subscription
// @route   DELETE /api/subscriptions/:id
const deleteSubscription = async (req, res) => {
  const { id } = req.params;
  try {
    const subscription = await Subscription.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!subscription) {
      return res.status(404).json({ message: 'Subscription not found or unauthorized' });
    }
    res.status(200).json({ id, message: 'Subscription deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting subscription' });
  }
};

// @desc    Detect recurring expenses that could be subscriptions
// @route   GET /api/subscriptions/detect
const detectSubscriptions = async (req, res) => {
  try {
    // Aggregate to find expenses with same description and amount occurring multiple times
    const recurring = await Expense.aggregate([
      { $match: { userId: req.user.id } },
      {
        $group: {
          _id: { description: '$description', amount: '$amount', category: '$category' },
          frequency: { $sum: 1 }
        }
      },
      { $match: { frequency: { $gte: 2 } } },
      { $sort: { frequency: -1 } },
      {
        $project: {
          _id: 0,
          description: '$_id.description',
          amount: '$_id.amount',
          category: '$_id.category',
          frequency: 1
        }
      }
    ]);
    
    res.status(200).json(recurring);
  } catch (error) {
    res.status(500).json({ message: 'Server error detecting subscriptions' });
  }
};

module.exports = { getSubscriptions, addSubscription, deleteSubscription, detectSubscriptions };
