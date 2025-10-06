const express = require("express");
const router = express.Router();
const {
  registerUser,
  loginUser,
  registerAdmin,
} = require("../controllers/authController");

// Route for regular user registration
router.post("/register", registerUser);

// Route for user login
router.post("/login", loginUser);

// A hard-to-guess, one-time-use route for initial admin setup
router.post("/setup-initial-admin-0a9b8c7d", registerAdmin);

module.exports = router;
