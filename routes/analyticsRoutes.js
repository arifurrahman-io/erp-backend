const express = require("express");
const router = express.Router();
const { getDashboardSummary } = require("../controllers/analyticsController");
// const { protect, admin } = require('../middleware/authMiddleware'); // Optional: Add protection later

// Define the route to get dashboard summary data
// GET /api/analytics/summary
router.route("/summary").get(getDashboardSummary);

module.exports = router;
