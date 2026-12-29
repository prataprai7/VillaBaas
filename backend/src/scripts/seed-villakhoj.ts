// Adds the 17 VillaKhoj villas to the database that MONGODB_URL points to:
//   npm run seed:villakhoj
//
// Safe to run again: villas that are already there keep any changes made in the
// admin panel. Options, after "--":
//   --update      write the prices, photos and texts from this project again
//   --hide-older  hide villas that are not one of the 17 (they stay in the
//                 database and can be shown again in the admin panel)
import mongoose from "mongoose";
import dotenv from "dotenv";
import { VillaModel } from "../models/villa.model";
import { VILLAKHOJ_VILLAS } from "../data/villakhoj-villas";
import { seedVillaKhoj } from "../data/seed-villakhoj";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://localhost:27017/villabaas-db";

async function run() {
    await mongoose.connect(MONGODB_URL);
    console.log("Connected to the database:", mongoose.connection.name);

    const result = await seedVillaKhoj(VILLAKHOJ_VILLAS, {
        update: process.argv.includes("--update"),
        hideOlder: process.argv.includes("--hide-older"),
    });
    console.log("Added:", result.added.join(", ") || "none");
    console.log("Updated:", result.updated.join(", ") || "none");
    console.log("Left as they were:", result.kept.join(", ") || "none");
    console.log("Hidden:", result.hidden.join(", ") || "none");
    console.log("Villas guests can see now:", await VillaModel.countDocuments({ isActive: { $ne: false } }));
}

run()
    .catch((error) => {
        console.error("Failed:", error);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
