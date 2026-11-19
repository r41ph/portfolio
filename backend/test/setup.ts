// Tests must not depend on a local .env or a real database.
process.env.NODE_ENV = "test";
process.env.JWT_KEY = "test-jwt-key";
delete process.env.MONGODB_URI;
