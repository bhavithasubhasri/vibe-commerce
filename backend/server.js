
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;


app.use(cors());
app.use(express.json());


mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/commerce1', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB Connected'))
.catch(err => console.error('MongoDB connection error:', err));


const ProductSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  category: String,
  image: String,
  stock: { type: Number, default: 100 }
});

const CartItemSchema = new mongoose.Schema({
  userId: { type: String, default: 'guest' },
  productId: { type: Number, required: true },
  name: String,
  price: Number,
  image: String,
  quantity: { type: Number, required: true, min: 1 },
  createdAt: { type: Date, default: Date.now }
});

const OrderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  userId: { type: String, default: 'guest' },
  items: [{
    productId: Number,
    name: String,
    price: Number,
    quantity: Number
  }],
  total: { type: Number, required: true },
  customerName: String,
  customerEmail: String,
  timestamp: { type: Date, default: Date.now }
});

const Product = mongoose.model('Product', ProductSchema);
const CartItem = mongoose.model('CartItem', CartItemSchema);
const Order = mongoose.model('Order', OrderSchema);

// Seed Products (Run once)
const seedProducts = async () => {
  const count = await Product.countDocuments();
  if (count === 0) {
    const products = [
      { id: 1, name: 'Wireless Headphones', price: 79.99, category: 'Electronics', image: '🎧', stock: 50 },
      { id: 2, name: 'Smart Watch', price: 199.99, category: 'Electronics', image: '⌚', stock: 30 },
      { id: 3, name: 'Laptop Stand', price: 45.50, category: 'Accessories', image: '💻', stock: 75 },
      { id: 4, name: 'USB-C Cable', price: 12.99, category: 'Accessories', image: '🔌', stock: 200 },
      { id: 5, name: 'Bluetooth Speaker', price: 59.99, category: 'Electronics', image: '🔊', stock: 60 },
      { id: 6, name: 'Keyboard', price: 89.99, category: 'Accessories', image: '⌨️', stock: 40 },
      { id: 7, name: 'Mouse Pad', price: 15.99, category: 'Accessories', image: '🖱️', stock: 150 },
      { id: 8, name: 'Webcam', price: 69.99, category: 'Electronics', image: '📷', stock: 35 }
    ];
    await Product.insertMany(products);
    console.log('Products seeded successfully');
  }
};

seedProducts();



// Get all products
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find();
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add item to cart
app.post('/api/cart', async (req, res) => {
  try {
    const { productId, quantity, userId = 'guest' } = req.body;

    if (!productId || !quantity) {
      return res.status(400).json({ success: false, error: 'Product ID and quantity are required' });
    }

    // Check if product exists
    const product = await Product.findOne({ id: productId });
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    // Check stock
    if (product.stock < quantity) {
      return res.status(400).json({ success: false, error: 'Insufficient stock' });
    }

    // Check if item already in cart
    const existingItem = await CartItem.findOne({ userId, productId });
    
    if (existingItem) {
      existingItem.quantity += quantity;
      await existingItem.save();
      return res.json({ success: true, data: existingItem, message: 'Cart updated' });
    }

    // Create new cart item
    const cartItem = new CartItem({
      userId,
      productId,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity
    });

    await cartItem.save();
    res.status(201).json({ success: true, data: cartItem, message: 'Item added to cart' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

//  Get cart items and total
app.get('/api/cart', async (req, res) => {
  try {
    const { userId = 'guest' } = req.query;
    const cartItems = await CartItem.find({ userId });
    
    const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    res.json({ 
      success: true, 
      data: {
        items: cartItems,
        total: parseFloat(total.toFixed(2)),
        itemCount: cartItems.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

//  - Update cart item quantity
app.put('/api/cart/:id', async (req, res) => {
  try {
    const { quantity } = req.body;
    
    if (!quantity || quantity < 1) {
      return res.status(400).json({ success: false, error: 'Valid quantity required' });
    }

    const cartItem = await CartItem.findById(req.params.id);
    if (!cartItem) {
      return res.status(404).json({ success: false, error: 'Cart item not found' });
    }

    cartItem.quantity = quantity;
    await cartItem.save();
    
    res.json({ success: true, data: cartItem, message: 'Cart item updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

//  Remove item from cart
app.delete('/api/cart/:id', async (req, res) => {
  try {
    const cartItem = await CartItem.findByIdAndDelete(req.params.id);
    
    if (!cartItem) {
      return res.status(404).json({ success: false, error: 'Cart item not found' });
    }
    
    res.json({ success: true, message: 'Item removed from cart' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Process checkout
app.post('/api/checkout', async (req, res) => {
  try {
    const { cartItems, customerName, customerEmail, userId = 'guest' } = req.body;

    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ success: false, error: 'Cart is empty' });
    }

    if (!customerName || !customerEmail) {
      return res.status(400).json({ success: false, error: 'Customer information required' });
    }

    // Calculate total
    const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Create order
    const order = new Order({
      orderId: `ORD-${Date.now()}`,
      userId,
      items: cartItems.map(item => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      })),
      total: parseFloat(total.toFixed(2)),
      customerName,
      customerEmail
    });

    await order.save();

    // Clear cart
    await CartItem.deleteMany({ userId });

    //  receipt
    const receipt = {
      orderId: order.orderId,
      items: order.items,
      total: order.total,
      timestamp: order.timestamp,
      customer: {
        name: customerName,
        email: customerEmail
      }
    };

    res.json({ 
      success: true, 
      data: receipt, 
      message: 'Order placed successfully' 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});


app.get('/api/orders', async (req, res) => {
  try {
    const { userId = 'guest' } = req.query;
    const orders = await Order.find({ userId }).sort({ timestamp: -1 });
    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});