import express from "express";
import cors from "cors";
import chatRoutes from "./routes/chatRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import ticketRoutes from "./routes/ticketRoutes.js";
import { jsonSyntaxErrorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "daily-brew-backend" });
});

app.use("/api/chat", chatRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/tickets", ticketRoutes);

app.use(jsonSyntaxErrorHandler);

export default app;

