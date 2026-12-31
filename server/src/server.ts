import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoute from "./routes/auth.route.js";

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

const loginHits = new Map<string, number[]>();
const loginRateLimit = (req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip ?? "unknown";
  const now = Date.now();
  const hits = (loginHits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (hits.length >= 10) {
    return res.status(429).json({ success: false, message: "Too many login attempts" });
  }
  hits.push(now);
  loginHits.set(ip, hits);
  if (loginHits.size > 1000) {
    for (const [key, times] of loginHits) {
      if (!times.some((t) => now - t < 60_000)) loginHits.delete(key);
    }
  }
  next();
};

app.use("/auth/google", loginRateLimit);
app.use("/auth", authRoute);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ success: false, message: "Invalid JSON" });
  }
  console.error(err);
  return res.status(500).json({ success: false, message: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
