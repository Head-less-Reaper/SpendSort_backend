import { Category } from "../models/category.model.js";
import { Expense } from "../models/expense.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { listCategories } from "../utils/defaultCategories.js";

const getAllCategories = asyncHandler(async (req, res) => {
    const categories = await listCategories(req.user._id);

    return res.status(200).json({
        status: 200,
        data: { categories },
        message: "Categories fetched successfully"
    });
});

const createCategory = asyncHandler(async (req, res) => {
    const { name, icon, color } = req.body;

    const existingCategory = await Category.findOne({
        name: { $regex: new RegExp(`^${name}$`, "i") },
        $or: [
            { isSystem: true },
            { user: req.user._id }
        ]
    });

    if (existingCategory) {
        return res.status(409).json({
            status: 409,
            message: "A category with this name already exists"
        });
    }

    const category = await Category.create({
        user: req.user._id,
        name,
        icon: icon || "📁",
        color: color || "#4F46E5",
        isSystem: false
    });

    return res.status(201).json({
        status: 201,
        data: { category },
        message: "Custom category created successfully"
    });
});

const updateCategory = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, icon, color } = req.body;

    const category = await Category.findById(id);

    if (!category) {
        return res.status(404).json({
            status: 404,
            message: "Category not found"
        });
    }

    if (category.isSystem) {
        return res.status(403).json({
            status: 403,
            message: "System default categories cannot be modified"
        });
    }

    if (category.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({
            status: 403,
            message: "Unauthorized to update this category"
        });
    }

    if (name) category.name = name;
    if (icon) category.icon = icon;
    if (color) category.color = color;

    await category.save();

    return res.status(200).json({
        status: 200,
        data: { category },
        message: "Category updated successfully"
    });
});

const deleteCategory = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const category = await Category.findById(id);

    if (!category) {
        return res.status(404).json({
            status: 404,
            message: "Category not found"
        });
    }

    if (category.isSystem) {
        return res.status(403).json({
            status: 403,
            message: "System default categories cannot be deleted"
        });
    }

    if (category.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({
            status: 403,
            message: "Unauthorized to delete this category"
        });
    }

    // Check if expenses exist for this category
    const expenseCount = await Expense.countDocuments({ category: id, user: req.user._id });
    if (expenseCount > 0) {
        return res.status(400).json({
            status: 400,
            message: `Cannot delete category because ${expenseCount} expense(s) are using it`
        });
    }

    await Category.findByIdAndDelete(id);

    return res.status(200).json({
        status: 200,
        data: {},
        message: "Category deleted successfully"
    });
});

export {
    getAllCategories,
    createCategory,
    updateCategory,
    deleteCategory
};
