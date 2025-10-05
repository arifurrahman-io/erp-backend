const Sale = require("../models/saleModel");
const Customer = require("../models/customerModel");
const Product = require("../models/productModel");

// @desc    Get dashboard analytics summary
// @route   GET /api/analytics/summary
// @access  Private/Admin
exports.getDashboardSummary = async (req, res) => {
  try {
    // 1. Calculate Total Revenue and Total Profit
    const salesData = await Sale.aggregate([
      {
        $lookup: {
          // Join with products collection to get costPrice
          from: "products",
          localField: "products.product",
          foreignField: "_id",
          as: "productDetails",
        },
      },
      {
        $project: {
          totalAmount: 1, // This is the selling price total
          // Calculate the total cost for this sale
          totalCost: {
            $sum: {
              $map: {
                input: "$products",
                as: "p",
                in: {
                  $let: {
                    vars: {
                      productDetail: {
                        $arrayElemAt: [
                          "$productDetails",
                          {
                            $indexOfArray: [
                              "$productDetails._id",
                              "$$p.product",
                            ],
                          },
                        ],
                      },
                    },
                    in: {
                      $multiply: ["$$p.quantity", "$$productDetail.costPrice"],
                    },
                  },
                },
              },
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          totalCost: { $sum: "$totalCost" },
        },
      },
    ]);

    const totalRevenue = salesData[0]?.totalRevenue || 0;
    const totalProfit =
      (salesData[0]?.totalRevenue || 0) - (salesData[0]?.totalCost || 0);

    // 2. Count Total Customers and Products
    const totalCustomers = await Customer.countDocuments();
    const totalProducts = await Product.countDocuments();

    // 3. Get Sales Data for the Chart (e.g., last 6 months)
    const salesOverTime = await Sale.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$saleDate" },
            month: { $month: "$saleDate" },
          },
          totalSales: { $sum: "$totalAmount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
      { $limit: 6 },
      {
        $project: {
          _id: 0,
          name: {
            $let: {
              vars: {
                monthsInYear: [
                  ,
                  "Jan",
                  "Feb",
                  "Mar",
                  "Apr",
                  "May",
                  "Jun",
                  "Jul",
                  "Aug",
                  "Sep",
                  "Oct",
                  "Nov",
                  "Dec",
                ],
              },
              in: { $arrayElemAt: ["$$monthsInYear", "$_id.month"] },
            },
          },
          sales: "$totalSales",
        },
      },
    ]);

    // Send the final summary object
    res.status(200).json({
      totalRevenue,
      totalProfit,
      totalCustomers,
      totalProducts,
      salesOverTime,
    });
  } catch (error) {
    console.error("Error fetching dashboard summary:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
