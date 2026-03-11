const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    trim: true
    // Removed unique: true to allow same username with different emails
  },
  email: {
    type: String,
    required: true,
    unique: true, // This already creates an index
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  salary: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// No need to create email index again - unique: true already does it

module.exports = mongoose.model('User', userSchema);
