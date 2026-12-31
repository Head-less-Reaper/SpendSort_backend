import mongoose, { Schema } from "mongoose";


const expenseSchema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    title: {
        type: String,
        required: [true, "Title is required"],
        trim: true,
        maxLength: [100, "Title cannot exceed 100 characters"]
    },
    amount: {
        type: Number,
        required: [true, "Amount is required"],
        min: [0, "Amount cannot be negative"]
    },
    category: {
        type: Schema.Types.ObjectId,
        ref: "Category",
        required: [true, "Category is required"]
    },
    date: {
        type: Date,
        required: true,
        default: Date.now
    },
    paymentMethod: {
        type: String,
        enum: ["cash", "card", "upi", "bank_transfer", "other"],
        default: "cash"
    },
    notes: {
        type: String,
        trim: true,
        maxLength: [500, "Notes cannot exceed 500 characters"]
    },
    tags: {
        type: [String],
        default: []
    },
    isRecurring: {
        type: Boolean,
        default: false
    },
    recurringPeriod: {
        type: String,
        enum: ["daily", "weekly", "monthly", "yearly"],

    }

}, { timestamps: true })

//compund indexes


//MongoDB's index already has the expenses grouped by user and pre-sorted from newest to oldest.
//It just grabs the first 20 records directly off the disk without doing any sorting work at runtime!
expenseSchema.index({ user: 1, date: -1 });

//MongoDB jumps directly to [User A] -> [Category: Food] in milliseconds, instead of scanning through all of User A's thousands of expenses to see which ones match that category.
expenseSchema.index({ user: 1, category: 1 });


export const Expense = mongoose.model("Expense", expenseSchema);