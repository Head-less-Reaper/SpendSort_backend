import { Router } from "express";
import { verifyJwt } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validation.middleware.js";
import {
    createExpense,
    getAllExpenses,
    getExpenseById,
    updateExpense,
    deleteExpense,
    bulkDeleteExpense,
    exportExpensesToCSV
} from "../controller/expense.controller.js";
import { createExpenseValidator, updateExpenseValidator } from "../validators/index.js";

const router = Router();

router.use(verifyJwt);

router.route("/")
    .get(getAllExpenses)
    .post(createExpenseValidator(), validate, createExpense);

router.route("/export")
    .get(exportExpensesToCSV);

router.route("/bulk")
    .delete(bulkDeleteExpense);

router.route("/:id")
    .get(getExpenseById)
    .put(updateExpenseValidator(), validate, updateExpense)
    .delete(deleteExpense);

export default router;