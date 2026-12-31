import { rateLimit } from "express-rate-limit";

export const limiter = rateLimit({
	windowMs: 10 * 60 * 1000,
	limit: process.env.NODE_ENV === "test" ? 10000 : 1000,
	message: { status: 429, message: "Too many requests. Please wait a few minutes and try again." },
	standardHeaders: 'draft-8',
	legacyHeaders: false,
	ipv6Subnet: 56,
});