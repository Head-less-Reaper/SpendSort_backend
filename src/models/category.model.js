import mongoose ,{Schema} from "mongoose";

const categorySchema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null        
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    icon: {
        type: String,        
    },
    color: {
        type: String,        
    },
    isSystem: {
        type: Boolean,
        default: false
    }
},{timestamps:true})

export const Category = mongoose.model("Category",categorySchema);