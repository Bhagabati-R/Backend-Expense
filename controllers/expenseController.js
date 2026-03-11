const db = require('../config/db');

// @desc    Get all expenses for the logged in user
// @route   GET /api/expenses
const getExpenses = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, amount, category, date, description, mood, location, created_at FROM expenses WHERE user_id = $1 ORDER BY date DESC', [req.user.id]
    );
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching expenses' });
  }
};

// @desc    Add expense
// @route   POST /api/expenses
const addExpense = async (req, res) => {
  const { amount, category, date, description, mood, location } = req.body;
  if (!amount || !category || !date) {
    return res.status(400).json({ message: 'Amount, category, and date are required' });
  }
  try {
    const result = await db.query(
      'INSERT INTO expenses (user_id, amount, category, date, description, mood, location) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, amount, category, date, description, mood, location, created_at',
      [req.user.id, amount, category, date, description, mood, location]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error adding expense' });
  }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
const updateExpense = async (req, res) => {
  const { id } = req.params;
  const { amount, category, date, description, mood, location } = req.body;
  
  try {
    // Verify ownership
    const expense = await db.query('SELECT * FROM expenses WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (expense.rows.length === 0) {
        return res.status(404).json({ message: 'Expense not found or unauthorized' });
    }
  
    const result = await db.query(
      'UPDATE expenses SET amount = $1, category = $2, date = $3, description = $4, mood = $5, location = $6 WHERE id = $7 RETURNING id, amount, category, date, description, mood, location, created_at',
      [
          amount !== undefined ? amount : expense.rows[0].amount, 
          category || expense.rows[0].category, 
          date || expense.rows[0].date, 
          description !== undefined ? description : expense.rows[0].description, 
          mood !== undefined ? mood : expense.rows[0].mood,
          location !== undefined ? location : expense.rows[0].location,
          id
      ]
    );
    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating expense' });
  }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
const deleteExpense = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM expenses WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id]);
    if (result.rows.length === 0) {
        return res.status(404).json({ message: 'Expense not found or unauthorized' });
    }
    res.status(200).json({ id: parseInt(id), message: 'Expense deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting expense' });
  }
};

module.exports = { getExpenses, addExpense, updateExpense, deleteExpense };
