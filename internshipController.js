const asyncHandler = require('express-async-handler');
const Internship = require('../models/Internship');
const User = require('../models/User');
const Application = require('../models/Application');

// @desc    Get all internships
// @route   GET /api/internships
// @access  Public
const getInternships = asyncHandler(async (req, res) => {
    const internships = await Internship.find({}).sort({ createdAt: -1 });
    res.json(internships);
});

// @desc    Post new internship
// @route   POST /api/internships
// @access  Private (Recruiter)
const postInternship = asyncHandler(async (req, res) => {
    console.log("POST BODY:", req.body);
    const { title, companyName, company, location, stipend, skills, description, requirements } = req.body;

    const internship = await Internship.create({
        title,
        company: company || companyName, // Map either field for robustness
        location,
        stipend: Number(stipend),
        skills: Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim()),
        description,
        requirements: Array.isArray(requirements) ? requirements : ["Standard requirements"],
        postedBy: req.user.email
    });

    console.log("Saved Internship:", internship);
    res.status(201).json(internship);
});

// @desc    Delete internship
// @route   DELETE /api/internships/:id
// @access  Private (Recruiter)
const deleteInternship = asyncHandler(async (req, res) => {
    const internship = await Internship.findById(req.params.id);

    if (internship) {
        if (internship.postedBy !== req.user.email) {
            res.status(403);
            throw new Error('Not authorized to delete this posting');
        }
        await internship.deleteOne();
        res.json({ message: 'Internship removed' });
    } else {
        res.status(404);
        throw new Error('Internship not found');
    }
});

// @desc    Get recommended internships for user
// @route   GET /api/internships/recommended/:userId
// @access  Public
const getRecommendedInternships = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.userId || req.user?._id);
    const internships = await Internship.find({});
    
    if (!user) {
        return res.json(internships);
    }

    const userSkills = user.skills ? user.skills.toLowerCase().split(',').map(s => s.trim()) : [];
    
    // Sort logic
    const recommended = internships.map(intern => {
        let matchScore = 0;
        const requiredSkills = intern.skills ? intern.skills.map(s => s.toLowerCase().trim()) : [];
        if (requiredSkills.length > 0 && userSkills.length > 0) {
            const matchedSkills = userSkills.filter(s => requiredSkills.includes(s));
            matchScore = Math.round((matchedSkills.length / requiredSkills.length) * 100);
        }
        return {
            ...intern.toObject(),
            matchScore,
            isRecommended: matchScore >= 40
        };
    }).sort((a, b) => b.matchScore - a.matchScore);

    res.json(recommended);
});

module.exports = { getInternships, postInternship, deleteInternship, getRecommendedInternships };
