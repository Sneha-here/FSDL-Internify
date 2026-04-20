const express = require('express');
const router = express.Router();
const { getInternships, postInternship, deleteInternship, getRecommendedInternships } = require('../controllers/internshipController');
const { protect, recruiterOnly } = require('../middleware/auth');

router.route('/').get(getInternships).post(protect, recruiterOnly, postInternship);
router.get('/recommended/:userId', getRecommendedInternships);
router.delete('/:id', protect, recruiterOnly, deleteInternship);

module.exports = router;
