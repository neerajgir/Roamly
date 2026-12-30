import "dotenv/config";
import express, { type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoute from "./routes/auth.route.js";
import { redis } from "./config/redis.js";

if (!process.env.CLIENT_URL) {
  throw new Error("CLIENT_URL is missing");
}

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
const PORT = Number(process.env.PORT || 5000);

app.get("/", (req: Request, res: Response) => {
  res.json({ message: "Server is running!" });
});

app.use("/auth", authRoute);
redis.ping()
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
