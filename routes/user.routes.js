import express from "express";
import {
  logoutAllUser,
  logoutUser,
  protectedRoute,
  protectedRouteAdmin,
  publicRoute,
  refreshToken,
  resetPassword,
  sendForgotPassword,
  userLogin,
  userRegister,
  verifyForgotPassword,
} from "../controller/user.controller.js";
import { authenticate, authorized } from "../middleware/auth.js";
const userRouter = express.Router();

userRouter.post("/register", userRegister);
userRouter.post("/login", userLogin);
userRouter.post("/refresh", refreshToken);
userRouter.post("/logout", logoutUser);
userRouter.post("/logout-all", logoutAllUser);

userRouter.get("/public", publicRoute);
userRouter.get("/protectedRoute", authenticate, protectedRoute);
userRouter.get(
  "/protectedRouteAdmin",
  authenticate,
  authorized,
  protectedRouteAdmin
);

userRouter.post("/forgot/send-otp", sendForgotPassword);
userRouter.post("/forgot/verify-otp", verifyForgotPassword);
userRouter.post("/forgot/reset-password", resetPassword);

export default userRouter;
