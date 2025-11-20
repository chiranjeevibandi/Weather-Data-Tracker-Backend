// const express = require("express");
// const cors = require("cors");
// const { MongoClient, ServerApiVersion } = require("mongodb");
// require("dotenv").config();

import { ObjectId } from "mongodb";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import cors from "cors";
import { MongoClient, ServerApiVersion } from "mongodb";
import dotenv from "dotenv";
dotenv.config(); // must be before using process.env

// To get __dirname equivalent in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB connection
const client = new MongoClient(process.env.MONGO_URI, {
  serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true }
});

let collection;

async function init() {
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME || "api_project");
    collection = db.collection(process.env.COLLECTION || "api_data");
    console.log("✅ Connected to MongoDB and ready.");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1);
  }
}
init();

// Health check
app.get("/health", (req, res) => res.json({ status: "ok" }));

// Save weather
app.post("/save-weather", async (req, res) => {
  try {
    const { city, weather } = req.body;
    if (!city || !weather) return res.status(400).json({ error: "city and weather are required" });

    const doc = {
      city,
      tempC: weather?.main?.temp,
      feelsLikeC: weather?.main?.feels_like,
      humidity: weather?.main?.humidity,
      description: weather?.weather?.[0]?.description,
      icon: weather?.weather?.[0]?.icon,
      wind: weather?.wind,
      coord: weather?.coord,
      raw: weather,
      savedAt: new Date()
    };

    const result = await collection.insertOne(doc);
    res.json({ ok: true, id: result.insertedId });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "db_insert_failed" });
  }
});

// Fetch saved weather
app.get("/get-weather", async (req, res) => {
  try {
    const allData = await collection.find().sort({ savedAt: -1 }).toArray();
    res.json(allData);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});



// DELETE - delete a record by ID

app.delete("/delete-weather/:id", async (req, res) => {
  const id = req.params.id;

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid id" });
  }

  try {
    const result = await collection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 1) {
      res.json({ ok: true });
    } else {
      res.status(404).json({ error: "Record not found" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "db_delete_failed" });
  }
});

// PATCH - update a record by ID
app.patch("/update-weather/:id", async (req, res) => {
  const id = req.params.id;
  const updateData = req.body; // Expect partial fields like { description: "Sunny", tempC: 30 }

  if (!ObjectId.isValid(id)) return res.status(400).json({ error: "Invalid id" });

  try {
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );
    if (result.matchedCount === 1) {
      res.json({ ok: true });
    } else {
      res.status(404).json({ error: "Record not found" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "db_update_failed" });
  }
});





const PORT = process.env.PORT || 4444;
app.listen(PORT, () => console.log(`🚀 Backend listening on http://localhost:${PORT}`));