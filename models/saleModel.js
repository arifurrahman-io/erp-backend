const mongoose = require("mongoose");

const saleSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    products: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        quantity: { type: Number, required: true },
        priceAtSale: { type: Number, required: true }, // বিক্রয়ের সময়কার মূল্য
      },
    ],
    totalAmount: { type: Number, required: true },
    amountPaid: { type: Number, required: true },
    previousBalance: { type: Number, required: true, default: 0 },
    saleDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Sale", saleSchema);
