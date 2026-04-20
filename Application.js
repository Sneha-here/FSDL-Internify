const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
    internId: { type: String, required: true },
    jobTitle: { type: String, required: true },
    company: { type: String, required: true },
    postedBy: { type: String, required: true }, // Recruiter email
    userEmail: { type: String, required: true }, // Student email
    name: { type: String, required: true },
    date: { type: String, required: true },
    status: { 
        type: String, 
        enum: ['Applied', 'Shortlisted', 'Accepted', 'Rejected'], 
        default: 'Applied' 
    },
    reason: { type: String },
    resumeName: { type: String },
    matchScore: { type: Number }
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);
