import mongoose from "mongoose";

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DATABASE || "daily_brew";

  if (!uri) {
    throw new Error("MONGODB_URI is missing in backend/.env");
  }

  await mongoose.connect(uri, { dbName });
  console.log(`Connected to MongoDB Atlas (database: ${dbName})`);
  return mongoose.connection;
}

