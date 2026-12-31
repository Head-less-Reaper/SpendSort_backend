import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

let mongoServer;

process.env.ACCESS_TOKEN = process.env.ACCESS_TOKEN || "test_jwt_access_secret_key_123456789";
process.env.REFRESH_TOKEN = process.env.REFRESH_TOKEN || "test_jwt_refresh_secret_key_123456789";
process.env.ACCESS_TOKEN_EXPIRY = "1d";
process.env.REFRESH_TOKEN_EXPIRY = "7d";
process.env.BREVO_API_KEY = "test_brevo_key";
process.env.MAIL_FROM = "sender@example.com";
process.env.NODE_ENV = "test";

// Stands in for Brevo, so tests never send a real email
globalThis.fetch = async () => new Response('{"messageId":"test"}', { status: 201 });

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
});

afterEach(async () => {
    if (mongoose.connection.readyState === 1) {
        const collections = mongoose.connection.collections;
        for (const key in collections) {
            await collections[key].deleteMany({});
        }
    }
});

afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
    if (mongoServer) {
        await mongoServer.stop();
    }
});
