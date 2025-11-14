import mongoose from "mongoose";

export const connectDb = async (url) => {
  try {
    const { connection } = await mongoose.connect(url);
    console.log(`database is connected at ${connection.port}`.bgBlue);
  } catch (e) {
    console.log("something went wrong in database connection".bgRed);
  }
};
