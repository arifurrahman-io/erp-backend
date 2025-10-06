const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware"); // Import the security middleware

const {
  getAllCustomers,
  createCustomer,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
  getCustomerLedger,
} = require("../controllers/customerController");

// All routes below this point will require a valid login token.
router.use(protect);

// Routes for getting all customers and creating a new customer
router.route("/").get(getAllCustomers).post(createCustomer);

// Route for getting a customer's ledger
router.route("/:id/ledger").get(getCustomerLedger);

// Routes for getting, updating, and deleting a single customer
router
  .route("/:id")
  .get(getCustomerById)
  .put(updateCustomer)
  .delete(admin, deleteCustomer); // Only an admin can delete a customer

module.exports = router;
