const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  billingDate: {
    type: Number,
    default: 1,
    min: 1,
    max: 31
  },
  billingCycle: {
    type: String,
    default: 'monthly',
    enum: ['monthly', 'yearly', 'weekly']
  },
  category: {
    type: String,
    default: 'Subscription'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Create index for better query performance
subscriptionSchema.index({ userId: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
