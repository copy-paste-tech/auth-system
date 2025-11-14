import express from "express";
import { configDotenv } from "dotenv";
import cors from "cors";
import colors from "colors";
import cookieParser from "cookie-parser";
import { connectDb } from "./config/db.js";
import userRouter from "./routes/user.routes.js";
configDotenv();
const PORT = process.env.PORT || 4000;
const app = express();
connectDb(process.env.MONGO_URL);
app.use(cors("*"));
app.use(express.json());
app.use(cookieParser());
app.use("/api/v1", userRouter);
app.get("/health", (req, res) => {
  try {
    res.status(200).json({
      message: "server is running",
      status: true,
      status_code: 200,
    });
  } catch (e) {
    res.status(500).json({
      message: "internal server error",
      status: false,
    });
  }
});

app.listen(PORT, () => {
  console.log(`server is running at ${PORT}`.bgBlue);
});
