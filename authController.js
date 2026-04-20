const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const mongoose = require('mongoose');

const generateToken = (id) => {
    const secret = process.env.JWT_SECRET || 'internify_fallback_secret_change_in_production';
    return jwt.sign({ id }, secret, { expiresIn: '30d' });
};

// @desc    Register user
// @route   POST /api/auth/signup
// @access  Public
const signup = asyncHandler(async (req, res) => {
    console.log("Signup API hit");
    const { name, email, password, role } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
        res.status(400);
        throw new Error('User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: role || 'student'
    });

    if (user) {
        res.status(201).json({
            success: true,
            token: generateToken(user._id),
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                skills: user.skills
            }
        });
    } else {
        res.status(400);
        throw new Error('Invalid user data');
    }
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
    console.log("Login API hit");
    // 1. ADD ERROR HANDLING: Check DB connection explicitly
    if (mongoose.connection.readyState !== 1) {
        res.status(503);
        throw new Error('Database connection is currently unavailable. Please try again later.');
    }

    const { email, password } = req.body;

    // 2. FIX LOGIN QUERY: Use await inside async handler
    const user = await User.findOne({ email });
    if (user && (await bcrypt.compare(password, user.password))) {
        res.json({
            success: true,
            token: generateToken(user._id),
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                skills: user.skills,
                analytics: user.analytics
            }
        });
    } else {
        res.status(401);
        throw new Error('Invalid email or password');
    }
});

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
});

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        user.name = req.body.name || user.name;
        user.skills = req.body.skills || user.skills;
        
        if (req.body.analytics) {
            user.analytics = { ...user.analytics, ...req.body.analytics };
        }

        const updatedUser = await user.save();
        res.json({
            _id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
            skills: updatedUser.skills,
            analytics: updatedUser.analytics
        });
    } else {
        res.status(404);
        throw new Error('User not found');
    }
});

module.exports = { signup, login, getMe, updateProfile };
