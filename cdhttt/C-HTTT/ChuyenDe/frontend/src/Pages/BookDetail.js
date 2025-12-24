import React, { useEffect, useState, useContext } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../Context/AuthContext';
import './BookDetail.css';

function BookDetail() {
  const { bookId } = useParams();
  const history = useHistory();
  const { user } = useContext(AuthContext);
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/';

  useEffect(() => {
    const fetchBook = async () => {
      try {
        setLoading(true);
        const response = await axios.get(API_URL + `api/books/${bookId}`);
        setBook(response.data);
      } catch (err) {
        console.error(err);
        setError('Không thể tải thông tin sách. Vui lòng thử lại.');
      } finally {
        setLoading(false);
      }
    };
    fetchBook();
  }, [bookId, API_URL]);

  const handleQuantityChange = (value) => {
    const num = parseInt(value) || 1;
    if (num < 1) setQuantity(1);
    else if (num > book.stock) setQuantity(book.stock);
    else setQuantity(num);
  };

  const handleBorrow = () => {
    if (!user) {
      alert('Vui lòng đăng nhập để mượn sách');
      history.push('/signin');
      return;
    }

    if (book.stock === 0) {
      alert('Sách đã hết trong kho');
      return;
    }

    const currentCart = JSON.parse(localStorage.getItem('borrowCart')) || [];
    const existed = currentCart.find(item => item._id === book._id);

    let updatedCart;
    if (existed) {
      updatedCart = currentCart.map(item =>
        item._id === book._id
          ? { ...item, borrowQty: item.borrowQty + quantity }
          : item
      );
    } else {
      updatedCart = [...currentCart, {
        ...book,
        borrowQty: quantity,
        quantity: book.stock,
        category: book.genre || 'General'
      }];
    }

    localStorage.setItem('borrowCart', JSON.stringify(updatedCart));
    try {
      window.dispatchEvent(new CustomEvent('borrowCartUpdated', { detail: { cart: updatedCart } }));
    } catch (e) {
      console.error(e);
    }
    alert(`Đã thêm ${quantity} cuốn vào giỏ mượn`);
    history.push('/books/borrow-cart');
  };

  if (loading) return <div style={{ padding: '120px 20px', textAlign: 'center' }}>⏳ Đang tải...</div>;
  if (error) return <div style={{ padding: '120px 20px', textAlign: 'center', color: 'red' }}>{error}</div>;
  if (!book) return <div style={{ padding: '120px 20px', textAlign: 'center' }}>Sách không tồn tại</div>;

  return (
    <div className="book-detail-page">
      <button className="btn-back" onClick={() => history.push('/books')}>← Quay lại</button>
      
      <div className="book-detail-container">
        <div className="book-detail-image">
          <img 
            src={book.image || `https://covers.openlibrary.org/b/isbn/${book.isbn || '0000000000'}-L.jpg`}
            alt={book.title}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = '/no-book-cover.png';
            }}
          />
        </div>

        <div className="book-detail-info">
          <h1>{book.title}</h1>
          
          <div className="detail-metadata">
            <div className="meta-item">
              <span className="meta-label">Tác giả:</span>
              <span className="meta-value">{book.author}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Thể loại:</span>
              <span className="meta-value">{book.genre || 'General'}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Nhà xuất bản:</span>
              <span className="meta-value">{book.publisher || 'N/A'}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Năm xuất bản:</span>
              <span className="meta-value">{book.publishedYear || 'N/A'}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Số trang:</span>
              <span className="meta-value">{book.pages || 'N/A'}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Ngôn ngữ:</span>
              <span className="meta-value">{book.language || 'Tiếng Việt'}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Đánh giá:</span>
              <span className="meta-value">
                {book.rating ? `${book.rating.toFixed(1)}/5 ⭐` : 'Chưa có đánh giá'}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">ISBN:</span>
              <span className="meta-value">{book.isbn || 'N/A'}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Số lượng có sẵn:</span>
              <span className="meta-value" style={{ color: book.stock > 0 ? '#4ade80' : '#f87171' }}>
                {book.stock} cuốn
              </span>
            </div>
          </div>

          <div className="book-description">
            <h3>Mô tả</h3>
            <p>{book.summary || 'Chưa có mô tả cho cuốn sách này.'}</p>
          </div>

          <div className="quantity-section">
            <label>Số lượng muốn mượn:</label>
            <div className="quantity-controls">
              <button 
                className="qty-btn qty-minus" 
                onClick={() => handleQuantityChange(quantity - 1)}
                disabled={quantity <= 1}
              >
                −
              </button>
              <input 
                type="number" 
                min="1" 
                max={book.stock}
                value={quantity}
                onChange={(e) => handleQuantityChange(e.target.value)}
                className="qty-input"
              />
              <button 
                className="qty-btn qty-plus" 
                onClick={() => handleQuantityChange(quantity + 1)}
                disabled={quantity >= book.stock}
              >
                +
              </button>
            </div>
          </div>

          <button 
            className="btn-borrow" 
            onClick={handleBorrow}
            disabled={book.stock === 0}
          >
            {book.stock === 0 ? ' Hết sách' : ` Thêm ${quantity} cuốn vào giỏ mượn`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default BookDetail;
