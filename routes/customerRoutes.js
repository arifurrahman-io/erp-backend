const express = require("express");
const router = express.Router();

// Import all the functions from the customer controller
const {
  getAllCustomers,
  createCustomer,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
  getCustomerLedger,
} = require("../controllers/customerController");

// Routes for getting all customers and creating a new customer
router.route("/").get(getAllCustomers).post(createCustomer);

// SPECIFIC ROUTE FOR LEDGER - place this before the general /:id route
router.route("/:id/ledger").get(getCustomerLedger);

// Routes for getting, updating, and deleting a single customer by their ID
router
  .route("/:id")
  .get(getCustomerById)
  .put(updateCustomer)
  .delete(deleteCustomer);

module.exports = router;
