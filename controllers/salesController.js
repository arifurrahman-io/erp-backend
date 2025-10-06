const Sale = require("../models/saleModel");
const Product = require("../models/productModel");
const Customer = require("../models/customerModel");
const mongoose = require("mongoose");

/**
 * @desc    Get all sales records with filtering and summaries
 * @route   GET /api/sales
 * @access  Private
 */
exports.getAllSales = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.saleDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    // --- 1. Get the detailed list of sales for the table ---
    const sales = await Sale.find(dateFilter)
      .sort({ saleDate: -1 })
      .populate("customer", "name phone balance")
      .populate({ path: "products.product", select: "name" });

    // --- 2. Calculate Summary Data using Aggregation (More performant) ---
    const summaryStats = await Sale.aggregate([
      { $match: dateFilter },
      { $unwind: "$products" },
      {
        $lookup: {
          from: Product.collection.name,
          localField: "products.product",
          foreignField: "_id",
          as: "productDetail",
        },
      },
      { $unwind: "$productDetail" },
      {
        $group: {
          _id: "$_id",
          totalRevenue: { $first: "$totalAmount" },
          totalCost: {
            $sum: {
              $multiply: ["$products.quantity", "$productDetail.costPrice"],
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalRevenue" },
          totalCost: { $sum: "$totalCost" },
        },
      },
    ]);

    const summary = {
      totalRevenue: summaryStats[0]?.totalRevenue || 0,
      totalProfit:
        (summaryStats[0]?.totalRevenue || 0) -
        (summaryStats[0]?.totalCost || 0),
    };

    // --- 3. Prepare Data for Chart using Aggregation ---
    const salesForChart = await Sale.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$saleDate" } },
          sales: { $sum: "$totalAmount" },
        },
      },
      { $sort: { _id: 1 } }, // Sort by date ascending
      { $project: { _id: 0, date: "$_id", sales: "$sales" } },
    ]);

    res.status(200).json({
      success: true,
      summary,
      salesForChart,
      sales,
    });
  } catch (error) {
    console.error("Error in getAllSales:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

/**
 * @desc    Create a new sale
 */
exports.createSale = async (req, res) => {
  const { customer: customerId, products, amountPaid } = req.body;
  try {
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }
    const previousBalance = customer.balance;
    const totalAmount = products.reduce(
      (acc, item) => acc + item.priceAtSale * item.quantity,
      0
    );
    const currentInvoiceDue = totalAmount - amountPaid;

    const sale = await Sale.create({
      customer: customerId,
      products,
      totalAmount,
      amountPaid,
      previousBalance: previousBalance,
    });

    customer.balance -= currentInvoiceDue;
    await customer.save();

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

/**
 * @desc    Get a single sale by ID
 */
exports.getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate("customer", "name phone balance")
      .populate({ path: "products.product", select: "name" });
    if (sale) {
      res.status(200).json({ success: true, data: sale });
    } else {
      res.status(404).json({ success: false, message: "Sale not found" });
    }
  } catch (error) {
    console.error("Error fetching sale by ID:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

/**
 * @desc    Update a sale
 */
exports.updateSale = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ message: "Sale not found" });
    }
    const oldDue = sale.totalAmount - sale.amountPaid;
    const newPaidAmount = req.body.amountPaid;
    const newDue = sale.totalAmount - newPaidAmount;
    const balanceChange = oldDue - newDue;

    await Customer.findByIdAndUpdate(sale.customer, {
      $inc: { balance: -balanceChange },
    });

    sale.amountPaid = newPaidAmount;
    await sale.save();
    res.status(200).json({ success: true, data: sale });
  } catch (error) {
    console.error("Error updating sale:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * @desc    Delete a sale
 */
exports.deleteSale = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ message: "Sale not found" });
    }
    const dueFromThisSale = sale.totalAmount - sale.amountPaid;
    await Customer.findByIdAndUpdate(sale.customer, {
      $inc: { balance: dueFromThisSale },
    });

    for (const item of sale.products) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { quantity: item.quantity },
      });
    }
    await sale.deleteOne();
    res
      .status(200)
      .json({ success: true, message: "Sale deleted and inventory restored." });
  } catch (error) {
    console.error("Error deleting sale:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
