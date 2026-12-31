import { Category } from "../models/category.model.js";

// Every sign-up stores its own copy of the default (isSystem) categories, so the
// same default exists once per user. These helpers treat the copies as one category.

// The user's categories, with each default listed once. The user's own copy wins.
export const listCategories = async (userId) => {
    const categories = await Category.find({
        $or: [
            { isSystem: true },
            { user: userId }
        ]
    }).sort({ isSystem: -1, name: 1, _id: 1 });

    const defaults = new Map();
    categories.filter((c) => c.isSystem).forEach((c) => {
        if (!defaults.has(c.name) || (c.user?.equals(userId) && !defaults.get(c.name).user?.equals(userId))) {
            defaults.set(c.name, c);
        }
    });

    return categories.filter((c) => !c.isSystem || defaults.get(c.name) === c);
};

// Ids of every copy of a default category, or just the given id for a custom one.
export const getCategoryCopyIds = async (categoryId) => {
    const category = await Category.findById(categoryId);
    if (!category?.isSystem) return [categoryId];

    const copies = await Category.find({ isSystem: true, name: category.name }).select("_id");
    return copies.map((c) => c._id);
};
