import { Router } from "express";
import { verifyJwt } from "../middleware/auth.middleware.js";
import { getProfile, updateProfile, deleteAccount } from "../controller/user.controller.js";

const router = Router();

router.use(verifyJwt);

router.route("/me")
    .get(getProfile)
    .put(updateProfile)
    .delete(deleteAccount);

export default router;
