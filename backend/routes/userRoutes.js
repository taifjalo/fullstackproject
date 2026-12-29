const express = require("express");
const database = require("../connect");
const ObjectId = require("mongodb").ObjectId;
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const verifyToken = require("../middleware/verifyToken");
require("dotenv").config({ path: "./config.env" });

let userRoutes = express.Router();
const SALT_ROUNDS = 10;

const isText = (value) => typeof value === "string" && value.trim() !== "";

// A user may only read, change or delete their own account.
function onlySelf(request, response, next) {
  if (request.user._id !== request.params.id) {
    return response.status(403).json({ message: "Not allowed" });
  }
  next();
}

//#1 - Retrieve own account, without the password hash
userRoutes
  .route("/users/:id")
  .get(verifyToken, onlySelf, async (request, response) => {
    let db = database.getDb();
    let data = await db
      .collection("users")
      .findOne(
        { _id: new ObjectId(request.params.id) },
        { projection: { password: 0 } }
      );
    if (!data) {
      return response.status(404).json({ message: "User not found" });
    }
    response.json(data);
  });

//#2 - Create an account
userRoutes.route("/users").post(async (request, response) => {
  const { name, email, password } = request.body;
  if (!isText(name) || !isText(email) || !isText(password)) {
    return response
      .status(400)
      .json({ message: "Name, email and password are required" });
  }

  let db = database.getDb();
  const takenEmail = await db.collection("users").findOne({ email });
  if (takenEmail) {
    return response.json({ message: "The email is taken" });
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  let data = await db.collection("users").insertOne({
    name,
    email,
    password: hash,
    joinDate: new Date(),
    habits: [],
  });
  response.json(data);
});

//#3 - Update own account. A new password is hashed before it is saved.
userRoutes
  .route("/users/:id")
  .put(verifyToken, onlySelf, async (request, response) => {
    const { name, email, password } = request.body;
    const changes = {};
    if (isText(name)) changes.name = name;
    if (isText(email)) changes.email = email;
    if (isText(password)) {
      changes.password = await bcrypt.hash(password, SALT_ROUNDS);
    }
    if (Object.keys(changes).length === 0) {
      return response.status(400).json({ message: "Nothing to update" });
    }

    let db = database.getDb();
    let data = await db
      .collection("users")
      .updateOne({ _id: new ObjectId(request.params.id) }, { $set: changes });
    response.json(data);
  });

//#4 - Delete own account
userRoutes
  .route("/users/:id")
  .delete(verifyToken, onlySelf, async (request, response) => {
    let db = database.getDb();
    let data = await db
      .collection("users")
      .deleteOne({ _id: new ObjectId(request.params.id) });
    response.json(data);
  });

//#5 - Login. The token holds only what the front end shows, never the password hash.
userRoutes.route("/users/login").post(async (request, response) => {
  const { email, password } = request.body;
  if (!isText(email) || !isText(password)) {
    return response
      .status(400)
      .json({ success: false, message: "Email and password are required" });
  }

  let db = database.getDb();
  const user = await db.collection("users").findOne({ email });
  if (!user) {
    return response.json({ success: false, message: "User not found" });
  }

  const passwordIsRight = await bcrypt.compare(password, user.password);
  if (!passwordIsRight) {
    return response.json({ success: false, message: "Incorrect Password" });
  }

  const token = jwt.sign(
    {
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
      joinDate: user.joinDate,
    },
    process.env.SECRETKEY,
    { expiresIn: "1h" }
  );
  response.json({ success: true, token });
});

module.exports = userRoutes;
