const express = require("express");
const router = express.Router();
const { getDashboardSummary } = require("../controllers/analyticsController");
const { protect } = require("../middleware/authMiddleware"); // CHANGE 1: Import the middleware

// Define the route to get dashboard summary data
// This route is now protected and requires a valid login token.
router.route("/summary").get(protect, getDashboardSummary); // CHANGE 2: Apply the middleware

module.exports = router;
