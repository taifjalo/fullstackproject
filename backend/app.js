const express = require("express");
const cors = require("cors");
const multer = require("multer");
const habits = require("./routes/habitRoutes");
const users = require("./routes/userRoutes");
const awsRoutes = require("./routes/awsRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(multer().any());
app.use(habits);
app.use(users);
app.use(awsRoutes);

module.exports = app;
