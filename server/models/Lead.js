const mongoose = require('mongoose');

const BUDGET_RANGES = [
  'Under $1,000',
  '$1,000 - $5,000',
  '$5,000 - $15,000',
  '$15,000 - $50,000',
  '$50,000+',
];

const STATUSES = ['New', 'Contacted', 'Closed'];

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must be under 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      // simple, reliable RFC-5322-ish check; full validation also happens in the route layer
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    budgetRange: {
      type: String,
      required: [true, 'Budget range is required'],
      enum: {
        values: BUDGET_RANGES,
        message: 'Select a valid budget range',
      },
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      minlength: [10, 'Message must be at least 10 characters'],
      maxlength: [2000, 'Message must be under 2000 characters'],
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'New',
      index: true,
    },
    // lightweight anti-spam / audit trail, not shown in UI
    sourceIp: { type: String, select: false },
  },
  { timestamps: true }
);

// Supports the admin search box across name, email and message
leadSchema.index({ name: 'text', email: 'text', message: 'text' });

leadSchema.statics.BUDGET_RANGES = BUDGET_RANGES;
leadSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Lead', leadSchema);
