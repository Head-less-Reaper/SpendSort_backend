import request from "supertest";
import app from "../src/app.js";
import { Category } from "../src/models/category.model.js";

describe("Category Integration Tests", () => {
    let token;
    let ownFood;
    let otherFood;

    const registerAndLogin = async (name) => {
        const user = { username: name, email: `${name}@example.com`, password: "password123", fullName: name };
        await request(app).post("/api/v1/auth/register").send(user);
        const res = await request(app).post("/api/v1/auth/login").send({ email: user.email, password: user.password });
        return res.body.data;
    };

    const get = (path) => request(app).get(`/api/v1${path}`).set("Authorization", `Bearer ${token}`);
    const post = (path, body) => request(app).post(`/api/v1${path}`).set("Authorization", `Bearer ${token}`).send(body);

    // Each sign-up stores its own copy of the default categories.
    beforeEach(async () => {
        const other = await registerAndLogin("firstuser");
        const me = await registerAndLogin("seconduser");
        token = me.accessToken;
        ownFood = (await Category.findOne({ user: me.user._id, name: "Food" }))._id.toString();
        otherFood = (await Category.findOne({ user: other.user._id, name: "Food" }))._id.toString();
    });

    it("should list each default category once, using the user's own copy", async () => {
        await post("/categories", { name: "Gym" });

        const res = await get("/categories");
        const { categories } = res.body.data;

        expect(categories.map((c) => c.name)).toEqual([
            "Bills", "Entertainment", "Food", "Health", "Other", "Salary", "Shopping", "Transport", "Gym"
        ]);
        expect(categories.find((c) => c.name === "Food")._id).toBe(ownFood);
    });

    it("should still list the defaults for a user without own copies", async () => {
        await Category.deleteMany({ user: (await Category.findById(ownFood)).user });

        const res = await get("/categories");
        expect(res.body.data.categories).toHaveLength(8);
    });

    it("should count expenses saved under another copy of the same category", async () => {
        await post("/expenses", { title: "Own copy", amount: 30, category: ownFood, date: "2026-05-05" });
        await post("/expenses", { title: "Other copy", amount: 50, category: otherFood, date: "2026-05-06" });
        await post("/budgets", { category: ownFood, limit: 100, month: 5, year: 2026 });

        const list = await get(`/expenses?category=${ownFood}`);
        expect(list.body.data.pagination.totalCount).toBe(2);

        const csv = await get(`/expenses/export?category=${ownFood}`);
        expect(csv.text).toContain("Other copy");

        const budgets = await get("/budgets?month=5&year=2026");
        expect(budgets.body.data.budgets[0].usage.totalSpent).toBe(80);

        const duplicate = await post("/budgets", { category: otherFood, limit: 100, month: 5, year: 2026 });
        expect(duplicate.status).toBe(409);

        const breakdown = await get("/analytics/categories?month=5&year=2026");
        expect(breakdown.body.data.categories).toHaveLength(1);
        expect(breakdown.body.data.categories[0]).toMatchObject({ name: "Food", totalAmount: 80, transactionCount: 2, percentage: 100 });

        const summary = await get("/analytics/summary?month=5&year=2026");
        expect(summary.body.data.topCategory).toMatchObject({ name: "Food", totalAmount: 80 });
    });
});
