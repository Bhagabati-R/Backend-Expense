const Expense = require('../models/Expense');

// @desc    Get all expenses for the logged in user
// @route   GET /api/expenses
const getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.user.id })
      .sort({ date: -1 })
      .lean();
    res.status(200).json(expenses);
  } catch (error) {
    console.error('Get expenses error:', error);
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
    const expense = await Expense.create({
      userId: req.user.id,
      amount,
      category,
      date,
      description,
      mood,
      location
    });
    res.status(201).json(expense);
  } catch (error) {
    console.error('Add expense error:', error);
    res.status(500).json({ message: 'Server error adding expense' });
  }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
const updateExpense = async (req, res) => {
  const { id } = req.params;
  const { amount, category, date, description, mood, location } = req.body;
  
  try {
    // Verify ownership and update in one query
    const expense = await Expense.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { 
        ...(amount !== undefined && { amount }),
        ...(category && { category }),
        ...(date && { date }),
        ...(description !== undefined && { description }),
        ...(mood !== undefined && { mood }),
        ...(location !== undefined && { location })
      },
      { new: true }
    ).lean();

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found or unauthorized' });
    }

    res.status(200).json(expense);
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({ message: 'Server error updating expense' });
  }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
const deleteExpense = async (req, res) => {
  const { id } = req.params;
  try {
    const expense = await Expense.findOneAndDelete({ _id: id, userId: req.user.id }).lean();
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found or unauthorized' });
    }
    res.status(200).json({ id, message: 'Expense deleted' });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({ message: 'Server error deleting expense' });
  }
};

module.exports = { getExpenses, addExpense, updateExpense, deleteExpense };
