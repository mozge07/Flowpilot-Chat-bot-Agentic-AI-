import dns from "node:dns";
import "dotenv/config";

import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import aiRouter from "./routes/ai.routes.js";
import faqRouter from "./routes/faq.routes.js";
import conversationRouter from "./routes/conversation.routes.js";
import messageRouter from "./routes/message.routes.js";
import agentRouter from "./routes/agent.routes.js";
import connectDB from "./config/db.js";
import documentRouter from "./routes/document.routes.js";
import authRoutes from "./routes/auth.routes.js";

// Optional DNS configuration for systems with DNS resolution issues
if (process.env.DNS_SERVERS) {
  const dnsServers = process.env.DNS_SERVERS.split(",").map(
    (server) => server.trim()
  );

  dns.setServers(dnsServers);
}

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// Routes
app.use("/api/ai", aiRouter);
app.use("/api/faqs", faqRouter);
app.use("/api/conversations", conversationRouter);
app.use("/api/messages", messageRouter);
app.use("/api/agents", agentRouter);
app.use("/api/documents", documentRouter);
app.use("/api/auth", authRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "FlowPilot API is running",
  });
});

// Server configuration
const PORT = process.env.PORT || 5000;

// Start server after MongoDB connects
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
