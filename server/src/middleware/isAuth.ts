import { NextFunction, Request, Response } from "express";
import { auth } from "../config/firebase.js";
import { prisma } from "../config/prisma.js";

export const isAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const sessionCookie = req.cookies?.token;
  if (!sessionCookie) {
    return res.status(401).json({
      success: false,
      message: "Please login first",
    });
  }

  let firebaseUid: string;
  try {
    const decodedToken = await auth.verifySessionCookie(sessionCookie, true);
    firebaseUid = decodedToken.uid;
  } catch (error) {
    return res
      .status(401)
      .json({
        success: false,
        message: "Invalid or expired session. Please login again.",
    });
  }
  try {
    const user = await prisma.user.findUnique({
        where: {
            firebaseUid
        },
        select:{
            id: true,
            firebaseUid: true,
            email: true,
            name: true,
            photoUrl: true,
            role: true,
            tripCoins: true
        }
    });

    if(!user){
        return res.status(404).json({
            success: false, 
            message: "user not found"
        });
    }
    req.user = user;
    next();
  } catch (error) {
    console.error(error);
    return res.status(500).json({
        success: false, message: "Failed to authenticate user"
    })
  }
};


