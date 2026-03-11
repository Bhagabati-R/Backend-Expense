const db = require('../config/db');

// @desc    Get all subscriptions for the logged in user
// @route   GET /api/subscriptions
const getSubscriptions = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, name, amount, billing_cycle, created_at FROM subscriptions WHERE user_id = $1 ORDER BY created_at DESC', 
      [req.user.id]
    );
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching subscriptions' });
  }
};

// @desc    Add a subscription
// @route   POST /api/subscriptions
const addSubscription = async (req, res) => {
  const { name, amount, billing_cycle } = req.body;
  if (!name || !amount) {
    return res.status(400).json({ message: 'Name and amount are required' });
  }
  try {
    const result = await db.query(
      'INSERT INTO subscriptions (user_id, name, amount, billing_cycle) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user.id, name, amount, billing_cycle || 'monthly']
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error adding subscription' });
  }
};

// @desc    Delete a subscription
// @route   DELETE /api/subscriptions/:id
const deleteSubscription = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM subscriptions WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id]);
    if (result.rows.length === 0) {
        return res.status(404).json({ message: 'Subscription not found or unauthorized' });
    }
    res.status(200).json({ id: parseInt(id), message: 'Subscription deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting subscription' });
  }
};

// @desc    Detect recurring expenses that could be subscriptions
// @route   GET /api/subscriptions/detect
const detectSubscriptions = async (req, res) => {
    try {
        // Query to find expenses with same description and amount occurring multiple times
        const result = await db.query(`
            SELECT description, amount, category, COUNT(*) as frequency
            FROM expenses
            WHERE user_id = $1
            GROUP BY description, amount, category
            HAVING COUNT(*) >= 2
            ORDER BY frequency DESC
        `, [req.user.id]);
        
        res.status(200).json(result.rows);
    } catch (error) {
        res.status(500).json({ message: 'Server error detecting subscriptions' });
    }
};

module.exports = { getSubscriptions, addSubscription, deleteSubscription, detectSubscriptions };
