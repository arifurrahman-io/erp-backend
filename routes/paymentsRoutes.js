const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");

const {
  createPayment,
  getAllPayments,
  deletePayment,
} = require("../controllers/paymentsController");

// All payment routes are protected and require a login
router.use(protect);

// Routes for getting all payments and creating a new one
router.route("/").get(getAllPayments).post(createPayment);

// Route for deleting a payment (restricted to admins)
router.route("/:id").delete(admin, deletePayment);

module.exports = router;
