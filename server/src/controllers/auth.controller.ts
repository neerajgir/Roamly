import { CookieOptions, Request, Response } from "express";
import { auth } from "../config/firebase.js";
import { prisma } from "../config/prisma.js";
import { Prisma } from "../generated/prisma/client.js";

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

    let decodedToken;
    try {
      decodedToken = await auth.verifyIdToken(firebaseToken, true);
    } catch (error) {
      console.error(error);
      return res.status(401).json({
        success: false,
        message: "Invalid or expired Firebase token",
      });
    }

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

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail && existingEmail.firebaseUid !== firebaseUid) {
      return res.status(409).json({
        success: false,
        message: "Email already linked to another account",
      });
    }

    let user;
    try {
      user = await prisma.user.upsert({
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
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({
          success: false,
          message: "Email already linked to another account",
        });
      }
      throw error;
    }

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
  res.clearCookie("token", cookieOptions);
  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

export const getCurrentUser = async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({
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
