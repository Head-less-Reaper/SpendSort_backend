import mongoose, { Schema } from "mongoose";

const incomeSchema = new Schema({
     user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    source: {
        type: String,
        required: [true, "Source is required"],
        trim: true,
        maxLength: [100, "Source cannot exceed 100 characters"]
    },
    amount: {
        type: Number,
        required: [true, "Amount is required"],
        min: [0, "Amount cannot be negative"]
    },
    date: {
        type: Date,
        required: true,
        default: Date.now
    },
    isRecurring: {
        type: Boolean,
        default: false
    },
    recurringPeriod: {
        type: String,
        enum: ["daily", "weekly", "monthly", "yearly"]
    },
    notes: {
        type: String,
        trim: true,
        maxLength: [500, "Notes cannot exceed 500 characters"]
    }
},{timestamps:true})
incomeSchema.index({ user: 1, date: -1 });


export const Income = mongoose.model("Income",incomeSchema);