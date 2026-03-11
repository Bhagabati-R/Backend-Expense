const Goal = require('../models/Goal');

// @desc    Get all financial goals for the logged in user
// @route   GET /api/goals
const getGoals = async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.user.id }).sort({ deadline: 1 });
    res.status(200).json(goals);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching goals' });
  }
};

// @desc    Add a financial goal
// @route   POST /api/goals
const addGoal = async (req, res) => {
  const { name, target_amount, deadline } = req.body;
  if (!name || !target_amount || !deadline) {
    return res.status(400).json({ message: 'Name, target amount, and deadline are required' });
  }
  try {
    const goal = await Goal.create({
      userId: req.user.id,
      name,
      targetAmount: target_amount,
      deadline
    });
    res.status(201).json(goal);
  } catch (error) {
    res.status(500).json({ message: 'Server error adding goal' });
  }
};

// @desc    Delete a financial goal
// @route   DELETE /api/goals/:id
const deleteGoal = async (req, res) => {
  const { id } = req.params;
  try {
    const goal = await Goal.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!goal) {
      return res.status(404).json({ message: 'Goal not found or unauthorized' });
    }
    res.status(200).json({ id, message: 'Goal deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting goal' });
  }
};

module.exports = { getGoals, addGoal, deleteGoal };
