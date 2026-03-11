const db = require('../config/db');

// @desc    Get all financial goals for the logged in user
// @route   GET /api/goals
const getGoals = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, name, target_amount, deadline, created_at FROM financial_goals WHERE user_id = $1 ORDER BY deadline ASC', [req.user.id]
    );
    res.status(200).json(result.rows);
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
    const result = await db.query(
      'INSERT INTO financial_goals (user_id, name, target_amount, deadline) VALUES ($1, $2, $3, $4) RETURNING id, name, target_amount, deadline, created_at',
      [req.user.id, name, target_amount, deadline]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error adding goal' });
  }
};

// @desc    Delete a financial goal
// @route   DELETE /api/goals/:id
const deleteGoal = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM financial_goals WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id]);
    if (result.rows.length === 0) {
        return res.status(404).json({ message: 'Goal not found or unauthorized' });
    }
    res.status(200).json({ id: parseInt(id), message: 'Goal deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting goal' });
  }
};

module.exports = { getGoals, addGoal, deleteGoal };
