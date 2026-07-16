import express from "express";
import morgan from "morgan";
import path from "node:path";

import router from "./routes/index.js";

const app = express();

// Middlewares
app.use(morgan("dev"));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Routes
app.use(router);

// Static Content
app.use(express.static(path.join(import.meta.dirname, "public")));

app.listen(3000);
console.log("Server Listening...");
