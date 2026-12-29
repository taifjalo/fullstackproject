const { MongoClient, ServerApiVersion } = require('mongodb');
require("dotenv").config({ path: "./config.env" });


const client = new MongoClient(process.env.ATLAS_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

let database;

module.exports = {
  connectToServer: async () => {
    try {
      await client.connect();
      database = client.db("habitData");
      console.log("Connected to MongoDB.");
    } catch (err) {
      console.error("MongoDB connection error:", err);
    }
  },

  getDb: () => {
    return database;
  },

  close: () => client.close()
};
