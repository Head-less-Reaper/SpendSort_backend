import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendMail, emailVerificationMailgenContent } from "../utils/mail.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const registerUser = asyncHandler(async (req, res) => {
    const { email, password, username } = req.body;

    const existedUser = await User.findOne({
        $or: [{ username }, { email }]
    });
    if (existedUser) return res.status(409).json({ message: "User already existed" });

    const user = await User.create({
        email,
        password,
        username,
        isEmailVerified: false
    });

    const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    try {
        await sendMail({
            email: user?.email,
            subject: "Please Verify your email",
            mailgenContent: emailVerificationMailgenContent(
                user.username,
                `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${unhashedToken}`
            )
        });
    } catch (error) {
        console.error("Verification email failed to send:", error);
    }

    const createdUser = await User.findById(user._id)
        .select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry");

    if (!createdUser) {
        return res.status(500).json({ message: "Error while creating user" });
    }

    return res.status(201).json({
        statusCode: 201,
        data: { user: createdUser },
        message: "User registered successfully and verification email has been sent"
    });
});

const verifyEmail = asyncHandler(async(req,res)=>{
    const {verificationToken}=req.params;
    if(!verificationToken){ 
        return res.status(400).json({
        status:400,
        message:"token not found"
    });
}
    let hashedToken = crypto.createHash("sha256").update(verificationToken).digest("hex");

    const user = await User.findOne({
        emailVerificationToken:hashedToken,
        emailVerificationExpiry:{$gt:Date.now()}
    })
    if(!user){ 
        return res.status(400).json({
            status:400,
            message:"jwt token not found"
        })
    }
    user.emailVerificationToken=undefined
    user.emailVerificationExpiry=undefined

    user.isEmailVerified=true;
    await  user.save({validateBeforeSave:false})

    return res.status(200).json({
        status:200,
        data:{},
        message:"email is verified"
    })
})

const generateAccessandRefreshToken =async(userId)=>{
    try {
        const user = await User.findById(userId);

        const accessToken = user.generateAccessToken();
        const refreshToken= user.generateRefreshToken();

        user.refreshToken=refreshToken;
        await user.save({validateBeforeSave:false});
        return {accessToken,refreshToken};

    } catch (error) {
        return res.status(500).json({
            message:"Error in generating access and refresh tokens"
        })
    }
}

const login =asyncHandler(async(req,res)=>{
    const {email,password}=req.body;
    if(!email) return res.status(400).json({message:"email not found"});
    const user = await User.findOne({email});
    if(!user)return res.status(400).json({message:"user not found"});

    const validatePassword =await user.isPasswordCorrect(password);

    if(!validatePassword) return res.status(400).json({message:"Password is incorrect"});
    const {accessToken,refreshToken} = await generateAccessandRefreshToken(user._id);
    const loginUser = await User.findById(user._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry")

    const options = {
        httpOnly:true,
        secure:true
    }
     return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json({
            user:loginUser,
            accessToken,
            refreshToken,
            message:"User logged in successfully"
        })
})

const logout =asyncHandler(async (req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                refreshToken:null
            },
        },
        {
            returnDocument:"after"
        }
    );
    const options={
        httpOnly:true,
        secure:true
    }

     return res
        .status(200)
        .clearCookie("accessToken",options)
        .clearCookie("refreshToken",options)
        .json({message:"user logged out successfully"});
})

const refreshAccessToken = asyncHandler( async (req,res)=>{
    const incomingRefreshToken= await req.cookie.refreshToken || req.body.refreshToken;
    if(!incomingRefreshToken) return res.status(400).json({
        message:"invalid access."
    })
    try {
        const decodedToken = jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN)
        const user = await User.findById(decodedToken?._id)
        if(!user) return res.status(400).json({
            message:"user not found"
        })
        if(incomingRefreshToken != user?.refreshToken) return res.status(400).json({
            messsage:"Invalid user token"
        })

        const {accessToken,refreshToken:newRefreshToken} = await generateAccessandRefreshToken();
        user.refreshToken=newRefreshToken
        await user.save();

        const options ={
            httpOnly:true,
            secure:true
        }

        return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json({
            user:loginUser,
            accessToken,
            refreshToken:newRefreshToken,
            message:"User logged in successfully"
        })

    } catch (error) {
        return res.status(400).json({message:"invalid refresh Token"})
    }
})

export {registerUser,verifyEmail,login,logout};