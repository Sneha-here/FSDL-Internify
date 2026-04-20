require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const internshipRoutes = require('./routes/internshipRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const courseRoutes = require('./routes/courseRoutes');
const resumeRoutes = require('./routes/resumeRoutes');

const app = express();

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(express.json());
app.use(cors({
    origin: [
        "http://localhost:3000",
        "http://localhost:5000",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5000"
    ],
    credentials: true
}));
console.log("CORS enabled for multiple localhost origins");
app.use(helmet({ contentSecurityPolicy: false }));

// ── API Routes (MUST come before static middleware) ─────────────────────────
// This ensures /api/* calls always receive JSON, never intercepted by static files.
app.use('/api/auth', authRoutes);
app.use('/api/internships', internshipRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/resume', resumeRoutes);

// API health check — always returns JSON
app.get('/api', (req, res) => {
    res.json({ status: 'ok', message: 'Internify API is running', version: '1.0.0' });
});

// Catch unknown /api routes — return JSON 404, never HTML
app.use('/api', (req, res) => {
    res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
});

// ── Static Frontend Files ───────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../')));

// SPA fallback — serve index.html for all non-API, non-static routes
app.use((req, res, next) => {
    // Only send index.html for browser navigation requests (not API)
    if (!req.originalUrl.startsWith('/api')) {
        res.sendFile(path.join(__dirname, '../index.html'));
    } else {
        next();
    }
});

// ── Database ────────────────────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/internify';
// ── Global Error Handler ────────────────────────────────────────────────────
app.use((err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({
        message: err.message,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
});

const PORT = process.env.PORT || 5000;

mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000, 
})
    .then(() => {
        console.log('✅ Connected to MongoDB Atlas');
        
        // Start server AFTER database connection is established
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error('❌ MongoDB Connection Error:', err.message);
        // Do not start server if database fails
        process.exit(1);
    });
