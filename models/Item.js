const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  sku: {
    type: String,
    required: true,
    unique: true, // Acts as our barcode value
  },
  quantity: {
    type: Number,
    required: true,
    default: 0,
  },
  threshold: {
    type: Number,
    required: true,
    default: 5, // Alert if stock drops below this
  },
  barcodeImageUrl: {
    type: String, // URL to the python service that generates the barcode image
  }
}, { timestamps: true });

module.exports = mongoose.model('Item', itemSchema);
