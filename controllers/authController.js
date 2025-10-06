const User = require("../models/userModel");
const jwt = require("jsonwebtoken"); // CHANGE 1: Correctly import the library

// Helper function to generate a JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

/**
 * @desc    Register a new regular user
 */
exports.registerUser = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({
      name,
      email,
      password,
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    // CHANGE 2: Log the specific error for easier debugging
    console.error("Error in registerUser:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * @desc    Auth user & get token (Login)
 */
exports.loginUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.status(200).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    // CHANGE 2: Log the specific error
    console.error("Error in loginUser:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * @desc    Register the first admin user
 */
exports.registerAdmin = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const adminExists = await User.findOne({ role: "admin" });
    if (adminExists) {
      return res
        .status(400)
        .json({ message: "An admin account already exists." });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: "admin",
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Invalid admin data" });
    }
  } catch (error) {
    // CHANGE 2: Log the specific error
    console.error("Error in registerAdmin:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
