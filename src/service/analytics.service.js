import { Expense } from "../models/expense.model.js";
import { Income } from "../models/income.model.js";
import mongoose from "mongoose";

export const getMonthlySummary = async (userId, month, year) => {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);
    const userObjId = new mongoose.Types.ObjectId(userId);

    const [expenseResult, incomeResult, topCategoryResult] = await Promise.all([
        Expense.aggregate([
            {
                $match: {
                    user: userObjId,
                    date: { $gte: start, $lte: end }
                }
            },
            {
                $group: {
                    _id: null,
                    totalExpenses: { $sum: "$amount" }
                }
            }
        ]),
        Income.aggregate([
            {
                $match: {
                    user: userObjId,
                    date: { $gte: start, $lte: end }
                }
            },
            {
                $group: {
                    _id: null,
                    totalIncome: { $sum: "$amount" }
                }
            }
        ]),
        Expense.aggregate([
            {
                $match: {
                    user: userObjId,
                    date: { $gte: start, $lte: end }
                }
            },
            {
                $lookup: {
                    from: "categories",
                    localField: "category",
                    foreignField: "_id",
                    as: "categoryDetails"
                }
            },
            { $unwind: { path: "$categoryDetails", preserveNullAndEmptyArrays: true } },
            {
                $group: {
                    _id: "$categoryDetails.name",
                    category: { $first: "$category" },
                    categoryDetails: { $first: "$categoryDetails" },
                    totalAmount: { $sum: "$amount" }
                }
            },
            { $sort: { totalAmount: -1 } },
            { $limit: 1 }
        ])
    ]);

    const totalExpenses = expenseResult[0]?.totalExpenses || 0;
    const totalIncome = incomeResult[0]?.totalIncome || 0;
    const netSavings = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? Number(((netSavings / totalIncome) * 100).toFixed(2)) : 0;

    const topCategory = topCategoryResult[0] ? {
        id: topCategoryResult[0].category,
        name: topCategoryResult[0].categoryDetails?.name || "Uncategorized",
        icon: topCategoryResult[0].categoryDetails?.icon || "📁",
        color: topCategoryResult[0].categoryDetails?.color || "#4F46E5",
        totalAmount: topCategoryResult[0].totalAmount
    } : null;

    return {
        month: parseInt(month),
        year: parseInt(year),
        totalIncome,
        totalExpenses,
        netSavings,
        savingsRate,
        topCategory
    };
};

export const getCategoryBreakdown = async (userId, month, year) => {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);
    const userObjId = new mongoose.Types.ObjectId(userId);

    const breakdown = await Expense.aggregate([
        {
            $match: {
                user: userObjId,
                date: { $gte: start, $lte: end }
            }
        },
        {
            $lookup: {
                from: "categories",
                localField: "category",
                foreignField: "_id",
                as: "categoryDetails"
            }
        },
        { $unwind: { path: "$categoryDetails", preserveNullAndEmptyArrays: true } },
        // Group by name, so copies of the same default category count as one
        {
            $group: {
                _id: "$categoryDetails.name",
                category: { $first: "$category" },
                categoryDetails: { $first: "$categoryDetails" },
                totalAmount: { $sum: "$amount" },
                count: { $sum: 1 }
            }
        },
        { $sort: { totalAmount: -1 } }
    ]);

    const totalMonthExpenses = breakdown.reduce((sum, item) => sum + item.totalAmount, 0);

    const categoriesWithPercentage = breakdown.map(item => ({
        categoryId: item.category,
        name: item.categoryDetails?.name || "Uncategorized",
        icon: item.categoryDetails?.icon || "📁",
        color: item.categoryDetails?.color || "#4F46E5",
        totalAmount: item.totalAmount,
        transactionCount: item.count,
        percentage: totalMonthExpenses > 0 ? Number(((item.totalAmount / totalMonthExpenses) * 100).toFixed(2)) : 0
    }));

    return {
        month: parseInt(month),
        year: parseInt(year),
        totalExpenses: totalMonthExpenses,
        categories: categoriesWithPercentage
    };
};

export const getTrends = async (userId, months = 6) => {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const numMonths = Math.min(12, Math.max(1, parseInt(months)));
    
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - numMonths + 1, 1);

    const [expenseTrends, incomeTrends] = await Promise.all([
        Expense.aggregate([
            {
                $match: {
                    user: userObjId,
                    date: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$date" },
                        month: { $month: "$date" }
                    },
                    totalExpenses: { $sum: "$amount" }
                }
            }
        ]),
        Income.aggregate([
            {
                $match: {
                    user: userObjId,
                    date: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$date" },
                        month: { $month: "$date" }
                    },
                    totalIncome: { $sum: "$amount" }
                }
            }
        ])
    ]);

    const trendsMap = new Map();

    for (let i = 0; i < numMonths; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = d.getFullYear();
        const month = d.getMonth() + 1;
        const key = `${year}-${month}`;
        const monthLabel = d.toLocaleString('default', { month: 'short', year: 'numeric' });

        trendsMap.set(key, {
            year,
            month,
            label: monthLabel,
            expenses: 0,
            income: 0,
            netSavings: 0
        });
    }

    expenseTrends.forEach(item => {
        const key = `${item._id.year}-${item._id.month}`;
        if (trendsMap.has(key)) {
            const entry = trendsMap.get(key);
            entry.expenses = item.totalExpenses;
        }
    });

    incomeTrends.forEach(item => {
        const key = `${item._id.year}-${item._id.month}`;
        if (trendsMap.has(key)) {
            const entry = trendsMap.get(key);
            entry.income = item.totalIncome;
        }
    });

    const trendsList = Array.from(trendsMap.values()).reverse().map(item => ({
        ...item,
        netSavings: item.income - item.expenses
    }));

    return {
        monthsRequested: numMonths,
        trends: trendsList
    };
};
