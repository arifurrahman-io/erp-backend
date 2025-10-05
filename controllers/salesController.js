const Sale = require("../models/saleModel");
const Product = require("../models/productModel");
const Customer = require("../models/customerModel");

// @desc    Get all sales records
// @route   GET /api/sales
// @access  Private/Admin
exports.getAllSales = async (req, res) => {
  try {
    // Find all sales and populate the necessary fields
    const sales = await Sale.find({})
      .sort({ saleDate: -1 }) // Sort by date, newest first
      .populate("customer", "name phone balance") // CHANGE 1: Populate customer with name and phone
      .populate({
        // CHANGE 2: Populate product name within the products array
        path: "products.product",
        select: "name",
      });

    res.status(200).json({
      success: true,
      data: sales,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// @desc    Create a new sale
// @route   POST /api/sales
// @access  Private/Admin
exports.createSale = async (req, res) => {
  const { customer: customerId, products, amountPaid } = req.body;

  try {
    // ১. প্রথমে কাস্টমারকে খুঁজে বের করুন
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }

    // ২. কাস্টমারের তৎকালীন ব্যালেন্স (previous balance) একটি ভেরিয়েবলে রাখুন
    const previousBalance = customer.balance;

    // ৩. বর্তমান সেলের হিসাব করুন
    const totalAmount = products.reduce(
      (acc, item) => acc + item.priceAtSale * item.quantity,
      0
    );
    const currentInvoiceDue = totalAmount - amountPaid;

    // ৪. নতুন সেল ডকুমেন্ট তৈরি করুন এবং previousBalance সেভ করুন
    const sale = await Sale.create({
      customer: customerId,
      products,
      totalAmount,
      amountPaid,
      previousBalance: previousBalance, // তৎকালীন ব্যালেন্স এখানে সেভ করুন
    });

    // ৫. সবশেষে কাস্টমারের মূল ব্যালেন্স আপডেট করুন
    customer.balance -= currentInvoiceDue;
    await customer.save();

    // ৬. স্টক আপডেট করুন
    for (const item of products) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { quantity: -item.quantity },
      });
    }

    res.status(201).json({ success: true, data: sale });
  } catch (error) {
    console.error("Error creating sale:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// @desc    Get a single sale by ID
// @route   GET /api/sales/:id
// @access  Private/Admin
exports.getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate("customer", "name phone balance") // Populate customer details
      .populate({
        // Populate product details within the array
        path: "products.product",
        select: "name",
      });

    if (sale) {
      res.status(200).json({
        success: true,
        data: sale,
      });
    } else {
      res.status(404).json({ success: false, message: "Sale not found" });
    }
  } catch (error) {
    console.error("Error fetching sale by ID:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
