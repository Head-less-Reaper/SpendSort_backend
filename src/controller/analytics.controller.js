import { getMonthlySummary, getCategoryBreakdown, getTrends } from "../service/analytics.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getSummary = asyncHandler(async (req, res) => {
    const now = new Date();
    const month = parseInt(req.query.month) || (now.getMonth() + 1);
    const year = parseInt(req.query.year) || now.getFullYear();

    const summary = await getMonthlySummary(req.user._id, month, year);

    return res.status(200).json({
        status: 200,
        data: summary,
        message: "Monthly summary fetched successfully"
    });
});

const getCategoryBreakdownHandler = asyncHandler(async (req, res) => {
    const now = new Date();
    const month = parseInt(req.query.month) || (now.getMonth() + 1);
    const year = parseInt(req.query.year) || now.getFullYear();

    const breakdown = await getCategoryBreakdown(req.user._id, month, year);

    return res.status(200).json({
        status: 200,
        data: breakdown,
        message: "Category breakdown fetched successfully"
    });
});

const getTrendsHandler = asyncHandler(async (req, res) => {
    const months = parseInt(req.query.months) || 6;

    const trends = await getTrends(req.user._id, months);

    return res.status(200).json({
        status: 200,
        data: trends,
        message: "Financial trends fetched successfully"
    });
});

export {
    getSummary,
    getCategoryBreakdownHandler as getCategoryBreakdown,
    getTrendsHandler as getTrends
};
