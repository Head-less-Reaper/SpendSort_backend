import { Category } from "../models/category.model.js";

const defaultCategories = [
    { name: "Food",          icon: "🍔", color: "#FF5733" },
    { name: "Transport",     icon: "🚗", color: "#3498DB" },
    { name: "Health",        icon: "💊", color: "#2ECC71" },
    { name: "Shopping",      icon: "🛍️", color: "#9B59B6" },
    { name: "Entertainment", icon: "🎬", color: "#F39C12" },
    { name: "Bills",         icon: "📄", color: "#E74C3C" },
    { name: "Salary",        icon: "💰", color: "#1ABC9C" },
    { name: "Other",         icon: "📦", color: "#95A5A6" },
];

export const seedCategories = async(userId)=>{
    const categories = defaultCategories.map((cat)=>({
        ...cat,
        user: userId,
        isSystem:true //cant be deleted later
    }))

    await Category.insertMany(categories);
}