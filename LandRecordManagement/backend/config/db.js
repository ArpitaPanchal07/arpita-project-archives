import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // ✅ conn.connection use karo — ye guaranteed ready hai
    try {
      await conn.connection.collection('lands').dropIndex('landId_1');
      console.log('✅ Old broken landId index dropped!');
    } catch(e) {
      console.log('ℹ️ Index already clean:', e.message);
    }

  } catch (error) {
    console.log(error);
    process.exit(1);
  }
};

export default connectDB;