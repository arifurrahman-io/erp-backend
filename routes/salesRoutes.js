const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");

const {
  getAllSales,
  createSale,
  getSaleById,
  updateSale,
  deleteSale,
} = require("../controllers/salesController");

// All routes below are protected
router.use(protect);

// Routes for getting all sales and creating a new one
router.route("/").get(getAllSales).post(createSale);

// Routes for a single sale
router
  .route("/:id")
  .get(getSaleById)
  .put(admin, updateSale) // Only admins can update
  .delete(admin, deleteSale); // Only admins can delete

module.exports = router;
