const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, query, param, validationResult } = require('express-validator');
const Lead = require('../models/Lead');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Basic protection against form-spam bots on the public endpoint
const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { error: 'Too many submissions from this device. Please try again later.' },
});

/**
 * POST /api/leads  (public)
 * Creates a new lead. Server-side validation is the real gate; the
 * client-side validation in the form is just for instant feedback.
 */
router.post(
  '/',
  submitLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
    body('budgetRange')
      .trim()
      .isIn(Lead.BUDGET_RANGES)
      .withMessage('Select a valid budget range'),
    body('message')
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Message must be 10-2000 characters'),
    // honeypot field - real users never fill this in, bots often do
    body('company').custom((value) => {
      if (value) throw new Error('Spam detected');
      return true;
    }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Please fix the highlighted fields',
        fieldErrors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
      });
    }

    try {
      const { name, email, budgetRange, message } = req.body;
      const lead = await Lead.create({
        name,
        email,
        budgetRange,
        message,
        sourceIp: req.ip,
      });
      res.status(201).json({ id: lead._id, message: 'Thanks — we got your message.' });
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  }
);

/**
 * GET /api/leads  (admin only)
 * Supports ?search=&status=&page=&limit=
 */
router.get(
  '/',
  requireAuth,
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('status').optional().isIn(['New', 'Contacted', 'Closed']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const page = req.query.page || 1;
    const limit = req.query.limit || 20;
    const filter = {};

    if (req.query.status) filter.status = req.query.status;

    if (req.query.search) {
      const q = req.query.search.trim();
      // regex search across name/email/message - simple and predictable for
      // a small admin tool (a $text index also exists if this needs to scale)
      const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: re }, { email: re }, { message: re }];
    }

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Lead.countDocuments(filter),
    ]);

    res.json({ leads, total, page, pages: Math.ceil(total / limit) || 1 });
  }
);

/**
 * PATCH /api/leads/:id/status  (admin only)
 */
router.patch(
  '/:id/status',
  requireAuth,
  [
    param('id').isMongoId().withMessage('Invalid lead id'),
    body('status').isIn(Lead.STATUSES).withMessage('Invalid status'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );

    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    res.json(lead);
  }
);

module.exports = router;
