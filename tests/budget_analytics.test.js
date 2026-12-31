import request from "supertest";
import app from "../src/app.js";
import { Category } from "../src/models/category.model.js";

describe("Budget & Analytics Integration Tests", () => {
    let token;
    let categoryId;

    const testUser = {
        username: "budgetuser",
        email: "budgetuser@example.com",
        password: "password123",
        fullName: "Budget User"
    };

    beforeEach(async () => {
        await request(app).post("/api/v1/auth/register").send(testUser);
        const loginRes = await request(app).post("/api/v1/auth/login").send({
            email: testUser.email,
            password: testUser.password
        });
        token = loginRes.body.data.accessToken;

        const cat = await Category.findOne({ user: loginRes.body.data.user._id, name: "Food" });
        categoryId = cat._id.toString();
    });

    describe("Budget Tracking & Alerts", () => {
        it("should create a budget and correctly calculate usage and alert flags", async () => {
            // Set a budget of 100 for May 2026
            const createBudgetRes = await request(app)
                .post("/api/v1/budgets")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    category: categoryId,
                    limit: 100,
                    month: 5,
                    year: 2026,
                    alertThreshold: 80
                });

            expect(createBudgetRes.status).toBe(201);

            // Add an expense of 85 (85% utilized -> near_limit)
            await request(app)
                .post("/api/v1/expenses")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    title: "Restaurant",
                    amount: 85,
                    category: categoryId,
                    date: "2026-05-15"
                });

            // Fetch budgets
            const getRes = await request(app)
                .get("/api/v1/budgets?month=5&year=2026")
                .set("Authorization", `Bearer ${token}`);

            expect(getRes.status).toBe(200);
            const budgetData = getRes.body.data.budgets[0];
            expect(budgetData.usage.totalSpent).toBe(85);
            expect(budgetData.usage.usagePercentage).toBe(85);
            expect(budgetData.usage.alert).toBe("near_limit");
            expect(budgetData.usage.remaining).toBe(15);
        });

        it("should create an overall budget when category is null", async () => {
            const res = await request(app)
                .post("/api/v1/budgets")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    category: null,
                    limit: 500,
                    month: 5,
                    year: 2026,
                    alertThreshold: 80
                });

            expect(res.status).toBe(201);
            expect(res.body.data.budget.category).toBeNull();
        });
    });

    describe("Analytics & Summaries", () => {
        it("should return monthly summary with totals and savings rate", async () => {
            // Income 1000 in May 2026
            await request(app)
                .post("/api/v1/incomes")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    source: "Salary",
                    amount: 1000,
                    date: "2026-05-01"
                });

            // Expense 250 in May 2026
            await request(app)
                .post("/api/v1/expenses")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    title: "Groceries",
                    amount: 250,
                    category: categoryId,
                    date: "2026-05-05"
                });

            const summaryRes = await request(app)
                .get("/api/v1/analytics/summary?month=5&year=2026")
                .set("Authorization", `Bearer ${token}`);

            expect(summaryRes.status).toBe(200);
            expect(summaryRes.body.data.totalIncome).toBe(1000);
            expect(summaryRes.body.data.totalExpenses).toBe(250);
            expect(summaryRes.body.data.netSavings).toBe(750);
            expect(summaryRes.body.data.savingsRate).toBe(75);
        });
    });
});
