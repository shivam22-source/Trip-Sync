const express = require("express");
const rateLimit = require("express-rate-limit");
const passport = require("../config/passport");
const validate = require("../middleware/validate.middleware");
const {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require("../validations/request.schemas");

const {
  registerUser,
  loginUser,
  googleCallback,
  forgotPassword,
  resetPassword,
} = require("../controllers/auth.controller");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many login attempts. Please try again later.",
  },
});

function redirectGoogleFailure(res) {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

  return res.redirect(`${frontendUrl}/login?error=google-auth-failed`);
}

router.post("/register", authLimiter, validate(registerSchema), registerUser);

router.post("/login", authLimiter, validate(loginSchema), loginUser);

router.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), forgotPassword);

router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  })
);

router.get(
  "/google/callback",
  (req, res, next) => {
    passport.authenticate("google", { session: false }, (error, user) => {
      if (error || !user) {
        return redirectGoogleFailure(res);
      }

      req.user = user;
      return next();
    })(req, res, next);
  },
  googleCallback
);

module.exports = router;
