import request from "supertest";
import app from "../src/app.js";
import { User } from "../src/models/user.model.js";

describe("Authentication & User Tests", () => {
    const testUser = {
        username: "testuser",
        email: "testuser@example.com",
        password: "password123",
        fullName: "Test User"
    };

    describe("POST /api/v1/auth/register", () => {
        it("should successfully register a new user and seed categories", async () => {
            const res = await request(app)
                .post("/api/v1/auth/register")
                .send(testUser);

            expect(res.status).toBe(201);
            expect(res.body.status).toBe(201);
            expect(res.body.data.user).toBeDefined();
            expect(res.body.data.user.email).toBe(testUser.email);
            expect(res.body.data.user.username).toBe(testUser.username);
            expect(res.body.data.user.password).toBeUndefined();

            const userInDb = await User.findOne({ email: testUser.email });
            expect(userInDb).not.toBeNull();
        });

        it("should reject registration with duplicate email or username", async () => {
            await request(app).post("/api/v1/auth/register").send(testUser);

            const res = await request(app)
                .post("/api/v1/auth/register")
                .send(testUser);

            expect(res.status).toBe(409);
        });

        it("should reject registration with invalid fields", async () => {
            const res = await request(app)
                .post("/api/v1/auth/register")
                .send({
                    username: "ab", // too short
                    email: "not-an-email",
                    password: "123" // too short
                });

            expect(res.status).toBe(400);
            expect(res.body.errors).toBeDefined();
            expect(res.body.errors.length).toBeGreaterThan(0);
        });
    });

    describe("POST /api/v1/auth/login", () => {
        beforeEach(async () => {
            await request(app).post("/api/v1/auth/register").send(testUser);
        });

        it("should login successfully and return access token and cookie", async () => {
            const res = await request(app)
                .post("/api/v1/auth/login")
                .send({
                    email: testUser.email,
                    password: testUser.password
                });

            expect(res.status).toBe(200);
            expect(res.body.data.accessToken).toBeDefined();
            expect(res.headers["set-cookie"]).toBeDefined();
        });

        it("should reject login with wrong password", async () => {
            const res = await request(app)
                .post("/api/v1/auth/login")
                .send({
                    email: testUser.email,
                    password: "wrongpassword"
                });

            expect(res.status).toBe(400);
            expect(res.body.message).toMatch(/incorrect|invalid/i);
        });
    });

    describe("GET /api/v1/users/me (Protected Route)", () => {
        it("should return 400 or 401 when no token is provided", async () => {
            const res = await request(app).get("/api/v1/users/me");
            expect(res.status).toBe(400);
        });

        it("should return user profile when authenticated", async () => {
            await request(app).post("/api/v1/auth/register").send(testUser);
            const loginRes = await request(app)
                .post("/api/v1/auth/login")
                .send({
                    email: testUser.email,
                    password: testUser.password
                });

            const token = loginRes.body.data.accessToken;

            const res = await request(app)
                .get("/api/v1/users/me")
                .set("Authorization", `Bearer ${token}`);

            expect(res.status).toBe(200);
            expect(res.body.data.user.email).toBe(testUser.email);
            expect(res.body.data.user.username).toBe(testUser.username);
        });

        it("should save an avatar link, keep it on other updates, and clear it", async () => {
            await request(app).post("/api/v1/auth/register").send(testUser);
            const loginRes = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: testUser.email, password: testUser.password });
            const update = (body) => request(app)
                .put("/api/v1/users/me")
                .set("Authorization", `Bearer ${loginRes.body.data.accessToken}`)
                .send(body);
            const avatar = "https://example.com/me.png?w=200&s=a%20b";

            expect((await update({ avatar })).body.data.user.avatar.url).toBe(avatar);
            expect((await update({ currency: "INR" })).body.data.user.avatar.url).toBe(avatar);
            expect((await update({ avatar: "" })).body.data.user.avatar.url).toBe("");
        });
    });
});
