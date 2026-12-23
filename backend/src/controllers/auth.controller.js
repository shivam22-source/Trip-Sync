const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { emailBloomFilter, isEmailBloomWarmed } = require("../utils/bloomFilter");

function sanitizeUser(user) {
  const userObj = typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete userObj.password;
  delete userObj.refreshToken;
  return userObj;
}

function createToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign(
    {
      id: userId,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
}

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Bloom filter fast-path: false => definitely not registered (skips DB read!)
    if (!isEmailBloomWarmed() || emailBloomFilter.mightContain(email)) {
      const existingUser = await User.findOne({ email });

      if (existingUser) {
        emailBloomFilter.add(email);
        return res.status(409).json({
          message: "User already exists",
        });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    emailBloomFilter.add(email);

    const token = createToken(user._id);

    res.status(201).json({
      message: "User registered successfully",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: "User already exists",
      });
    }
    console.error("Register error:", error?.message || error);
    res.status(500).json({
      message: "Failed to register user",
    });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    if (!user.password) {
      return res.status(400).json({
        message: "Please continue with Google for this account",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    const token = createToken(user._id);

    res.status(200).json({
      message: "Login successful",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Login error:", error?.message || error);
    res.status(500).json({
      message: "Failed to log in",
    });
  }
};

const googleCallback = async (req, res) => {
  try {
    const token = createToken(req.user._id);
    const user = encodeURIComponent(
      JSON.stringify({
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        profilePhoto: req.user.profilePhoto,
      })
    );
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

    // Use URL fragment so tokens are not sent in HTTP logs, proxies, or Referer headers.
    res.redirect(`${frontendUrl}/auth/google/success#token=${token}&user=${user}`);
  } catch {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    res.redirect(`${frontendUrl}/login?error=google-auth-failed`);
  }
};

module.exports = {
  registerUser,
  loginUser,
  googleCallback,
};
