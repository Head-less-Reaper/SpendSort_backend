import { rateLimit } from "express-rate-limit";
import { ApiError } from "../utils/ApiError.js";

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === "test" ? 10000 : 10,
    message: "Too many requests from this IP, please try again after 15 minutes",
    handler: (req, res, next, options) => {
        next(new ApiError(options.statusCode || 429, options.message || "Too many requests from this IP, please try again after 15 minutes"));
    }
});
