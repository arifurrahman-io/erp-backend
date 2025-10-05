const express = require("express");
const router = express.Router();
const {
  getAllSales,
  createSale,
  getSaleById,
} = require("../controllers/salesController");

router.route("/").get(getAllSales).post(createSale);

router.route("/:id").get(getSaleById);

module.exports = router;
