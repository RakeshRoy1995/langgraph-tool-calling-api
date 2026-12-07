const express = require("express");
const { sequelize } = require("./models");
const productsRouter = require("./routes/products");

const app = express();
const port = Number(process.env.PORT) || 3000;

app.get("/health", async (req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ status: "ok" });
  } catch (error) {
    res.status(503).json({ status: "database unavailable" });
  }
});

app.use("/products", productsRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});

// Express 5 calls this callback on failure too, with the error.
const server = app.listen(port, (error) => {
  if (error) {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Stop the other process or set PORT to a different value.`);
    } else {
      console.error("Server failed to start:", error);
    }
    process.exit(1);
  }
  console.log(`Server listening on http://localhost:${port}`);
});

function shutdown() {
  server.close(() => sequelize.close().then(() => process.exit(0)));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
