const Cart = require('../models/cart.model');
const Book = require('../models/book.model');
const BorrowTransaction = require('../models/borrow_transactions.model');

// Get or create cart for a user
const getCart = async (req, res) => {
  const { userId } = req.params;
  try {
    let cart = await Cart.findOne({ user_id: userId }).populate('items.book_id', 'title stock');
    if (!cart) {
      cart = await Cart.create({ user_id: userId, items: [] });
    }
    return res.status(200).json(cart);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Add item to cart (or increment quantity)
const addItem = async (req, res) => {
  const { userId } = req.params;
  const { book_id, quantity = 1 } = req.body;
  try {
    const book = await Book.findById(book_id);
    if (!book) return res.status(422).json({ message: 'Book not found' });

    let cart = await Cart.findOne({ user_id: userId });
    if (!cart) cart = await Cart.create({ user_id: userId, items: [] });

    const existing = cart.items.find(i => i.book_id.toString() === book_id.toString());
    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.items.push({ book_id, quantity });
    }

    await cart.save();
    await cart.populate('items.book_id', 'title stock');
    return res.status(200).json(cart);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Update item quantity
const updateItem = async (req, res) => {
  const { userId, itemId } = req.params;
  const { quantity } = req.body;
  try {
    const cart = await Cart.findOne({ user_id: userId });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });

    const item = cart.items.id(itemId);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    if (quantity <= 0) {
      item.remove();
    } else {
      item.quantity = quantity;
    }

    await cart.save();
    await cart.populate('items.book_id', 'title stock');
    return res.status(200).json(cart);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Remove item
const removeItem = async (req, res) => {
  const { userId, itemId } = req.params;
  try {
    const cart = await Cart.findOne({ user_id: userId });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });

    const item = cart.items.id(itemId);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    item.remove();
    await cart.save();
    await cart.populate('items.book_id', 'title stock');
    return res.status(200).json(cart);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Clear cart
const clearCart = async (req, res) => {
  const { userId } = req.params;
  try {
    const cart = await Cart.findOne({ user_id: userId });
    if (!cart) return res.status(200).json({ message: 'Cart cleared' });

    cart.items = [];
    await cart.save();
    return res.status(200).json({ message: 'Cart cleared' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Checkout: create borrow transactions for all items (uses `days` param)
const checkout = async (req, res) => {
  const { userId } = req.params;
  const { days = 7 } = req.body;
  try {
    const cart = await Cart.findOne({ user_id: userId }).populate('items.book_id');
    if (!cart || cart.items.length === 0) return res.status(400).json({ message: 'Cart is empty' });

    // Validate stock availability
    for (const it of cart.items) {
      const book = it.book_id;
      if (!book) return res.status(422).json({ message: 'Book not found in catalog' });
      if (book.stock < it.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${book.title}` });
      }
    }

    const created = [];
    // Create transactions and decrement stock
    for (const it of cart.items) {
      const book = it.book_id;
      for (let i = 0; i < it.quantity; i++) {
        const borrow = await BorrowTransaction.create({
          user_id: userId,
          book_id: book._id,
          borrow_date: new Date(),
          due_date: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
          status: 'borrowed',
        });
        created.push(borrow);
      }
      book.stock -= it.quantity;
      await book.save();
    }

    // Clear cart after successful checkout
    cart.items = [];
    await cart.save();

    return res.status(200).json({ message: 'Checkout successful', transactions: created });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  checkout,
};
