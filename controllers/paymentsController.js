const Payment = require("../models/paymentModel");
const Customer = require("../models/customerModel");

// @desc    Create a new payment
// @route   POST /api/payments
// @access  Private/Admin
exports.createPayment = async (req, res) => {
  try {
    const { customer, amount, date, notes } = req.body;

    if (!customer || !amount) {
      return res
        .status(400)
        .json({ message: "Customer and amount are required." });
    }

    // Create the payment record
    const payment = await Payment.create({
      customer,
      amount,
      date,
      notes,
    });

    // Update the customer's balance (decrease their due amount)
    await Customer.findByIdAndUpdate(customer, { $inc: { balance: amount } });

    res.status(201).json({ success: true, data: payment });
  } catch (error) {
    console.error("Error creating payment:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
