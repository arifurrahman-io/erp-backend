const express = require("express");
const router = express.Router();
const {
  registerAdmin,
  registerUser,
  loginUser,
} = require("../controllers/authController");

router.post("/register", registerUser);
router.post("/login", loginUser);

// Use a hard-to-guess route for initial admin setup
router.post("/setup-initial-admin-0a9b8c7d", registerAdmin);

module.exports = router;
