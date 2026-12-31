import { Router } from "express";
import { verifyJwt } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validation.middleware.js";
import {
    getAllCategories,
    createCategory,
    updateCategory,
    deleteCategory
} from "../controller/category.controller.js";
import { createCategoryValidator, updateCategoryValidator } from "../validators/index.js";

const router = Router();

router.use(verifyJwt);

router.route("/")
    .get(getAllCategories)
    .post(createCategoryValidator(), validate, createCategory);

router.route("/:id")
    .put(updateCategoryValidator(), validate, updateCategory)
    .delete(deleteCategory);

export default router;
