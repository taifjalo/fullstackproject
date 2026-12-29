// API tests: they start the real Express app on a free port and use a real MongoDB.
// Run: ATLAS_URI=mongodb://127.0.0.1:27017 npm test   (use an empty test database)
process.env.SECRETKEY = process.env.SECRETKEY || "test-only-secret";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const connect = require("../connect");
const app = require("../app");

let server, base;
const stamp = Date.now();
const anna = { name: "Anna", email: `anna-${stamp}@example.com`, password: "anna-secret" };
const olli = { name: "Olli", email: `olli-${stamp}@example.com`, password: "olli-secret" };

async function call(method, path, { token, body } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, data: await response.json().catch(() => null) };
}

const payload = (token) =>
  JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());

async function login(user) {
  const { data } = await call("POST", "/users/login", { body: user });
  return data.token;
}

before(async () => {
  await connect.connectToServer();
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  for (const user of [anna, olli]) {
    const { data } = await call("POST", "/users", { body: user });
    user.id = data.insertedId;
    user.token = await login(user);
  }
});

after(async () => {
  for (const user of [anna, olli]) {
    await call("DELETE", `/users/${user.id}`, { token: user.token });
  }
  server.close();
  await connect.close();
});

test("login fails with a wrong password", async () => {
  const { data } = await call("POST", "/users/login", {
    body: { email: anna.email, password: "wrong" },
  });
  assert.equal(data.success, false);
  assert.equal(data.token, undefined);
});

test("login rejects a query object in place of an email", async () => {
  const { status } = await call("POST", "/users/login", {
    body: { email: { $ne: null }, password: anna.password },
  });
  assert.equal(status, 400);
});

test("the token does not hold the password hash", () => {
  assert.equal("password" in payload(anna.token), false);
  assert.equal(payload(anna.token).name, "Anna");
});

test("the list of all users is not public", async () => {
  const { status } = await call("GET", "/users");
  assert.equal(status, 404);
});

test("an account cannot be read, changed or deleted without login", async () => {
  for (const method of ["GET", "PUT", "DELETE"]) {
    const { status } = await call(method, `/users/${anna.id}`, {
      body: method === "PUT" ? { name: "X" } : undefined,
    });
    assert.equal(status, 401, method);
  }
});

test("a user cannot touch another user's account", async () => {
  for (const method of ["GET", "PUT", "DELETE"]) {
    const { status } = await call(method, `/users/${anna.id}`, {
      token: olli.token,
      body: method === "PUT" ? { name: "X" } : undefined,
    });
    assert.equal(status, 403, method);
  }
});

test("own account is returned without the password hash", async () => {
  const { status, data } = await call("GET", `/users/${anna.id}`, { token: anna.token });
  assert.equal(status, 200);
  assert.equal(data.email, anna.email);
  assert.equal("password" in data, false);
});

test("a changed password still works at login", async () => {
  olli.password = "olli-new-secret";
  await call("PUT", `/users/${olli.id}`, {
    token: olli.token,
    body: { password: olli.password },
  });
  assert.ok(await login(olli));
});

test("habits need a login", async () => {
  const { status } = await call("GET", "/habits");
  assert.equal(status, 401);
});

test("a new user gets an empty list, not an error", async () => {
  const { status, data } = await call("GET", "/habits", { token: olli.token });
  assert.equal(status, 200);
  assert.deepEqual(data, []);
});

test("a habit can be created, read, changed and deleted by its owner only", async () => {
  const created = await call("POST", "/habits", {
    token: anna.token,
    body: { title: "Walk", description: "30 min" },
  });
  const path = `/habits/${created.data.insertedId}`;

  assert.equal((await call("GET", "/habits", { token: olli.token })).data.length, 0);
  assert.equal((await call("GET", path, { token: olli.token })).status, 404);
  assert.equal((await call("PUT", path, { token: olli.token, body: { title: "X" } })).status, 404);
  assert.equal((await call("DELETE", path, { token: olli.token })).status, 404);

  assert.equal((await call("GET", path, { token: anna.token })).data.title, "Walk");
  await call("PUT", path, { token: anna.token, body: { title: "Run" } });
  assert.equal((await call("GET", path, { token: anna.token })).data.title, "Run");
  assert.equal((await call("DELETE", path, { token: anna.token })).status, 200);
  assert.equal((await call("GET", path, { token: anna.token })).status, 404);
});

test("a malformed habit id gives 400", async () => {
  const { status } = await call("GET", "/habits/not-an-id", { token: anna.token });
  assert.equal(status, 400);
});
