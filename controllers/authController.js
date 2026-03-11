const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const connectDB = require('../config/db');

// --- Helper function: Generate JWT ---
const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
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
    // Ensure database connection
    await connectDB();
    
    // 1. Check if email already exists (email must be unique)
    const normalizedEmail = email.toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail }).lean();
    if (userExists) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    // Note: Username can be duplicate with different emails (allowed)

    // 2. Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create user in database
    const user = await User.create({
      username: name,
      email: normalizedEmail,
      password: hashedPassword
    });

    // 4. Return success response with token
    res.status(201).json({
      id: user._id,
      name: user.username,
      email: user.email,
      monthly_salary: user.salary,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.code === 11000) { // Duplicate key error
      // Check which field caused the duplicate
      if (error.keyPattern && error.keyPattern.email) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      return res.status(400).json({ message: 'Duplicate entry detected' });
    }
    res.status(500).json({ message: 'Server error during registration', error: error.message });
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
    // Ensure database connection
    await connectDB();
    
    // 1. Find user by email (use lean() for better performance)
    const user = await User.findOne({ email: normalizedEmail }).lean();

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // 2. Check if password matches
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (isPasswordValid) {
      res.json({
        id: user._id,
        name: user.username,
        email: user.email,
        monthly_salary: user.salary,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login', error: error.message });
  }
};

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private (Requires Token)
const getMe = async (req, res) => {
  try {
    // req.user.id is set by our authMiddleware
    const user = await User.findById(req.user.id).select('-password').lean();
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      id: user._id,
      name: user.username,
      email: user.email,
      monthly_salary: user.salary,
      created_at: user.createdAt
    });
  } catch (error) {
    console.error('Get user error:', error);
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
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { salary },
      { new: true }
    ).select('-password').lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      id: user._id,
      name: user.username,
      email: user.email,
      monthly_salary: user.salary
    });
  } catch (error) {
    console.error('Update salary error:', error);
    res.status(500).json({ message: 'Server error updating salary' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateSalary,
};
