import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";

import { limiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";

import authRouter from "./routes/auth.router.js";
import userRouter from "./routes/user.router.js";
import expenseRouter from "./routes/expense.router.js";
import incomeRouter from "./routes/income.router.js";
import categoryRouter from "./routes/category.router.js";
import budgetRouter from "./routes/budget.router.js";
import analyticsRouter from "./routes/analytics.router.js";

const app = express();

// On Render, requests pass three proxies (Cloudflare, then two of Render's); trust them for the visitor's IP and https
app.set("trust proxy", 3);

// Security & Optimization Middlewares
app.use(helmet());
app.use(compression());
app.use(morgan(process.env.NODE_ENV === "development" ? "dev" : "combined"));

// Core Middlewares
app.use(cors({
    origin: process.env.CLIENT_URL || "*",
    credentials: true
}));
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());
app.use(limiter);

// Health Check
app.get("/", (req, res) => {
    res.status(200).json({
        status: 200,
        message: "Welcome to the SpendSort API"
    });
});

// API Routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);

// Pluralized PRD endpoints
app.use("/api/v1/expenses", expenseRouter);
app.use("/api/v1/incomes", incomeRouter);
app.use("/api/v1/categories", categoryRouter);
app.use("/api/v1/budgets", budgetRouter);
app.use("/api/v1/analytics", analyticsRouter);

// Aliases for backwards compatibility
app.use("/api/v1/expense", expenseRouter);
app.use("/api/v1/income", incomeRouter);

// 404 Handler
app.use((req, res, next) => {
    res.status(404).json({
        status: 404,
        message: `Cannot ${req.method} ${req.originalUrl} - Route Not Found`
    });
});

// Global Error Handler
app.use(errorHandler);

export default app;