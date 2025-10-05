const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB সফলভাবে সংযুক্ত হয়েছে: ${conn.connection.host}`);
  } catch (error) {
    console.error(`ডেটাবেস সংযোগে সমস্যা: ${error.message}`);
    process.exit(1); // সমস্যা হলে প্রসেস বন্ধ করে দিন
  }
};

module.exports = connectDB;
