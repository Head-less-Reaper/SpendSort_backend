import { Router } from "express";
import {
    userChangeCurrentPasswordValidator,
    userForgotPasswordValidator,
    userLoginValidator,
    userRegisterValidator,
    userResetForgotPasswordValidator
} from "../validators/index.js";
import { validate } from "../middleware/validation.middleware.js";
import {
    changeCurrentPassword,
    forgotPasswordRequest,
    login,
    logout,
    refreshAccessToken,
    registerUser,
    resendEmailVerification,
    resetForgotPassword,
    verifyEmail
} from "../controller/user.controller.js";
import { verifyJwt } from "../middleware/auth.middleware.js";
import { authLimiter } from "../middleware/authLimiter.middleware.js";

const router = Router();

router.route("/register").post(authLimiter, userRegisterValidator(), validate, registerUser);
router.route("/login").post(authLimiter, userLoginValidator(), validate, login);
router.route("/logout").post(verifyJwt, logout);
router.route("/verify-email/:verificationToken").get(verifyEmail);
router.route("/resend-email-verification").post(authLimiter, verifyJwt, resendEmailVerification);

// Token refresh endpoint (supports both /refresh and /refreshToken)
router.route("/refresh").post(refreshAccessToken);
router.route("/refreshToken").post(refreshAccessToken);

// Password management endpoints (supports both hyphenated PRD spec and camelCase)
router.route("/change-password").post(verifyJwt, userChangeCurrentPasswordValidator(), validate, changeCurrentPassword);
router.route("/changePassword").post(verifyJwt, userChangeCurrentPasswordValidator(), validate, changeCurrentPassword);

router.route("/forgotPassword").post(authLimiter, userForgotPasswordValidator(), validate, forgotPasswordRequest);
router.route("/resetForgotPassword/:resetToken").post(authLimiter, userResetForgotPasswordValidator(), validate, resetForgotPassword);

export default router;