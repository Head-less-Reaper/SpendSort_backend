import { User } from "../models/user.model.js";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";

export const verifyJwt= asyncHandler(async (req,res,next)=>{
    const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ","");
    if(!token) return res.status(400).json({message:"Inavalid Token"});
    try {
        const decodedToken=jwt.verify(token,process.env.ACCESS_TOKEN);
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry")

        if(!user) return res.status(400).json({message:"Inavalid User"});
        // Tokens issued before a password reset no longer work
        if(user.passwordResetAt && decodedToken.iat*1000 < user.passwordResetAt.getTime()) return res.status(400).json({message:"Inavalid Token"});

        req.user=user;
        next();

    } catch (error) {
        return res.status(400).json({message:"Inavalid Token"});
    }
})