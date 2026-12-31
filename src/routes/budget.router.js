import { Router } from "express";
import { verifyJwt } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validation.middleware.js";
import { createBudget, getAllBudgets, updateBudget, deleteBudget } from "../controller/budget.controller.js";
import { createBudgetValidator, updateBudgetValidator } from "../validators/index.js";

const router = Router();

router.use(verifyJwt);

router.route("/")
    .get(getAllBudgets)
    .post(createBudgetValidator(), validate, createBudget);

router.route("/:id")
    .put(updateBudgetValidator(), validate, updateBudget)
    .delete(deleteBudget);

export default router;