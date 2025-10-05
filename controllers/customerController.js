const Customer = require("../models/customerModel");
const Sale = require("../models/saleModel");
const Payment = require("../models/paymentModel");

// @desc    Get all customers
// @route   GET /api/customers
// @access  Private/Admin
exports.getAllCustomers = async (req, res) => {
  try {
    const customers = await Customer.find({});
    res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    console.error("Error fetching customers:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// @desc    Create a new customer
// @route   POST /api/customers
// @access  Private/Admin
exports.createCustomer = async (req, res) => {
  try {
    const { name, phone, email, address } = req.body;

    // Basic validation
    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: "Please provide a name and phone number.",
      });
    }

    // Check if customer already exists by phone number
    const customerExists = await Customer.findOne({ phone });
    if (customerExists) {
      return res.status(400).json({
        success: false,
        message: "A customer with this phone number already exists.",
      });
    }

    const customer = await Customer.create({
      name,
      phone,
      email,
      address,
    });

    res.status(201).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    console.error("Error creating customer:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// @desc    Get a single customer by ID
// @route   GET /api/customers/:id
// @access  Private/Admin
exports.getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found." });
    }

    res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    console.error("Error fetching customer by ID:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// @desc    Update a customer
// @route   PUT /api/customers/:id
// @access  Private/Admin
exports.updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      new: true, // Return the updated document
      runValidators: true, // Run schema validators
    });

    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found." });
    }

    res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    console.error("Error updating customer:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// @desc    Delete a customer
// @route   DELETE /api/customers/:id
// @access  Private/Admin
exports.deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);

    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found." });
    }

    res.status(200).json({
      success: true,
      message: "Customer deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// @desc    Get a customer's ledger (all transactions)
// @route   GET /api/customers/:id/ledger
// @access  Private/Admin
exports.getCustomerLedger = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }

    // Find all sales associated with this customer
    const sales = await Sale.find({ customer: req.params.id }).sort({
      saleDate: 1,
    });

    // Format transactions for the ledger
    const transactions = sales.map((sale) => ({
      date: sale.saleDate,
      description: `Sale (Invoice #${sale._id.toString().slice(-6)})`, // Example description
      debit: sale.totalAmount,
      credit: sale.amountPaid,
    }));

    res.status(200).json({
      customer: {
        _id: customer._id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address,
      },
      transactions,
    });
  } catch (error) {
    console.error("Error fetching customer ledger:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Get a customer's ledger (all transactions)
// @route   GET /api/customers/:id/ledger
// @access  Private/Admin
exports.getCustomerLedger = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }

    // 1. Fetch all sales for this customer
    const sales = await Sale.find({ customer: req.params.id });

    // 2. Fetch all payments for this customer
    const payments = await Payment.find({ customer: req.params.id });

    // 3. Format sales into a standard transaction format
    // CHANGE 1: Add 'type' and 'originalId' to sale transactions
    const saleTransactions = sales.map((sale) => ({
      date: sale.saleDate,
      description: `Sale (Invoice #${sale._id.toString().slice(-6)})`,
      debit: sale.totalAmount,
      credit: sale.amountPaid,
      type: "sale", // Add this line
      originalId: sale._id, // Add this line
    }));

    // CHANGE 2: Add 'type' and 'originalId' to payment transactions
    const paymentTransactions = payments.map((payment) => ({
      date: payment.date,
      description: payment.notes || "Payment Received",
      debit: 0,
      credit: payment.amount,
      type: "payment", // Add this line
      originalId: payment._id, // Add this line
    }));

    // 5. Combine and sort all transactions by date
    const transactions = [...saleTransactions, ...paymentTransactions].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    res.status(200).json({
      customer: {
        _id: customer._id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address,
      },
      transactions, // Send the combined and sorted list
    });
  } catch (error) {
    console.error("Error fetching customer ledger:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
