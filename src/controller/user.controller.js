import { User } from "../models/user.model.js";
import { Expense } from "../models/expense.model.js";
import { Income } from "../models/income.model.js";
import { Budget } from "../models/budget.model.js";
import { Category } from "../models/category.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendMail, frontendLink, emailVerificationMailgenContent, passwordResetMailgenContent } from "../utils/mail.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { seedCategories } from "../utils/seedCategorise.js";

const generateAccessandRefreshToken = async (userId) => {
    try {
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });
        return { accessToken, refreshToken };
    } catch (error) {
        throw new Error("Error in generating access and refresh tokens");
    }
};

const registerUser = asyncHandler(async (req, res) => {
    const { email, password, username, fullName } = req.body;

    const existedUser = await User.findOne({
        $or: [{ username }, { email }]
    });
    if (existedUser) return res.status(409).json({ status: 409, message: "User already exists" });

    const user = await User.create({
        email,
        password,
        username,
        fullName: fullName || username,
        isEmailVerified: false
    });
    await seedCategories(user._id);

    const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    let emailSent = true;
    try {
        await sendMail({
            email: user?.email,
            subject: "Please verify your email",
            mailgenContent: emailVerificationMailgenContent(
                user.username,
                frontendLink(`/verify-email/${unhashedToken}`)
            )
        });
    } catch (error) {
        emailSent = false;
        console.error("Verification email failed to send:", error);
    }

    const createdUser = await User.findById(user._id)
        .select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry");

    if (!createdUser) {
        return res.status(500).json({ status: 500, message: "Error while creating user" });
    }

    return res.status(201).json({
        status: 201,
        data: { user: createdUser },
        message: emailSent
            ? "User registered successfully and verification email has been sent"
            : "User registered successfully, but the verification email could not be sent"
    });
});

const verifyEmail = asyncHandler(async (req, res) => {
    const { verificationToken } = req.params;
    if (!verificationToken) {
        return res.status(400).json({
            status: 400,
            message: "Token not found"
        });
    }
    const hashedToken = crypto.createHash("sha256").update(verificationToken).digest("hex");

    const user = await User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpiry: { $gt: Date.now() }
    });
    if (!user) {
        return res.status(400).json({
            status: 400,
            message: "Invalid or expired verification token"
        });
    }
    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;
    user.isEmailVerified = true;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
        status: 200,
        data: {},
        message: "Email verified successfully"
    });
});

const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email) return res.status(400).json({ status: 400, message: "Email is required" });
    
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ status: 400, message: "User does not exist" });

    const validatePassword = await user.isPasswordCorrect(password);
    if (!validatePassword) return res.status(400).json({ status: 400, message: "Password is incorrect" });

    const { accessToken, refreshToken } = await generateAccessandRefreshToken(user._id);
    const loginUser = await User.findById(user._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry");

    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production"
    };

    return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json({
            status: 200,
            data: {
                user: loginUser,
                accessToken,
                refreshToken
            },
            message: "User logged in successfully"
        });
});

const logout = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: {
                refreshToken: null
            }
        },
        { new: true }
    );
    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production"
    };

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json({ status: 200, data: {}, message: "User logged out successfully" });
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!incomingRefreshToken) return res.status(400).json({ status: 400, message: "Refresh token is missing" });

    try {
        const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN);
        const user = await User.findById(decodedToken?._id);

        if (!user) return res.status(400).json({ status: 400, message: "User not found" });

        if (incomingRefreshToken !== user?.refreshToken) {
            return res.status(400).json({ status: 400, message: "Invalid refresh token" });
        }

        const { accessToken, refreshToken: newRefreshToken } = await generateAccessandRefreshToken(user._id);
        const loggedUser = await User.findById(user._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry");

        const options = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production"
        };

        return res.status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", newRefreshToken, options)
            .json({
                status: 200,
                data: {
                    user: loggedUser,
                    accessToken,
                    refreshToken: newRefreshToken
                },
                message: "Access token refreshed successfully"
            });
    } catch (error) {
        return res.status(401).json({ status: 401, message: "Invalid or expired refresh token" });
    }
});

const resendEmailVerification = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user?._id);

    if (!user) {
        return res.status(400).json({ status: 400, message: "User not found" });
    }

    if (user.isEmailVerified) {
        return res.status(400).json({ status: 400, message: "Email is already verified" });
    }

    const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    try {
        await sendMail({
            email: user?.email,
            subject: "Please verify your email",
            mailgenContent: emailVerificationMailgenContent(
                user.username,
                frontendLink(`/verify-email/${unhashedToken}`)
            )
        });
    } catch (error) {
        console.error("Verification email failed to send:", error);
        return res.status(502).json({ status: 502, message: "We couldn't send the email. Please try again later." });
    }

    return res.status(200).json({ status: 200, data: {}, message: "Verification email resent successfully" });
});

const forgotPasswordRequest = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Same reply whether or not the account exists, so this form can't be used to look people up
    const sent = { status: 200, data: {}, message: "If an account exists for this email, a reset link is on its way" };
    if (!user) return res.status(200).json(sent);

    const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();
    user.forgotPasswordToken = hashedToken;
    user.forgotPasswordExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    try {
        await sendMail({
            email: user?.email,
            subject: "Please reset your password",
            mailgenContent: passwordResetMailgenContent(
                user.username,
                frontendLink(`/reset-password/${unhashedToken}`)
            )
        });
    } catch (error) {
        console.error("Password reset email failed:", error);
        return res.status(502).json({ status: 502, message: "We couldn't send the email. Please try again later." });
    }

    return res.status(200).json(sent);
});

const resetForgotPassword = asyncHandler(async (req, res) => {
    const { resetToken } = req.params;
    const { newPassword } = req.body;

    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    const user = await User.findOne({
        forgotPasswordToken: hashedToken,
        forgotPasswordExpiry: { $gt: Date.now() }
    });

    if (!user) {
        return res.status(400).json({ status: 400, message: "Invalid or expired reset token" });
    }

    user.forgotPasswordToken = undefined;
    user.forgotPasswordExpiry = undefined;
    user.password = newPassword;
    // Sign out everywhere: drop the refresh token and reject access tokens issued before now.
    // Whole seconds, because that is how a token records its issue time.
    user.refreshToken = undefined;
    user.passwordResetAt = new Date(Math.floor(Date.now() / 1000) * 1000);
    await user.save();

    return res.status(200).json({ status: 200, data: {}, message: "Password reset successfully" });
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user?._id);

    if (!user) return res.status(400).json({ status: 400, message: "User not found" });

    const validPassword = await user.isPasswordCorrect(oldPassword);
    if (!validPassword) return res.status(401).json({ status: 401, message: "Incorrect current password" });

    user.password = newPassword;
    await user.save();

    return res.status(200).json({ status: 200, data: {}, message: "Password updated successfully" });
});

const getProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id)
        .select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry -forgotPasswordToken -forgotPasswordExpiry");
    
    if (!user) {
        return res.status(404).json({ status: 404, message: "User not found" });
    }

    return res.status(200).json({
        status: 200,
        data: { user },
        message: "User profile fetched successfully"
    });
});

const updateProfile = asyncHandler(async (req, res) => {
    const { fullName, currency, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) return res.status(404).json({ status: 404, message: "User not found" });

    if (fullName) user.fullName = fullName;
    if (currency) user.currency = currency;
    if (avatar !== undefined) {
        if (typeof avatar === "string") {
            user.avatar = { url: avatar, localPath: "" };
        } else if (typeof avatar === "object") {
            user.avatar = { ...user.avatar, ...avatar };
        }
    }

    await user.save();

    const updatedUser = await User.findById(user._id)
        .select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry -forgotPasswordToken -forgotPasswordExpiry");

    return res.status(200).json({
        status: 200,
        data: { user: updatedUser },
        message: "User profile updated successfully"
    });
});

const deleteAccount = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    await Promise.all([
        Expense.deleteMany({ user: userId }),
        Income.deleteMany({ user: userId }),
        Budget.deleteMany({ user: userId }),
        Category.deleteMany({ user: userId, isSystem: false }),
        User.findByIdAndDelete(userId)
    ]);

    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production"
    };

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json({ status: 200, data: {}, message: "Account and all associated data deleted successfully" });
});

export {
    registerUser,
    verifyEmail,
    login,
    logout,
    refreshAccessToken,
    resendEmailVerification,
    forgotPasswordRequest,
    resetForgotPassword,
    changeCurrentPassword,
    getProfile,
    updateProfile,
    deleteAccount
};