require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/internify';

async function inspectData() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');
        
        const Internship = mongoose.connection.collection('internships');
        const Application = mongoose.connection.collection('applications');
        const User = mongoose.connection.collection('users');

        const internships = await Internship.find({}).toArray();
        console.log('--- Internships ---');
        internships.forEach(i => console.log(`Title: ${i.title}, Company: ${i.company}, PostedBy: ${i.postedBy}`));

        const applications = await Application.find({}).toArray();
        console.log('\n--- Applications ---');
        applications.forEach(a => console.log(`Job: ${a.jobTitle}, UserEmail: ${a.userEmail}, PostedBy (Recruiter): ${a.postedBy}`));

        const users = await User.find({}).toArray();
        console.log('\n--- Users ---');
        users.forEach(u => console.log(`Name: ${u.name}, Email: ${u.email}, Role: ${u.role}`));

        await mongoose.disconnect();
    } catch (err) {
        console.error('Error:', err);
    }
}

inspectData();
