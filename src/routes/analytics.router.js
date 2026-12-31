import { Router } from "express";
import { verifyJwt } from "../middleware/auth.middleware.js";
import { getSummary, getCategoryBreakdown, getTrends } from "../controller/analytics.controller.js";

const router = Router();

router.use(verifyJwt);

router.route("/summary").get(getSummary);
router.route("/categories").get(getCategoryBreakdown);
router.route("/trends").get(getTrends);

export default router;
