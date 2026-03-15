import {Router} from "express";
import { userLoginValidator, userRegisterValidator } from "../validators/index.js";
import { validate } from "../middleware/validation.middleware.js";
import { login, logout, registerUser, verifyEmail } from "../controller/user.controller.js";
import { verifyJwt } from "../middleware/auth.middleware.js";

const router = Router();

router.route("/register").post(userRegisterValidator(), validate, registerUser);
router.route("/verify-email/:verificationToken").get(verifyEmail);
router.route("/login").post(userLoginValidator(),validate,login);
router.route("/logout").post(verifyJwt,logout);
export default router;