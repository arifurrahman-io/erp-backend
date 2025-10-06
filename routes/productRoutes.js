const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware"); // Import both protect and admin middleware

const {
  getAllProducts,
  getProductById, // It's good practice to have a route to get a single product
  createProduct,
  updateProduct,
  deleteProduct,
  getStockReport,
} = require("../controllers/productController");

// All routes defined below this line will be protected and require a valid login token.
router.use(protect);

// Routes for getting all products and creating a new one
router.route("/").get(getAllProducts).post(createProduct);

// Routes for a single product by its ID
router
  .route("/:id")
  .get(getProductById)
  .put(updateProduct)
  .delete(admin, deleteProduct); // Only an admin can delete a product

router.route("/report/stock").get(protect, getStockReport);

module.exports = router;
