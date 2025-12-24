const { Router } = require('express');
const router = Router();
const cartController = require('../controllers/cart.controller');

// Get cart for user (creates empty cart if not exists)
router.get('/:userId', cartController.getCart);

// Add item to cart
router.post('/:userId/items', cartController.addItem);

// Update item quantity
router.patch('/:userId/items/:itemId', cartController.updateItem);

// Remove item
router.delete('/:userId/items/:itemId', cartController.removeItem);

// Clear cart
router.post('/:userId/clear', cartController.clearCart);

// Checkout
router.post('/:userId/checkout', cartController.checkout);

module.exports = router;
