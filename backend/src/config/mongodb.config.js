const mongoose = require('mongoose');

module.exports = async () => {
    try {
        mongoose.set('strictQuery', false);
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB!');
    } catch (error) {
        console.error('❌ Error connecting to MongoDB:', error);
        throw error;
    }
};