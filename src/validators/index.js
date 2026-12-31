import { body } from "express-validator";

export const userRegisterValidator =()=>{
    return [
    body("username")
        .trim()
        .notEmpty()
        .withMessage("Username is required")
        .isLength({ min: 3 })
        .withMessage("Username must be at least 3 characters long"),
    body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Invalid email address"),
    body("password")
        .trim()
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters long"),
];}

export const userLoginValidator =()=>{
    return [
        body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Invalid email address"),
    body("password")
        .trim()
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters long"),

    ]
}

export const userForgotPasswordValidator =()=>{
    return [
         body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Invalid email address"),
    ]
}

export const userChangeCurrentPasswordValidator = ()=>{
    return [
        body("oldPassword").notEmpty().withMessage("old password required"),
        body("newPassword").notEmpty().withMessage("new password required")
    ]
}

export const userResetForgotPasswordValidator =()=>{
    return [
        // Same rules as login, which trims too; otherwise a reset password could be unusable
        body("newPassword")
            .trim()
            .notEmpty()
            .withMessage("new password required")
            .isLength({ min: 6 })
            .withMessage("Password must be at least 6 characters long")
    ]
}

// expense Validators

export const createExpenseValidator = () => {
    return [
        body("title")
            .trim()
            .notEmpty()
            .withMessage("Title is required")
            .isLength({ max: 100 })
            .withMessage("Title cannot exceed 100 characters"),

        body("amount")
            .notEmpty()
            .withMessage("Amount is required")
            .isFloat({ min: 0 })
            .withMessage("Amount must be a positive number"),

        body("category")
            .notEmpty()
            .withMessage("Category is required")
            .isMongoId()
            .withMessage("Invalid category ID"),

        body("date")
            .optional()
            .isISO8601()
            .withMessage("Invalid date format"),

        body("paymentMethod")
            .optional()
            .isIn(["cash", "card", "upi", "bank_transfer", "other"])
            .withMessage("Invalid payment method"),

        body("notes")
            .optional()
            .isLength({ max: 500 })
            .withMessage("Notes cannot exceed 500 characters"),

        body("tags")
            .optional()
            .isArray()
            .withMessage("Tags must be an array"),

        body("isRecurring")
            .optional()
            .isBoolean()
            .withMessage("isRecurring must be a boolean"),

        body("recurringPeriod")
            .optional()
            .isIn(["daily", "weekly", "monthly", "yearly"])
            .withMessage("Invalid recurring period")
            // if isRecurring is true, recurringPeriod is required
            .if(body("isRecurring").equals("true"))
            .notEmpty()
            .withMessage("Recurring period is required when isRecurring is true"),
    ];
};

export const updateExpenseValidator = () => {
    return [
        body("title")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Title cannot be empty")
            .isLength({ max: 100 })
            .withMessage("Title cannot exceed 100 characters"),

        body("amount")
            .optional()
            .isFloat({ min: 0 })
            .withMessage("Amount must be a positive number"),

        body("category")
            .optional()
            .isMongoId()
            .withMessage("Invalid category ID"),

        body("date")
            .optional()
            .isISO8601()
            .withMessage("Invalid date format"),

        body("paymentMethod")
            .optional()
            .isIn(["cash", "card", "upi", "bank_transfer", "other"])
            .withMessage("Invalid payment method"),

        body("notes")
            .optional()
            .isLength({ max: 500 })
            .withMessage("Notes cannot exceed 500 characters"),

        body("tags")
            .optional()
            .isArray()
            .withMessage("Tags must be an array"),

        body("isRecurring")
            .optional()
            .isBoolean()
            .withMessage("isRecurring must be a boolean"),

        body("recurringPeriod")
            .optional()
            .isIn(["daily", "weekly", "monthly", "yearly"])
            .withMessage("Invalid recurring period"),
    ];
};

// income validator

export const createIncomeValidator = () => {
    return [
        body("source")
            .trim()
            .notEmpty()
            .withMessage("Source is required")
            .isLength({ max: 100 })
            .withMessage("Source cannot exceed 100 characters"),

        body("amount")
            .notEmpty()
            .withMessage("Amount is required")
            .isFloat({ min: 0 })
            .withMessage("Amount must be a positive number"),

        body("date")
            .optional()
            .isISO8601()
            .withMessage("Invalid date format"),

        body("isRecurring")
            .optional()
            .isBoolean()
            .withMessage("isRecurring must be a boolean"),

        body("recurringPeriod")
            .optional()
            .isIn(["daily", "weekly", "monthly", "yearly"])
            .withMessage("Invalid recurring period"),

        body("notes")
            .optional()
            .isLength({ max: 500 })
            .withMessage("Notes cannot exceed 500 characters"),
    ];
};

export const updateIncomeValidator = () => {
    return [
        body("source")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Source cannot be empty")
            .isLength({ max: 100 })
            .withMessage("Source cannot exceed 100 characters"),

        body("amount")
            .optional()
            .isFloat({ min: 0 })
            .withMessage("Amount must be a positive number"),

        body("date")
            .optional()
            .isISO8601()
            .withMessage("Invalid date format"),

        body("isRecurring")
            .optional()
            .isBoolean()
            .withMessage("isRecurring must be a boolean"),

        body("recurringPeriod")
            .optional()
            .isIn(["daily", "weekly", "monthly", "yearly"])
            .withMessage("Invalid recurring period"),

        body("notes")
            .optional()
            .isLength({ max: 500 })
            .withMessage("Notes cannot exceed 500 characters"),
    ];
};

//budget validators

export const createBudgetValidator = () => {
    return [
        // null means an overall budget (no category)
        body("category")
            .optional({ values: "null" })
            .isMongoId()
            .withMessage("Invalid category ID"),

        body("limit")
            .notEmpty()
            .withMessage("Budget limit is required")
            .isFloat({ min: 0 })
            .withMessage("Budget limit must be a positive number"),

        body("month")
            .notEmpty()
            .withMessage("Month is required")
            .isInt({ min: 1, max: 12 })
            .withMessage("Month must be between 1 and 12"),

        body("year")
            .notEmpty()
            .withMessage("Year is required")
            .isInt({ min: 2000 })
            .withMessage("Invalid year"),

        body("alertThreshold")
            .optional()
            .isInt({ min: 1, max: 100 })
            .withMessage("Alert threshold must be between 1 and 100"),
    ];
};

export const updateBudgetValidator = () => {
    return [
        body("limit")
            .optional()
            .isFloat({ min: 0 })
            .withMessage("Budget limit must be a positive number"),

        body("alertThreshold")
            .optional()
            .isInt({ min: 1, max: 100 })
            .withMessage("Alert threshold must be between 1 and 100"),
    ];
};

// Category validators
export const createCategoryValidator = () => {
    return [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Category name is required")
            .isLength({ max: 50 })
            .withMessage("Category name cannot exceed 50 characters"),

        body("icon")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Icon cannot be empty"),

        body("color")
            .optional()
            .trim()
            .isHexColor()
            .withMessage("Color must be a valid hex code"),
    ];
};

export const updateCategoryValidator = () => {
    return [
        body("name")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Category name cannot be empty")
            .isLength({ max: 50 })
            .withMessage("Category name cannot exceed 50 characters"),

        body("icon")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Icon cannot be empty"),

        body("color")
            .optional()
            .trim()
            .isHexColor()
            .withMessage("Color must be a valid hex code"),
    ];
};