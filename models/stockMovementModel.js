const mongoose = require("mongoose");

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantityChange: { type: Number, required: true }, // e.g., -5 for a sale, +50 for new stock
    type: {
      type: String,
      enum: ["initial", "sale", "purchase", "return", "adjustment"],
      required: true,
    },
    notes: { type: String }, // e.g., "Sale ID: 68e2c721..."
  },
  { timestamps: true }
);

module.exports = mongoose.model("StockMovement", stockMovementSchema);
