const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['student', 'recruiter'], default: 'student' },
    skills: { type: String, default: '' },
    analytics: {
        viewed: { type: Number, default: 0 },
        applied: { type: Number, default: 0 },
        scores: [Number],
        dates: [String]
    }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
