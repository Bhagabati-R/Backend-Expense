const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// --- Helper function: Generate JWT ---
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please add all fields' });
  }

  try {
    // 1. Check if user already exists (Normalize email to lowercase)
    const normalizedEmail = email.toLowerCase();
    const userExists = await db.query('SELECT * FROM users WHERE email = $1', [normalizedEmail]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    // 2. Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create user in database
    const newUser = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
      [name, normalizedEmail, hashedPassword]
    );

    const user = newUser.rows[0];

    // 4. Return success response with token
    res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      monthly_salary: user.monthly_salary,
      token: generateToken(user.id),
    });
  } catch (error) {
    if (error.code === '23505') { // Unique constraint violation
      return res.status(400).json({ message: 'Email already in use' });
    }
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please provide email and password' });
  }

  const normalizedEmail = email.toLowerCase();

  try {
    // 1. Find user by email
    const result = await db.query('SELECT * FROM users WHERE email = $1', [normalizedEmail]);
    const user = result.rows[0];

    // 2. Check if user exists and password matches
    if (user && (await bcrypt.compare(password, user.password_hash))) {
      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        monthly_salary: user.monthly_salary,
        token: generateToken(user.id),
      });
    } else {
      res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error during login' });
  }
};

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private (Requires Token)
const getMe = async (req, res) => {
  try {
    // req.user.id is set by our authMiddleware
    const result = await db.query('SELECT id, name, email, monthly_salary, created_at FROM users WHERE id = $1', [req.user.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching user data' });
  }
};

// @desc    Update user salary
// @route   PUT /api/auth/salary
// @access  Private
const updateSalary = async (req, res) => {
  const { salary } = req.body;
  
  if (salary === undefined || salary < 0) {
    return res.status(400).json({ message: 'Please provide a valid salary' });
  }

  try {
    const result = await db.query(
      'UPDATE users SET monthly_salary = $1 WHERE id = $2 RETURNING id, name, email, monthly_salary',
      [salary, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating salary' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateSalary,
};
