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
 * @desc    Create a new sale (with transaction)
 */
exports.createSale = async (req, res) => {
  const { customer: customerId, products, amountPaid } = req.body;

  // Start a session for the transaction
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const customer = await Customer.findById(customerId).session(session);
    if (!customer) {
      throw new Error("Customer not found");
    }

    const previousBalance = customer.balance;
    const totalAmount = products.reduce(
      (acc, item) => acc + item.priceAtSale * item.quantity,
      0
    );
    const currentInvoiceDue = totalAmount - amountPaid;

    // Create the sale within the transaction
    const saleArray = await Sale.create(
      [
        {
          customer: customerId,
          products,
          totalAmount,
          amountPaid,
          previousBalance: previousBalance,
        },
      ],
      { session }
    );
    const sale = saleArray[0];

    // Update customer's balance within the transaction
    customer.balance -= currentInvoiceDue;
    await customer.save({ session });

    // Update product stock within the transaction
    for (const item of products) {
      const product = await Product.findById(item.product).session(session);
      if (!product || product.quantity < item.quantity) {
        throw new Error(
          `Not enough stock for product: ${product?.name || "Unknown"}`
        );
      }
      product.quantity -= item.quantity;
      await product.save({ session });
    }

    // If all operations succeed, commit the transaction
    await session.commitTransaction();
    res.status(201).json({ success: true, data: sale });
  } catch (error) {
    // If any operation fails, abort the transaction
    await session.abortTransaction();
    console.error("Error creating sale:", error);
    res
      .status(500)
      .json({ success: false, message: error.message || "Server Error" });
  } finally {
    // End the session
    session.endSession();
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
 * @desc    Delete a sale (with transaction)
 */
exports.deleteSale = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const sale = await Sale.findById(req.params.id).session(session);
    if (!sale) {
      throw new Error("Sale not found");
    }

    // Revert customer balance
    const dueFromThisSale = sale.totalAmount - sale.amountPaid;
    await Customer.findByIdAndUpdate(
      sale.customer,
      { $inc: { balance: dueFromThisSale } },
      { session }
    );

    // Add stock back to products
    for (const item of sale.products) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { quantity: item.quantity } },
        { session }
      );
    }

    // Delete the sale
    await sale.deleteOne({ session });

    await session.commitTransaction();
    res.status(200).json({
      success: true,
      message: "Sale deleted and inventory/balance restored.",
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Error deleting sale:", error);
    res
      .status(500)
      .json({ success: false, message: error.message || "Server Error" });
  } finally {
    session.endSession();
  }
};
