import assert from "node:assert/strict";
import { after, before, mock, test } from "node:test";
import type { AddressInfo } from "node:net";
import express from "express";
import cookieParser from "cookie-parser";

const user = {
  id: "u1",
  firebaseUid: "uid1",
  email: "user@example.com",
  name: "User",
  photoUrl: null,
  role: "USER",
  tripCoins: 150,
};

let idTokenError: Error | null = null;
let dbUser: typeof user | null = user;

mock.module("../src/config/firebase.js", {
  exports: {
    auth: {
      verifyIdToken: async () => {
        if (idTokenError) throw idTokenError;
        return {
          uid: "uid1",
          email: user.email,
          email_verified: true,
          name: user.name,
          picture: null,
        };
      },
      createSessionCookie: async () => "session-cookie",
      verifySessionCookie: async () => ({ uid: "uid1" }),
    },
  },
});

mock.module("../src/config/prisma.js", {
  exports: {
    prisma: {
      user: {
        upsert: async () => dbUser,
        findUnique: async () => dbUser,
      },
    },
  },
});

let server: ReturnType<ReturnType<typeof express>["listen"]>;
let baseUrl: string;

before(async () => {
  const { default: authRoute } = await import("../src/routes/auth.route.js");
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/auth", authRoute);
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test("Google login, current user, logout clears session", async () => {
  const login = await fetch(`${baseUrl}/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firebaseToken: "id-token" }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie?.startsWith("token=session-cookie"));

  const me = await fetch(`${baseUrl}/auth/user`, { headers: { cookie } });
  assert.equal(me.status, 200);
  assert.deepEqual((await me.json()).user, {
    id: user.id,
    name: user.name,
    email: user.email,
    photoUrl: user.photoUrl,
    role: user.role,
    tripCoins: user.tripCoins,
  });

  const logout = await fetch(`${baseUrl}/auth/logout`, {
    method: "POST",
    headers: { cookie },
  });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie") ?? "", /token=;/);

  const noSession = await fetch(`${baseUrl}/auth/user`);
  assert.equal(noSession.status, 401);
});

test("invalid Firebase token returns 401, deleted user returns 401", async () => {
  idTokenError = new Error("invalid token");
  const badToken = await fetch(`${baseUrl}/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firebaseToken: "bad-token" }),
  });
  assert.equal(badToken.status, 401);
  idTokenError = null;

  dbUser = null;
  const missing = await fetch(`${baseUrl}/auth/user`, {
    headers: { cookie: "token=session-cookie" },
  });
  assert.equal(missing.status, 401);
  dbUser = user;
});
