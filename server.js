require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Import Models
const Item = require('./models/Item');

async function startServer() {
  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Successfully connected to MongoDB Atlas!');

    // Seed dummy data if the database is empty
    await seedDatabase();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
  }
}

async function seedDatabase() {
  const count = await Item.countDocuments();
  if (count === 0) {
    console.log('Database empty. Seeding dummy data...');
    const dummyItems = [
      {
        name: 'Wireless Mouse',
        sku: 'WM-1001',
        quantity: 12,
        threshold: 5,
        barcodeImageUrl: 'https://barcode.tec-it.com/barcode.ashx?data=WM-1001&code=Code128'
      },
      {
        name: 'Mechanical Keyboard',
        sku: 'MK-2002',
        quantity: 3,
        threshold: 5,
        barcodeImageUrl: 'https://barcode.tec-it.com/barcode.ashx?data=MK-2002&code=Code128'
      },
      {
        name: 'USB-C Cable',
        sku: 'UC-3003',
        quantity: 50,
        threshold: 20,
        barcodeImageUrl: 'https://barcode.tec-it.com/barcode.ashx?data=UC-3003&code=Code128'
      }
    ];

    await Item.insertMany(dummyItems);
    console.log('Dummy data seeded successfully!');
  }
}

// --- API Endpoints ---

// Get all inventory items
app.get('/api/items', async (req, res) => {
  try {
    const items = await Item.find();
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch items' });
  }
});

// Add a new inventory item
app.post('/api/items', async (req, res) => {
  try {
    const { name, sku, quantity, threshold } = req.body;
    
    // Use a free public barcode generator API so we don't have to deploy the Python service!
    const barcodeImageUrl = `https://barcode.tec-it.com/barcode.ashx?data=${sku}&code=Code128`;
    
    const newItem = new Item({ name, sku, quantity, threshold, barcodeImageUrl });
    const savedItem = await newItem.save();
    res.status(201).json(savedItem);
  } catch (error) {
    res.status(400).json({ error: 'Failed to add item', details: error.message });
  }
});

// Scan & Decrement Pipeline
app.post('/api/items/scan', async (req, res) => {
  try {
    const { sku } = req.body;
    
    const item = await Item.findOne({ sku });
    if (!item) {
      return res.status(404).json({ error: 'Item not found in inventory.' });
    }

    if (item.quantity > 0) {
      item.quantity -= 1;
      await item.save();
      
      let alert = false;
      if (item.quantity <= item.threshold) {
        alert = true;
        console.log(`ALERT: Stock for ${item.name} is below threshold!`);
      }

      res.json({ success: true, item, alert, message: alert ? 'Low stock alert triggered!' : 'Item decremented successfully.' });
    } else {
      res.status(400).json({ error: 'Item is already out of stock!' });
    }

  } catch (error) {
    res.status(500).json({ error: 'Server error during scan.' });
  }
});

startServer();
