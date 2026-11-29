const express = require('express');
const { body, validationResult } = require('express-validator');
const {
  createTicket,
  getTickets,
  getTicketStats,
  getTicketById,
  updateTicket,
  deleteTicket,
  addComment,
} = require('../controllers/ticketController');
const { requireAuth } = require('../middleware/authMiddleware');
const {
  TICKET_STATUS,
  TICKET_PRIORITY,
  TICKET_CATEGORY,
} = require('../constants/ticketConstants');

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  next();
};

router.use(requireAuth);

router.get('/stats', getTicketStats);
router.get('/', getTickets);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3-150 characters'),
    body('description')
      .trim()
      .isLength({ min: 5, max: 3000 })
      .withMessage('Description must be at least 5 characters'),
    body('category')
      .optional()
      .isIn(Object.values(TICKET_CATEGORY))
      .withMessage('Invalid category'),
    body('priority')
      .optional()
      .isIn(Object.values(TICKET_PRIORITY))
      .withMessage('Invalid priority'),
    validate,
  ],
  createTicket
);

router.get('/:id', getTicketById);

router.patch(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 3, max: 150 }).withMessage('Invalid title'),
    body('description')
      .optional()
      .trim()
      .isLength({ min: 5, max: 3000 })
      .withMessage('Invalid description'),
    body('category').optional().isIn(Object.values(TICKET_CATEGORY)).withMessage('Invalid category'),
    body('priority').optional().isIn(Object.values(TICKET_PRIORITY)).withMessage('Invalid priority'),
    body('status').optional().isIn(Object.values(TICKET_STATUS)).withMessage('Invalid status'),
    validate,
  ],
  updateTicket
);

router.delete('/:id', deleteTicket);

router.post(
  '/:id/comments',
  [
    body('message')
      .trim()
      .isLength({ min: 1, max: 2000 })
      .withMessage('Comment cannot be empty'),
    validate,
  ],
  addComment
);

module.exports = router;
