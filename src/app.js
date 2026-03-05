import express from "express";
import cookieParser from "cookie-parser";


const app = express();
app.use(cookieParser);


import cors from "cors";

app.use(cors());


export default app;