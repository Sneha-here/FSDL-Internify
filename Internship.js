const mongoose = require('mongoose');

const internshipSchema = new mongoose.Schema({
    title: { type: String, required: true },
    company: { type: String, required: true },
    location: { type: String, required: true },
    stipend: { type: Number, required: true },
    skills: [String],
    description: { type: String, required: true },
    requirements: [String],
    postedBy: { type: String, required: true }, // Recruiter email
    featured: { type: Boolean, default: false },
    verified: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Internship', internshipSchema);
