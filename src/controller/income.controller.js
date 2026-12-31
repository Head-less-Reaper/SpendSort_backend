import { Income } from "../models/income.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const createIncome = asyncHandler(async (req, res) => {
    const { source, amount, date, isRecurring, recurringPeriod, notes } = req.body;

    if (isRecurring && !recurringPeriod) {
        return res.status(400).json({
            status: 400,
            message: "Recurring period is required when isRecurring is true"
        });
    }
    const income = await Income.create({
        user: req.user._id,
        source,
        amount,
        date: date || Date.now(),
        isRecurring: isRecurring || false,
        recurringPeriod: isRecurring ? recurringPeriod : undefined,
        notes
    });

    return res.status(201).json({
        status: 201,
        data: { income },
        message: "Income created successfully"
    });
});

const getAllIncome = asyncHandler(async (req, res) => {
    const {
        startDate, endDate,
        minAmount, maxAmount,
        isRecurring,
        sortBy = "date", order = "desc",
        page = 1, limit = 20
    } = req.query;

    const filter = { user: req.user._id };

    if (startDate) filter.date = { ...filter.date, $gte: new Date(startDate) };
    if (endDate) filter.date = { ...filter.date, $lte: new Date(endDate) };
    if (minAmount) filter.amount = { ...filter.amount, $gte: Number(minAmount) };
    if (maxAmount) filter.amount = { ...filter.amount, $lte: Number(maxAmount) };
    if (isRecurring !== undefined) filter.isRecurring = isRecurring === "true";

    const sort = { [sortBy]: order === "asc" ? 1 : -1 };
    const pageNum = parseInt(page);
    const limitNum = Math.min(100, parseInt(limit));
    const skip = (pageNum - 1) * limitNum;

    const [incomes, totalCount] = await Promise.all([
        Income.find(filter).sort(sort).skip(skip).limit(limitNum),
        Income.countDocuments(filter)
    ]);

    return res.status(200).json({
        status: 200,
        data: {
            incomes,
            pagination: {
                totalCount,
                totalPages: Math.ceil(totalCount / limitNum),
                currentPage: pageNum,
                hasNextPage: pageNum < Math.ceil(totalCount / limitNum),
                hasPrevPage: pageNum > 1
            }
        },
        message: "Incomes fetched successfully"
    });
});

const getIncomeById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const income = await Income.findOne({
        _id: id,
        user: req.user._id
    });

    if (!income) {
        return res.status(404).json({
            status: 404,
            message: "Income record not found"
        });
    }

    return res.status(200).json({
        status: 200,
        data: { income },
        message: "Income record fetched successfully"
    });
});

const updateIncome = asyncHandler(async (req, res) => {
    const { source, amount, date, isRecurring, recurringPeriod, notes } = req.body;

    const income = await Income.findOne({
        _id: req.params.id,
        user: req.user._id
    });

    if (!income) {
        return res.status(404).json({
            status: 404,
            message: "Income record not found"
        });
    }

    if (source) income.source = source;
    if (amount !== undefined) income.amount = amount;
    if (date) income.date = date;
    if (notes !== undefined) income.notes = notes;
    if (isRecurring !== undefined) income.isRecurring = isRecurring;
    if (recurringPeriod) income.recurringPeriod = recurringPeriod;
    if (isRecurring === false) income.recurringPeriod = undefined;

    await income.save();

    return res.status(200).json({
        status: 200,
        data: { income },
        message: "Income record updated successfully"
    });
});

const deleteIncome = asyncHandler(async (req, res) => {
    const income = await Income.findOneAndDelete({
        _id: req.params.id,
        user: req.user._id
    });

    if (!income) {
        return res.status(404).json({
            status: 404,
            message: "Income record not found"
        });
    }

    return res.status(200).json({
        status: 200,
        data: {},
        message: "Income record deleted successfully"
    });
});

export {
    createIncome,
    getAllIncome,
    getIncomeById,
    updateIncome,
    deleteIncome
};