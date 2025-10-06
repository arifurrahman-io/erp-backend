const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");

// এনভায়রনমেন্ট ভেরিয়েবল লোড (.env ফাইল থেকে)
dotenv.config();

// ডেটাবেস কানেকশন চালু করুন
connectDB();

const app = express();

// মিডলওয়্যার
app.use(cors());
app.use(express.json());

// API রুট
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const customerRoutes = require("./routes/customerRoutes");
const salesRoutes = require("./routes/salesRoutes");
const paymentsRoutes = require("./routes/paymentsRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/payments", paymentsRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`সার্ভার ${PORT} পোর্টে চলছে...`);
});
