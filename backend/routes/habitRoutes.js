const express = require("express");
const database = require("../connect");
const ObjectId = require("mongodb").ObjectId;
const verifyToken = require("../middleware/verifyToken");

let habitRoutes = express.Router();

// Every query below also checks the author, so a user sees and changes only their own habits.
function ownHabit(request) {
  return {
    _id: new ObjectId(request.params.id),
    author: request.user._id,
  };
}

function validId(request, response, next) {
  if (!ObjectId.isValid(request.params.id)) {
    return response.status(400).json({ message: "Invalid id" });
  }
  next();
}

//#1 - Retrieve all own habits
habitRoutes.route("/habits").get(verifyToken, async (request, response) => {
  let db = database.getDb();
  let data = await db
    .collection("habits")
    .find({ author: request.user._id })
    .toArray();
  response.json(data);
});

//#2 - Retrieve one own habit
habitRoutes
  .route("/habits/:id")
  .get(verifyToken, validId, async (request, response) => {
    let db = database.getDb();
    let data = await db.collection("habits").findOne(ownHabit(request));
    if (!data) {
      return response.status(404).json({ message: "Habit not found" });
    }
    response.json(data);
  });

//#3 - Create a habit
habitRoutes.route("/habits").post(verifyToken, async (request, response) => {
  let db = database.getDb();
  let data = await db.collection("habits").insertOne({
    title: request.body.title,
    description: request.body.description,
    content: request.body.content,
    author: request.user._id,
    dateCreated: request.body.dateCreated,
    imageId: request.body.imageId,
  });
  response.json(data);
});

//#4 - Update one own habit. The author cannot be changed.
habitRoutes
  .route("/habits/:id")
  .put(verifyToken, validId, async (request, response) => {
    let db = database.getDb();
    let data = await db.collection("habits").updateOne(ownHabit(request), {
      $set: {
        title: request.body.title,
        description: request.body.description,
        content: request.body.content,
        dateCreated: request.body.dateCreated,
        imageId: request.body.imageId,
      },
    });
    if (data.matchedCount === 0) {
      return response.status(404).json({ message: "Habit not found" });
    }
    response.json(data);
  });

//#5 - Delete one own habit
habitRoutes
  .route("/habits/:id")
  .delete(verifyToken, validId, async (request, response) => {
    let db = database.getDb();
    let data = await db.collection("habits").deleteOne(ownHabit(request));
    if (data.deletedCount === 0) {
      return response.status(404).json({ message: "Habit not found" });
    }
    response.json(data);
  });

module.exports = habitRoutes;
