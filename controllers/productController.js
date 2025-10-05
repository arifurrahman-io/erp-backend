const Product = require("../models/productModel");

// নতুন প্রোডাক্ট তৈরি
exports.createProduct = async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// সব প্রোডাক্ট দেখুন
exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.find({});
    res
      .status(200)
      .json({ success: true, count: products.length, data: products });
  } catch (error) {
    res.status(500).json({ success: false, message: "সার্ভার এরর" });
  }
};

// স্টক আপডেট করুন
exports.updateProductStock = async (req, res) => {
  try {
    const { quantity } = req.body;
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { quantity },
      { new: true, runValidators: true }
    );
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "প্রোডাক্ট খুঁজে পাওয়া যায়নি" });
    }
    res.status(200).json({ success: true, data: product });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// প্রোডাক্ট ডিলিট করুন
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "প্রোডাক্ট খুঁজে পাওয়া যায়নি" });
    }
    res
      .status(200)
      .json({ success: true, message: "প্রোডাক্ট সফলভাবে ডিলিট করা হয়েছে" });
  } catch (error) {
    res.status(500).json({ success: false, message: "সার্ভার এরর" });
  }
};
