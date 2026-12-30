import express from 'express';
import { getCurrentUser, googleAuth, logOut } from '../controllers/auth.controller.js';
import { isAuth } from '../middleware/isAuth.js';

const authRoute = express.Router();

authRoute.post("/google", googleAuth);
authRoute.post("/logout", logOut);
authRoute.get("/user", isAuth, getCurrentUser);

export default authRoute;