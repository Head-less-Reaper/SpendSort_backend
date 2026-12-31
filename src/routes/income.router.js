import { Router } from "express";
import {
    createIncome,
    getAllIncome,
    getIncomeById,
    updateIncome,
    deleteIncome
} from "../controller/income.controller.js";
import { createIncomeValidator, updateIncomeValidator } from "../validators/index.js";
import { validate } from "../middleware/validation.middleware.js";
import { verifyJwt } from "../middleware/auth.middleware.js";

const router = Router();

router.use(verifyJwt);

router.route("/")
    .get(getAllIncome)
    .post(createIncomeValidator(), validate, createIncome);

router.route("/:id")
    .get(getIncomeById)
    .put(updateIncomeValidator(), validate, updateIncome)
    .delete(deleteIncome);

export default router;