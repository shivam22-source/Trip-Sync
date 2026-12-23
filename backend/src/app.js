const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const multer = require("multer");
const mongoSanitize = require("@exortek/express-mongo-sanitize");
const xssClean = require("./middleware/xss.middleware");
const { allowedOrigins } = require("./config/cors");
const passport = require("./config/passport");

const app = express();
app.set("trust proxy", 1);
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/user.routes");
const tripRoutes = require("./routes/trip.routes");
const messageRoutes = require("./routes/message.routes");
const expenseRoutes = require("./routes/expense.routes");
const notificationRoutes = require("./routes/notification.routes");
const aiRoutes = require("./routes/ai.routes");

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(helmet());
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize());
app.use(xssClean());

app.use(cookieParser());
app.use(passport.initialize());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);
app.get("/", (req, res) => {
  res.send("API Running");
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file must be 5MB or smaller"
        : err.message;
    return res.status(400).json({ message });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  if (err?.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }

  return res.status(500).json({ message: "Internal server error" });
});

module.exports = app;
