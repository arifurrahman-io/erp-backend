const express = require("express");
const {
  createProduct,
  getAllProducts,
  updateProductStock,
  deleteProduct,
} = require("../controllers/productController");

const router = express.Router();

router.route("/").post(createProduct).get(getAllProducts);
router.route("/:id").put(updateProductStock).delete(deleteProduct);

module.exports = router;
