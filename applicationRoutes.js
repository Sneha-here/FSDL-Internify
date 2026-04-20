const express = require('express');
const router = express.Router();
const { 
    submitApplication, 
    getApplications, 
    updateApplicationStatus,
    clearRecruiterApps 
} = require('../controllers/applicationController');
const { protect, recruiterOnly } = require('../middleware/auth');

router.post('/', protect, submitApplication);
router.get('/', protect, getApplications);
router.patch('/:id', protect, recruiterOnly, updateApplicationStatus);
router.delete('/recruiter/clear', protect, recruiterOnly, clearRecruiterApps);

module.exports = router;
