const Payment = require("../models/paymentModel");
const Customer = require("../models/customerModel");

/**
 * @desc    Create a new payment
 * @route   POST /api/payments
 * @access  Private
 */
exports.createPayment = async (req, res) => {
  try {
    const { customer, amount, date, notes } = req.body;

    if (!customer || !amount || amount <= 0) {
      return res
        .status(400)
        .json({ message: "Customer and a valid amount are required." });
    }

    const payment = await Payment.create({ customer, amount, date, notes });

    // A payment is a credit, so it increases the customer's balance (makes it less negative)
    await Customer.findByIdAndUpdate(customer, { $inc: { balance: amount } });

    res.status(201).json({ success: true, data: payment });
  } catch (error) {
    console.error("Error creating payment:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * @desc    Get all payments
 * @route   GET /api/payments
 * @access  Private
 */
exports.getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find({}).populate("customer", "name");
    res.status(200).json({ success: true, data: payments });
  } catch (error) {
    console.error("Error fetching payments:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * @desc    Delete a payment
 * @route   DELETE /api/payments/:id
 * @access  Private/Admin
 */
exports.deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    // Revert the balance change on the customer
    await Customer.findByIdAndUpdate(payment.customer, {
      $inc: { balance: -payment.amount },
    });

    await payment.deleteOne();

    res
      .status(200)
      .json({ success: true, message: "Payment deleted successfully" });
  } catch (error) {
    console.error("Error deleting payment:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
