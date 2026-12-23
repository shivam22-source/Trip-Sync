const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const socketAuthMiddleware = (socket, next) => {
  try {
    if (!process.env.JWT_SECRET) {
      return next(new Error("Authentication service unavailable"));
    }

    const authHeader = socket.handshake?.headers?.authorization;
    const headerToken =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;
    const token = socket.handshake?.auth?.token || headerToken;

    if (!token) {
      return next(new Error("Unauthorized"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (!decoded?.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
      return next(new Error("Invalid token"));
    }

    socket.userId = decoded.id.toString();
    return next();
  } catch (error) {
    if (error?.name === "TokenExpiredError") {
      return next(new Error("Token expired"));
    }
    return next(new Error("Invalid token"));
  }
};

module.exports = socketAuthMiddleware;
