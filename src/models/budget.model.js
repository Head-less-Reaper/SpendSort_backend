import mongoose , { Schema } from "mongoose";

const budgetSchema = new Schema({
    user:{
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true,
        index: true
    },
    category:{
        type:Schema.Types.ObjectId,
        ref:"Category",
        default:null
    },
    limit: {
        type: Number,
        required: [true, "Budget limit is required"],
        min: [0, "Budget limit cannot be negative"]
    },
    month: {
        type: Number,
        required: [true, "Month is required"],
        min: [1, "Month must be between 1 and 12"],
        max: [12, "Month must be between 1 and 12"]
    },
    year: {
        type: Number,
        required: [true, "Year is required"],
    },
    alertThreshold:{
        type:Number,
        default:80
    }
    
        
},{timestamps:true})
budgetSchema.index({ user: 1, month: 1, year: 1 })
budgetSchema.index({ user: 1, category: 1, month: 1, year: 1 }, { unique: true });

export const Budget = mongoose.model("Budget",budgetSchema);