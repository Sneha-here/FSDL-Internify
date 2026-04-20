const asyncHandler = require('express-async-handler');
const Application = require('../models/Application');

// @desc    Submit application
// @route   POST /api/applications
// @access  Private (Student)
const submitApplication = asyncHandler(async (req, res) => {
    const { internId, jobTitle, company, postedBy, reason, resumeName, matchScore } = req.body;

    const existingApp = await Application.findOne({ internId, userEmail: req.user.email });
    if (existingApp) {
        res.status(400);
        throw new Error('Already applied to this internship');
    }

    const application = await Application.create({
        internId,
        jobTitle,
        company,
        postedBy,
        userEmail: req.user.email,
        name: req.user.name,
        date: new Date().toLocaleDateString(),
        reason,
        resumeName,
        matchScore
    });

    res.status(201).json(application);
});

// @desc    Get applications (User-specific or Recruiter-specific)
// @route   GET /api/applications
// @access  Private
const getApplications = asyncHandler(async (req, res) => {
    let applications;
    if (req.user.role === 'recruiter') {
        applications = await Application.find({ postedBy: req.user.email });
    } else {
        applications = await Application.find({ userEmail: req.user.email });
    }
    res.json(applications);
});

// @desc    Update application status
// @route   PATCH /api/applications/:id
// @access  Private (Recruiter)
const updateApplicationStatus = asyncHandler(async (req, res) => {
    const application = await Application.findById(req.params.id);

    if (application) {
        if (application.postedBy !== req.user.email) {
            res.status(403);
            throw new Error('Not authorized to update this specific application');
        }
        application.status = req.body.status || application.status;
        const updatedApp = await application.save();
        res.json(updatedApp);
    } else {
        res.status(404);
        throw new Error('Application not found');
    }
});

// @desc    Clear all recruiter applications
// @route   DELETE /api/applications/recruiter/clear
// @access  Private (Recruiter)
const clearRecruiterApps = asyncHandler(async (req, res) => {
    await Application.deleteMany({ postedBy: req.user.email });
    res.json({ message: 'All applications cleared' });
});

module.exports = { submitApplication, getApplications, updateApplicationStatus, clearRecruiterApps };
