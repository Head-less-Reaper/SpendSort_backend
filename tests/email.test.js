import request from "supertest";
import app from "../src/app.js";
import { User } from "../src/models/user.model.js";

// Stands in for Brevo, so no real email is sent
let emails = [];
let refuse = false;

beforeAll(() => {
    process.env.CLIENT_URL = "https://spendsort.example/";
    globalThis.fetch = async (url, { headers, body }) => {
        if (refuse) return new Response('{"code":"unauthorized","message":"refused"}', { status: 401 });
        emails.push({ url, headers, ...JSON.parse(body) });
        return new Response('{"messageId":"test"}', { status: 201 });
    };
});

const user = { username: "mailuser", email: "mailuser@example.com", password: "password123" };
const auth = (path) => `/api/v1/auth/${path}`;
const login = (password) => request(app).post(auth("login")).send({ email: user.email, password });
const forgot = (email = user.email) => request(app).post(auth("forgotPassword")).send({ email });
const reset = (token, newPassword) => request(app).post(auth(`resetForgotPassword/${token}`)).send({ newPassword });
const lastToken = (page) => {
    const link = emails.at(-1).textContent.match(/https?:\/\/\S+/)[0];
    expect(link).toMatch(new RegExp(`^https://spendsort\\.example/${page}/[0-9a-f]{40}$`));
    return link.split("/").at(-1);
};

beforeEach(async () => {
    refuse = false;
    emails = [];
    await request(app).post(auth("register")).send(user);
});

describe("Password reset", () => {
    it("should reset the password once with the emailed link", async () => {
        expect((await forgot()).status).toBe(200);
        const token = lastToken("reset-password");

        expect((await reset(token, "newpass1")).status).toBe(200);
        expect((await login("newpass1")).status).toBe(200);
        expect((await login(user.password)).status).toBe(400);
        expect((await reset(token, "newpass2")).status).toBe(400);
    });

    it("should ignore a forged Host header when building the link", async () => {
        await request(app).post(auth("forgotPassword")).set("Host", "evil.example").send({ email: user.email });
        lastToken("reset-password");
    });

    it("should reject an expired link", async () => {
        await forgot();
        await User.updateOne({ email: user.email }, { forgotPasswordExpiry: new Date(Date.now() - 1000) });
        expect((await reset(lastToken("reset-password"), "newpass1")).status).toBe(400);
    });

    it("should only accept passwords that login accepts", async () => {
        await forgot();
        const token = lastToken("reset-password");
        expect((await reset(token, "abc")).status).toBe(400);
        expect((await reset(token, " spaced1 ")).status).toBe(200);
        expect((await login(" spaced1 ")).status).toBe(200);
    });

    it("should sign out existing sessions", async () => {
        const { accessToken, refreshToken } = (await login(user.password)).body.data;
        await forgot();
        const token = lastToken("reset-password");
        await new Promise((resolve) => setTimeout(resolve, 1100)); // token issue times are whole seconds
        await reset(token, "newpass1");

        const me = (t) => request(app).get("/api/v1/users/me").set("Authorization", `Bearer ${t}`);
        expect((await me(accessToken)).status).toBe(400);
        expect((await request(app).post(auth("refresh")).send({ refreshToken })).status).toBe(400);
        expect((await me((await login("newpass1")).body.data.accessToken)).status).toBe(200);
    });

    it("should give the same reply for an unknown email", async () => {
        const known = await forgot();
        const sent = emails.length;
        const unknown = await forgot("nobody@example.com");
        expect(unknown.status).toBe(known.status);
        expect(unknown.body).toEqual(known.body);
        expect(emails.length).toBe(sent);
    });

    it("should report when the email could not be sent", async () => {
        refuse = true;
        expect((await forgot()).status).toBe(502);
    });
});

describe("Email verification", () => {
    it("should verify the account with the emailed link", async () => {
        const token = lastToken("verify-email");
        expect((await request(app).get(auth(`verify-email/${token}`))).status).toBe(200);
        expect((await User.findOne({ email: user.email })).isEmailVerified).toBe(true);
        expect((await request(app).get(auth(`verify-email/${token}`))).status).toBe(400);
    });

    it("should let an unverified user log in and resend the link", async () => {
        const { accessToken, user: loggedIn } = (await login(user.password)).body.data;
        expect(loggedIn.isEmailVerified).toBe(false);
        const first = lastToken("verify-email");
        const resend = () => request(app).post(auth("resend-email-verification")).set("Authorization", `Bearer ${accessToken}`);

        expect((await resend()).status).toBe(200);
        const second = lastToken("verify-email");
        expect((await request(app).get(auth(`verify-email/${first}`))).status).toBe(400);
        expect((await request(app).get(auth(`verify-email/${second}`))).status).toBe(200);
        expect((await resend()).status).toBe(400);
    });

    it("should still register, and say so, when the email could not be sent", async () => {
        refuse = true;
        const res = await request(app).post(auth("register")).send({ ...user, username: "other", email: "other@example.com" });
        expect(res.status).toBe(201);
        expect(res.body.message).toMatch(/could not be sent/);
    });

    it("should not let a username add HTML to the email", async () => {
        await request(app).post(auth("register")).send({ ...user, username: "<b>x</b>", email: "html@example.com" });
        expect(emails.at(-1).htmlContent).not.toContain("<b>x</b>");
    });
});

describe("Sending through Brevo", () => {
    it("should send from MAIL_FROM with the API key", () => {
        expect(emails.at(-1)).toMatchObject({
            url: "https://api.brevo.com/v3/smtp/email",
            headers: { "api-key": "test_brevo_key" },
            sender: { name: "SpendSort", email: "sender@example.com" },
            to: [{ email: user.email }],
            subject: "Please verify your email"
        });
    });

    it("should report a missing setting instead of claiming the email was sent", async () => {
        const { MAIL_FROM } = process.env;
        delete process.env.MAIL_FROM;
        const { status } = await forgot();
        process.env.MAIL_FROM = MAIL_FROM;
        expect(status).toBe(502);
    });
});
