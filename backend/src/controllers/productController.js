const Product = require('../models/Product');

// GET /api/products?search=&category=&minPrice=&maxPrice=&sort=
const getProducts = async (req, res, next) => {
  try {
    const { search, category, minPrice, maxPrice, vendor, sort } = req.query;
    const filter = {};

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (vendor) {
      filter.vendor = vendor;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== '' && !Number.isNaN(Number(minPrice))) filter.price.$gte = Number(minPrice);
      if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) filter.price.$lte = Number(maxPrice);
      if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'stock_desc') sortObj = { stock: -1 };

    const products = await Product.find(filter)
      .populate('vendor', 'name email storeName')
      .sort(sortObj);

    const categories = await Product.distinct('category');

    res.json({ products, categories });
  } catch (error) {
    next(error);
  }
};

// GET /api/products/vendor/mine
const getVendorProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ vendor: req.user._id }).sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    next(error);
  }
};

// GET /api/products/:id
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('vendor', 'name email storeName');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ product });
  } catch (error) {
    next(error);
  }
};

// POST /api/products (Vendor)
const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, stock, category, imageUrl } = req.body;

    if (!name || !description || price === undefined || stock === undefined || !category) {
      return res.status(400).json({ message: 'All product fields are required' });
    }

    if (Number(price) < 0 || Number(stock) < 0) {
      return res.status(400).json({ message: 'Price and stock cannot be negative' });
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      stock: Math.floor(Number(stock)),
      category: category.trim(),
      imageUrl: imageUrl || '',
      vendor: req.user._id,
    });

    res.status(201).json({ product });
  } catch (error) {
    next(error);
  }
};

// PUT /api/products/:id (Vendor owner only)
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update your own products' });
    }

    const { name, description, price, stock, category, imageUrl } = req.body;

    if (price !== undefined && Number(price) < 0) {
      return res.status(400).json({ message: 'Price cannot be negative' });
    }
    if (stock !== undefined && Number(stock) < 0) {
      return res.status(400).json({ message: 'Stock cannot be negative' });
    }

    if (name !== undefined) product.name = name.trim();
    if (description !== undefined) product.description = description.trim();
    if (price !== undefined) product.price = Number(price);
    if (stock !== undefined) product.stock = Math.floor(Number(stock));
    if (category !== undefined) product.category = category.trim();
    if (imageUrl !== undefined) product.imageUrl = imageUrl;

    await product.save();
    res.json({ product });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/products/:id (Vendor owner only)
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own products' });
    }

    await product.deleteOne();
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getVendorProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
