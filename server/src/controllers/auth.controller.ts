import { CookieOptions, Request, Response } from "express";
import { auth } from "../config/firebase.js";
import { prisma } from "../config/prisma.js";

interface googleAuthBody {
  firebaseToken: string;
}

const secure = process.env.NODE_ENV === "production" || process.env.SECURE === "true";
if (process.env.SAME_SITE === "none" && !secure) {
  throw new Error("SAME_SITE=none requires SECURE=true");
}

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure,
  sameSite: process.env.SAME_SITE === "none" ? "none" : "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

export const googleAuth = async (
  req: Request<{}, {}, googleAuthBody>,
  res: Response,
) => {
  try {
    const { firebaseToken } = req.body;
    if (!firebaseToken || typeof firebaseToken !== "string") {
      return res
        .status(400)
        .json({ success: false, message: "Firebase token is required" });
    }

    const decodedToken = await auth.verifyIdToken(firebaseToken, true);

    const {
      uid: firebaseUid,
      email,
      name,
      picture,
      email_verified,
    } = decodedToken;
    if (!email || !email_verified) {
      return res
        .status(400)
        .json({ success: false, message: "Verified email is required" });
    }

    const user = await prisma.user.upsert({
      where: { firebaseUid },
      update: {
        email,
        name: name || null,
        photoUrl: picture || null,
      },
      create: {
        firebaseUid,
        email,
        name: name || null,
        photoUrl: picture || null,
      },
    });

    const cookieSession = await auth.createSessionCookie(firebaseToken, {
      expiresIn: cookieOptions.maxAge!,
    });

    res.cookie("token", cookieSession, cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Google login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        photoUrl: user.photoUrl,
        role: user.role,
        tripCoins: user.tripCoins,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Google authentication failed",
    });
  }
};

export const logOut = async (req: Request, res: Response) => {
  const sessionCookie = req.cookies?.token;
  if (sessionCookie) {
    try {
      const decodedToken = await auth.verifySessionCookie(sessionCookie);
      await auth.revokeRefreshTokens(decodedToken.uid);
    } catch (error) {
      console.error(error);
    }
  }
  res.clearCookie("token", cookieOptions);
  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

export const getCurrentUser = async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(400).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const { id, name, email, photoUrl, role, tripCoins } = req.user;
  return res.status(200).json({
    success: true,
    user: {
      id,
      name,
      email,
      photoUrl,
      role,
      tripCoins,
    },
  });
};
