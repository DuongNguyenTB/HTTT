const { Schema, model } = require('mongoose');

const bookSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      trim: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    genre: {
      type: String,
      default: 'General',
      trim: true,
    },
    publisher: {
      type: String,
      default: '',
      trim: true,
    },
    publishedYear: {
      type: Number,
    },
    pages: {
      type: Number,
      default: null,
    },
    language: {
      type: String,
      default: 'Tiếng Việt',
      trim: true,
    },
    isbn: {
      type: String,
      default: '',
      trim: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    stock: {
      type: Number,
      default: 0,
      min: 0,
    },
    summary: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

const Book = model('Book', bookSchema);

module.exports = Book;

