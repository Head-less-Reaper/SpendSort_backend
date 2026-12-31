import request from "supertest";
import app from "../src/app.js";
import { Category } from "../src/models/category.model.js";

describe("Expense & Income Integration Tests", () => {
    let tokenUserA;
    let tokenUserB;
    let categoryUserA;

    const userA = {
        username: "usera",
        email: "usera@example.com",
        password: "password123",
        fullName: "User A"
    };

    const userB = {
        username: "userb",
        email: "userb@example.com",
        password: "password123",
        fullName: "User B"
    };

    beforeEach(async () => {
        // Register & login User A
        await request(app).post("/api/v1/auth/register").send(userA);
        const loginResA = await request(app).post("/api/v1/auth/login").send({
            email: userA.email,
            password: userA.password
        });
        tokenUserA = loginResA.body.data.accessToken;

        // Register & login User B
        await request(app).post("/api/v1/auth/register").send(userB);
        const loginResB = await request(app).post("/api/v1/auth/login").send({
            email: userB.email,
            password: userB.password
        });
        tokenUserB = loginResB.body.data.accessToken;

        // Pick one seeded category for User A
        const cat = await Category.findOne({ user: loginResA.body.data.user._id, name: "Food" });
        categoryUserA = cat._id.toString();
    });

    describe("Expense CRUD & Isolation", () => {
        it("should create an expense for authenticated user", async () => {
            const res = await request(app)
                .post("/api/v1/expenses")
                .set("Authorization", `Bearer ${tokenUserA}`)
                .send({
                    title: "Groceries",
                    amount: 50,
                    category: categoryUserA,
                    date: "2026-05-10"
                });

            expect(res.status).toBe(201);
            expect(res.body.data.expense.title).toBe("Groceries");
            expect(res.body.data.expense.amount).toBe(50);
        });

        it("should list expenses with filters and pagination", async () => {
            await request(app)
                .post("/api/v1/expenses")
                .set("Authorization", `Bearer ${tokenUserA}`)
                .send({
                    title: "Groceries",
                    amount: 50,
                    category: categoryUserA,
                    date: "2026-05-10"
                });

            await request(app)
                .post("/api/v1/expenses")
                .set("Authorization", `Bearer ${tokenUserA}`)
                .send({
                    title: "Dinner",
                    amount: 80,
                    category: categoryUserA,
                    date: "2026-05-12"
                });

            const res = await request(app)
                .get("/api/v1/expenses?minAmount=60")
                .set("Authorization", `Bearer ${tokenUserA}`);

            expect(res.status).toBe(200);
            expect(res.body.data.expenses.length).toBe(1);
            expect(res.body.data.expenses[0].title).toBe("Dinner");
        });

        it("should enforce multi-user isolation on expense access", async () => {
            const createRes = await request(app)
                .post("/api/v1/expenses")
                .set("Authorization", `Bearer ${tokenUserA}`)
                .send({
                    title: "Private Expense",
                    amount: 100,
                    category: categoryUserA
                });

            const expenseId = createRes.body.data.expense._id;

            // User B should NOT be able to access User A's expense
            const getRes = await request(app)
                .get(`/api/v1/expenses/${expenseId}`)
                .set("Authorization", `Bearer ${tokenUserB}`);

            expect(getRes.status).toBe(404);
        });

        it("should bulk delete expenses by ID array", async () => {
            const exp1 = await request(app)
                .post("/api/v1/expenses")
                .set("Authorization", `Bearer ${tokenUserA}`)
                .send({ title: "Bulk 1", amount: 10, category: categoryUserA });

            const exp2 = await request(app)
                .post("/api/v1/expenses")
                .set("Authorization", `Bearer ${tokenUserA}`)
                .send({ title: "Bulk 2", amount: 20, category: categoryUserA });

            const res = await request(app)
                .delete("/api/v1/expenses/bulk")
                .set("Authorization", `Bearer ${tokenUserA}`)
                .send({ ids: [exp1.body.data.expense._id, exp2.body.data.expense._id] });

            expect(res.status).toBe(200);
            expect(res.body.data.deletedCount).toBe(2);
        });
    });

    describe("Income CRUD & Filtering", () => {
        it("should create income and list it", async () => {
            const createRes = await request(app)
                .post("/api/v1/incomes")
                .set("Authorization", `Bearer ${tokenUserA}`)
                .send({
                    source: "Freelance",
                    amount: 1200,
                    date: "2026-05-01"
                });

            expect(createRes.status).toBe(201);
            expect(createRes.body.data.income.source).toBe("Freelance");

            const listRes = await request(app)
                .get("/api/v1/incomes")
                .set("Authorization", `Bearer ${tokenUserA}`);

            expect(listRes.status).toBe(200);
            expect(listRes.body.data.incomes.length).toBe(1);
        });
    });
});
