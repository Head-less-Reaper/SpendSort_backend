import { Category } from "../models/category.model.js";
import { Expense } from "../models/expense.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getCategoryCopyIds } from "../utils/defaultCategories.js";
import { Parser } from "json2csv";

const createExpense = asyncHandler(async (req, res) => {
    const {
        title,
        amount,
        category,
        date,
        paymentMethod,
        notes,
        tags,
        isRecurring,
        recurringPeriod
    } = req.body;

    const categoryExists = await Category.findOne({
        _id: category,
        $or: [{ user: req.user._id }, { isSystem: true }]
    });

    if (!categoryExists) {
        return res.status(400).json({
            status: 400,
            message: "Category not found"
        });
    }

    if (isRecurring && !recurringPeriod) {
        return res.status(400).json({
            status: 400,
            message: "Recurring period is required when isRecurring is true"
        });
    }

    const expense = await Expense.create({
        user: req.user._id,
        title,
        amount,
        category,
        date: date || Date.now(),
        paymentMethod,
        notes,
        tags,
        isRecurring: isRecurring || false,
        recurringPeriod: isRecurring ? recurringPeriod : undefined
    });

    const populatedExpense = await expense.populate("category", "name icon color");

    return res.status(201).json({
        status: 201,
        data: { expense: populatedExpense },
        message: "Expense created successfully"
    });
});

const getAllExpenses = asyncHandler(async (req, res) => {
    const {
        startDate,
        endDate,
        category,
        paymentMethod,
        tags,
        minAmount,
        maxAmount,
        sortBy = "date",
        order = "desc",
        page = 1,
        limit = 20
    } = req.query;

    const filter = { user: req.user._id };

    if (startDate || endDate) {
        filter.date = {};
        if (startDate) filter.date.$gte = new Date(startDate);
        if (endDate) filter.date.$lte = new Date(endDate);
    }
    if (category) filter.category = { $in: await getCategoryCopyIds(category) };
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (tags) filter.tags = { $in: tags.split(",") };
    if (minAmount) filter.amount = { ...filter.amount, $gte: Number(minAmount) };
    if (maxAmount) filter.amount = { ...filter.amount, $lte: Number(maxAmount) };

    const sort = { [sortBy]: order === "asc" ? 1 : -1 };
    const pageNum = parseInt(page);
    const limitNum = Math.min(100, parseInt(limit));
    const skip = (pageNum - 1) * limitNum;

    const [expenses, totalCount] = await Promise.all([
        Expense.find(filter)
            .populate("category", "name icon color")
            .sort(sort)
            .skip(skip)
            .limit(limitNum),
        Expense.countDocuments(filter)
    ]);

    return res.status(200).json({
        status: 200,
        data: {
            expenses,
            pagination: {
                totalCount,
                totalPages: Math.ceil(totalCount / limitNum),
                currentPage: pageNum,
                hasNextPage: pageNum < Math.ceil(totalCount / limitNum),
                hasPrevPage: pageNum > 1
            }
        },
        message: "Expenses fetched successfully"
    });
});

const getExpenseById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const expense = await Expense.findOne({
        _id: id,
        user: req.user._id
    }).populate("category", "name icon color");

    if (!expense) {
        return res.status(404).json({
            status: 404,
            message: "Expense not found"
        });
    }

    return res.status(200).json({
        status: 200,
        data: { expense },
        message: "Expense fetched successfully"
    });
});

const updateExpense = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const {
        title,
        amount,
        category,
        date,
        paymentMethod,
        notes,
        tags,
        isRecurring,
        recurringPeriod
    } = req.body;

    const expense = await Expense.findOne({
        _id: id,
        user: req.user._id
    });

    if (!expense) {
        return res.status(404).json({
            status: 404,
            message: "Expense not found"
        });
    }

    if (category) {
        const categoryExists = await Category.findOne({
            _id: category,
            $or: [{ user: req.user._id }, { isSystem: true }]
        });

        if (!categoryExists) {
            return res.status(400).json({
                status: 400,
                message: "Category not found"
            });
        }
    }

    if (isRecurring && !recurringPeriod && !expense.recurringPeriod) {
        return res.status(400).json({
            status: 400,
            message: "Recurring period is required when isRecurring is true"
        });
    }

    if (title) expense.title = title;
    if (amount !== undefined) expense.amount = amount;
    if (category) expense.category = category;
    if (date) expense.date = date;
    if (paymentMethod) expense.paymentMethod = paymentMethod;
    if (notes !== undefined) expense.notes = notes;
    if (tags) expense.tags = tags;
    if (isRecurring !== undefined) expense.isRecurring = isRecurring;
    if (recurringPeriod) expense.recurringPeriod = recurringPeriod;
    if (isRecurring === false) expense.recurringPeriod = undefined;

    await expense.save();

    const updatedExpense = await expense.populate("category", "name icon color");

    return res.status(200).json({
        status: 200,
        data: { expense: updatedExpense },
        message: "Expense updated successfully"
    });
});

const deleteExpense = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const expense = await Expense.findOneAndDelete({
        _id: id,
        user: req.user._id
    });

    if (!expense) {
        return res.status(404).json({
            status: 404,
            message: "Expense not found"
        });
    }

    return res.status(200).json({
        status: 200,
        data: {},
        message: "Expense deleted successfully"
    });
});

const bulkDeleteExpense = asyncHandler(async (req, res) => {
    const { ids } = req.body;

    // Support filters from both the request body and query parameters.
    const filters = {
        ...req.query,
        ...req.body,
    };

    const {
        startDate,
        endDate,
        category,
        paymentMethod,
    } = filters;

    // Always restrict deletion to the authenticated user.
    const query = { user: req.user._id };

    // Mode 1: Explicit selection by IDs.
    if (ids !== undefined) {
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({
                status: 400,
                message: "IDs must be a non-empty array",
            });
        }

        query._id = { $in: ids };
    } else {
        // Mode 2: Criteria-based deletion.
        let hasCriteria = false;

        if (startDate || endDate) {
            query.date = {};

            if (startDate) {
                const date = new Date(startDate);

                if (Number.isNaN(date.getTime())) {
                    return res.status(400).json({
                        status: 400,
                        message: "Invalid startDate",
                    });
                }

                query.date.$gte = date;
            }

            if (endDate) {
                const date = new Date(endDate);

                if (Number.isNaN(date.getTime())) {
                    return res.status(400).json({
                        status: 400,
                        message: "Invalid endDate",
                    });
                }

                query.date.$lte = date;
            }

            if (
                startDate &&
                endDate &&
                new Date(startDate) > new Date(endDate)
            ) {
                return res.status(400).json({
                    status: 400,
                    message: "startDate must be before endDate",
                });
            }

            hasCriteria = true;
        }

        if (category) {
            query.category = category;
            hasCriteria = true;
        }

        if (paymentMethod) {
            query.paymentMethod = paymentMethod;
            hasCriteria = true;
        }

        if (!hasCriteria) {
            return res.status(400).json({
                status: 400,
                message:
                    "Provide either a non-empty IDs array or at least one filter criterion",
            });
        }
    }

    const result = await Expense.deleteMany(query);

    if (result.deletedCount === 0) {
        return res.status(404).json({
            status: 404,
            message: "No expenses found to delete",
        });
    }

    return res.status(200).json({
        status: 200,
        data: {
            deletedCount: result.deletedCount,
        },
        message: `${result.deletedCount} expenses deleted successfully`,
    });
});

const exportExpensesToCSV = asyncHandler(async (req, res) => {
    const { startDate, endDate, category } = req.query;
    const filter = { user: req.user._id };

    if (startDate || endDate) {
        filter.date = {};
        if (startDate) filter.date.$gte = new Date(startDate);
        if (endDate) filter.date.$lte = new Date(endDate);
    }
    if (category) filter.category = { $in: await getCategoryCopyIds(category) };

    const expenses = await Expense.find(filter)
        .populate("category", "name")
        .sort({ date: -1 });

    const formattedData = expenses.map(exp => ({
        id: exp._id,
        title: exp.title,
        amount: exp.amount,
        category: exp.category?.name || "Uncategorized",
        date: exp.date ? new Date(exp.date).toISOString().split('T')[0] : "",
        paymentMethod: exp.paymentMethod,
        notes: exp.notes || "",
        tags: exp.tags ? exp.tags.join("; ") : ""
    }));

    const fields = ["id", "title", "amount", "category", "date", "paymentMethod", "notes", "tags"];
    const parser = new Parser({ fields });
    const csv = parser.parse(formattedData);

    res.header("Content-Type", "text/csv");
    res.attachment(`expenses-${Date.now()}.csv`);
    return res.send(csv);
});

export {
    createExpense,
    getAllExpenses,
    getExpenseById,
    updateExpense,
    deleteExpense,
    bulkDeleteExpense,
    exportExpensesToCSV
};