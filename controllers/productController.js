const Product = require("../models/productModel");
const StockMovement = require("../models/stockMovementModel");

/**
 * @desc    Get all active products with pagination
 * @route   GET /api/products
 */
exports.getAllProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const products = await Product.find({ isActive: true }) // Only get active products
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalProducts = await Product.countDocuments({ isActive: true });

    res.status(200).json({
      success: true,
      count: products.length,
      pagination: {
        totalPages: Math.ceil(totalProducts / limit),
        currentPage: page,
      },
      data: products,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// --- ADD THIS NEW FUNCTION ---
// @desc    Get a single product by ID
// @route   GET /api/products/:id
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (product) {
      res.status(200).json({ success: true, data: product });
    } else {
      res.status(404).json({ success: false, message: "Product not found" });
    }
  } catch (error) {
    console.error("Error fetching product by ID:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

/**
 * @desc    Create a new product and log initial stock
 */
exports.createProduct = async (req, res) => {
  try {
    const product = await Product.create(req.body);

    // Log the initial stock movement
    if (product.quantity > 0) {
      await StockMovement.create({
        product: product._id,
        quantityChange: product.quantity,
        type: "initial",
        notes: "Initial stock on product creation",
      });
    }

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

/**
 * @desc    Update a product and log stock changes
 */
exports.updateProduct = async (req, res) => {
  try {
    const oldProduct = await Product.findById(req.params.id);
    if (!oldProduct) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    const quantityBeforeUpdate = oldProduct.quantity;

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    const quantityChange = updatedProduct.quantity - quantityBeforeUpdate;

    // If stock quantity changed, log the movement
    if (quantityChange !== 0) {
      await StockMovement.create({
        product: updatedProduct._id,
        quantityChange: quantityChange,
        type: "adjustment",
        notes: `Manual stock update by user`,
      });
    }

    res.status(200).json({ success: true, data: updatedProduct });
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

/**
 * @desc    Deactivate a product (Soft Delete)
 */
exports.deleteProduct = async (req, res) => {
  try {
    // Instead of deleting, we set isActive to false
    const product = await Product.findByIdAndUpdate(req.params.id, {
      isActive: false,
    });

    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }
    res
      .status(200)
      .json({ success: true, message: "Product deactivated successfully" });
  } catch (error) {
    console.error("Error deactivating product:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

/*
 * @desc    Get a stock report for a specific date
 * @route   GET /api/products/report/stock?date=YYYY-MM-DD
 * @access  Private
 */
exports.getStockReport = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ message: "A date parameter is required." });
    }

    const targetDate = new Date(date);
    targetDate.setHours(23, 59, 59, 999); // Set to the end of the selected day

    // 1. Get all products that were created on or before the target date
    const products = await Product.find({ createdAt: { $lte: targetDate } });

    // 2. For each product, calculate the stock on that specific date
    const stockReport = await Promise.all(
      products.map(async (product) => {
        // Find all stock movements for this product up to the target date
        const movements = await StockMovement.find({
          product: product._id,
          createdAt: { $lte: targetDate },
        });

        // Calculate the historical stock by summing up all quantity changes
        const stockOnDate = movements.reduce((totalStock, movement) => {
          return totalStock + movement.quantityChange;
        }, 0);

        return {
          _id: product._id,
          name: product.name,
          sku: product.sku,
          stock: stockOnDate, // The calculated stock on the specified date
          costPrice: product.costPrice,
          sellingPrice: product.sellingPrice,
        };
      })
    );

    res.status(200).json({ success: true, data: stockReport });
  } catch (error) {
    console.error("Error generating stock report:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
