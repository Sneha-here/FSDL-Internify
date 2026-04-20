const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
    title: { type: String, required: true },
    image: { type: String, required: true },
    skills: [String],
    duration: { type: String, required: true },
    level: { type: String, required: true, enum: ['Beginner', 'Intermediate', 'Advanced'] }
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);
