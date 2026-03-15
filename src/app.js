import express from "express";
import cookieParser from "cookie-parser";

import authRouter from "./routes/auth.router.js"
const app = express();
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"))
app.use(cookieParser());


import cors from "cors";

app.use(cors());
app.get("/", (req, res) => {
    res.send("Welcome to basecampy");
})
app.use("/api/v1/auth", authRouter);
export default app;