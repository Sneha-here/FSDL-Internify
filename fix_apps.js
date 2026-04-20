require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/internify';

async function fixApplications() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');
        
        const Internship = mongoose.connection.collection('internships');
        const Application = mongoose.connection.collection('applications');

        const applications = await Application.find({ postedBy: 'recruiter@internify.local' }).toArray();
        console.log(`Found ${applications.length} applications with placeholder email.`);

        for (const app of applications) {
            // Find the internship to get the real postedBy
            const internship = await Internship.findOne({ _id: app.internId });
            if (internship && internship.postedBy) {
                console.log(`Updating app ${app._id} for "${app.jobTitle}" with real recruiter: ${internship.postedBy}`);
                await Application.updateOne({ _id: app._id }, { $set: { postedBy: internship.postedBy } });
            } else {
                console.log(`Could not find recruiter for internship ID ${app.internId} - leaving as is.`);
            }
        }

        await mongoose.disconnect();
        console.log('Update complete.');
    } catch (err) {
        console.error('Error:', err);
    }
}

fixApplications();
