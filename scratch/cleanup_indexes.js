const mongoose = require('mongoose');
const MONGODB_URI = 'mongodb://localhost:27017/internify';

async function cleanupIndexes() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');
        
        const collection = mongoose.connection.collection('applications');
        const indexes = await collection.indexes();
        console.log('Current Indexes:', JSON.stringify(indexes, null, 2));

        // Attempt to drop the problematic index
        // The error mentioned "userId_1_internshipId_1"
        try {
            await collection.dropIndex('userId_1_internshipId_1');
            console.log('Successfully dropped index: userId_1_internshipId_1');
        } catch (e) {
            console.log('Index userId_1_internshipId_1 not found or already dropped.');
        }

        // Also check for "userId_1_internshipId_1" naming variations
        try {
            await collection.dropIndex('userId_1_internshipId_1');
        } catch (e) {}

        await mongoose.disconnect();
        console.log('Done');
    } catch (err) {
        console.error('Error:', err);
    }
}

cleanupIndexes();
