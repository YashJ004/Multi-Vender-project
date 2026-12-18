require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const Cart = require('./models/Cart');
const Order = require('./models/Order');

const seedData = async () => {
  try {
    await connectDB();

    await Promise.all([
      Order.deleteMany({}),
      Cart.deleteMany({}),
      Product.deleteMany({}),
      User.deleteMany({}),
    ]);

    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@market.com',
      password: 'password123',
      role: 'admin',
    });

    const vendor1 = await User.create({
      name: 'Aarav Patel',
      email: 'vendor1@market.com',
      password: 'password123',
      role: 'vendor',
      storeName: 'TechHub Electronics',
    });

    const vendor2 = await User.create({
      name: 'Priya Shah',
      email: 'vendor2@market.com',
      password: 'password123',
      role: 'vendor',
      storeName: 'HomeCraft Studio',
    });

    const customer = await User.create({
      name: 'Rohan Mehta',
      email: 'customer@market.com',
      password: 'password123',
      role: 'customer',
    });

    const products = await Product.insertMany([
      {
        name: 'Wireless Noise-Canceling Headphones',
        description: 'Over-ear Bluetooth 5.3 headphones with 35-hour battery life and active noise cancellation.',
        price: 4999,
        stock: 12,
        category: 'Electronics',
        vendor: vendor1._id,
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
      },
      {
        name: 'Mechanical Gaming Keyboard',
        description: 'Compact 75% tactile mechanical keyboard with hot-swappable switches and white backlight.',
        price: 3499,
        stock: 8,
        category: 'Electronics',
        vendor: vendor1._id,
        imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80',
      },
      {
        name: 'USB-C 7-in-1 Multiport Hub',
        description: 'Aluminum hub with 4K HDMI, 100W PD charging, SD card reader, and three USB 3.0 ports.',
        price: 1599,
        stock: 3,
        category: 'Accessories',
        vendor: vendor1._id,
        imageUrl: 'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600&q=80',
      },
      {
        name: 'Smart Fitness Watch',
        description: 'Water-resistant smartwatch with heart-rate tracking, SpO2 sensor, and 7-day battery.',
        price: 2999,
        stock: 1,
        category: 'Electronics',
        vendor: vendor1._id,
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80',
      },
      {
        name: 'Handcrafted Ceramic Mug Set',
        description: 'Set of 2 matte-glazed stoneware mugs perfect for pour-over coffee or chai.',
        price: 899,
        stock: 20,
        category: 'Home & Living',
        vendor: vendor2._id,
        imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600&q=80',
      },
      {
        name: 'Minimalist Wooden Desk Lamp',
        description: 'Warm LED desk lamp with solid ash-wood base and braided linen power cord.',
        price: 2199,
        stock: 5,
        category: 'Home & Living',
        vendor: vendor2._id,
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80',
      },
      {
        name: 'Organic Cotton Tote Bag',
        description: 'Heavyweight canvas tote with inner zipper pocket for daily commute and groceries.',
        price: 549,
        stock: 30,
        category: 'Fashion',
        vendor: vendor2._id,
        imageUrl: 'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?w=600&q=80',
      },
      {
        name: 'Aromatic Soy Wax Candle',
        description: 'Hand-poured sandalwood and vanilla soy candle with 40-hour clean burn time.',
        price: 699,
        stock: 0,
        category: 'Home & Living',
        vendor: vendor2._id,
        imageUrl: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=600&q=80',
      },
    ]);

    console.log('Seed completed successfully!');
    console.log('Users created:', [admin.email, vendor1.email, vendor2.email, customer.email].join(', '));
    console.log('Products created:', products.length);
    console.log('Default password for all demo users: password123');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedData();
