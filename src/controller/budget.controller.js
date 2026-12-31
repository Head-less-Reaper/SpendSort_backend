import { Budget } from "../models/budget.model.js";
import { Category } from "../models/category.model.js";
import { Expense } from "../models/expense.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getCategoryCopyIds } from "../utils/defaultCategories.js";

const createBudget = asyncHandler(async (req, res) => {
    const { category, limit, month, year, alertThreshold } = req.body;

    const existingBudget = await Budget.findOne({
        user: req.user._id,
        category: category ? { $in: await getCategoryCopyIds(category) } : null,
        month,
        year
    });

    if (existingBudget) {
        return res.status(409).json({
            status: 409,
            message: "Budget already exists for this category and month/year"
        });
    }

    const budget = await Budget.create({
        user: req.user._id,
        category: category || null,
        limit,
        month,
        year,
        alertThreshold: alertThreshold || 80
    });

    const populatedBudget = await budget.populate("category", "name icon color");

    return res.status(201).json({
        status: 201,
        data: { budget: populatedBudget },
        message: "Budget created successfully"
    });
});

const getAllBudgets = asyncHandler(async (req, res) => {
    const { month, year } = req.query;
    const filter = { user: req.user._id };
    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);

    const budgets = await Budget.find(filter).populate("category", "name icon color");

    const budgetsWithUsage = await Promise.all(
        budgets.map(async (b) => {
            const startDate = new Date(b.year, b.month - 1, 1);
            const endDate = new Date(b.year, b.month, 0, 23, 59, 59, 999);

            const expenseFilter = {
                user: req.user._id,
                date: {
                    $gte: startDate,
                    $lte: endDate
                }
            };

            if (b.category) {
                expenseFilter.category = { $in: await getCategoryCopyIds(b.category._id) };
            }

            const result = await Expense.aggregate([
                { $match: expenseFilter },
                { $group: { _id: null, totalSpent: { $sum: "$amount" } } }
            ]);

            const totalSpent = result[0]?.totalSpent || 0;
            const usagePercentage = b.limit > 0 ? Math.round((totalSpent / b.limit) * 100) : 0;

            const threshold = b.alertThreshold || 80;
            const isExceeded = usagePercentage >= 100;
            const isNearLimit = usagePercentage >= threshold && !isExceeded;

            return {
                ...b.toObject(),
                usage: {
                    totalSpent,
                    usagePercentage,
                    remaining: Math.max(0, b.limit - totalSpent),
                    isExceeded,
                    isNearLimit,
                    alert: isExceeded ? "exceeded" : isNearLimit ? "near_limit" : "ok"
                }
            };
        })
    );

    return res.status(200).json({
        status: 200,
        data: { budgets: budgetsWithUsage },
        message: "Budgets fetched successfully"
    });
});

const updateBudget = asyncHandler(async (req, res) => {
    const { limit, alertThreshold } = req.body;

    const budget = await Budget.findOne({
        _id: req.params.id,
        user: req.user._id
    });

    if (!budget) {
        return res.status(404).json({
            status: 404,
            message: "Budget not found"
        });
    }

    if (limit !== undefined) budget.limit = limit;
    if (alertThreshold !== undefined) budget.alertThreshold = alertThreshold;

    await budget.save();
    const updatedBudget = await budget.populate("category", "name icon color");

    return res.status(200).json({
        status: 200,
        data: { budget: updatedBudget },
        message: "Budget updated successfully"
    });
});

const deleteBudget = asyncHandler(async (req, res) => {
    const budget = await Budget.findOneAndDelete({
        _id: req.params.id,
        user: req.user._id
    });

    if (!budget) {
        return res.status(404).json({
            status: 404,
            message: "Budget not found"
        });
    }

    return res.status(200).json({
        status: 200,
        data: {},
        message: "Budget deleted successfully"
    });
});

export {
    createBudget,
    getAllBudgets,
    updateBudget,
    deleteBudget
};