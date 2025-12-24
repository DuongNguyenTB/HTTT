import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../Context/AuthContext";
import axios from "axios";
import "./BorrowCart.css";

function BorrowCart() {
  const { user, dispatch } = useContext(AuthContext);

  const [cart, setCart] = useState([]);
  const [receiveDate, setReceiveDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Editable user fields
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");

  const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/";

  /* ===== LOAD GIỎ MƯỢN ===== */
  const loadCart = () => {
    try {
      const raw = localStorage.getItem("borrowCart");
      console.log("[BorrowCart] raw localStorage borrowCart:", raw);
      const parsed = raw ? JSON.parse(raw) : [];
      // If stored as object with items array, normalize
      const normalized = Array.isArray(parsed) ? parsed : (parsed.items || []);
      console.log("[BorrowCart] normalized cart:", normalized);
      setCart(normalized);
    } catch (e) {
      console.error("[BorrowCart] failed to parse borrowCart from localStorage:", e);
      setCart([]);
    }
  };

  useEffect(() => {
    // Initial load
    loadCart();

    // Listen to storage events (other tabs) to keep cart in sync
    const onStorage = (e) => {
      if (e.key === 'borrowCart') {
        console.log('[BorrowCart] storage event triggered');
        loadCart();
      }
    };
    window.addEventListener('storage', onStorage);

    // Also listen for same-tab updates
    const onCustom = (e) => {
      console.log('[BorrowCart] custom event borrowCartUpdated triggered', e.detail);
      loadCart();
    };
    window.addEventListener('borrowCartUpdated', onCustom);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('borrowCartUpdated', onCustom);
    };
  }, []);

  // Initialize editable fields when user changes
  useEffect(() => {
    setNameInput(user?.name || user?.username || user?.fullName || '');
    setEmailInput(user?.email || '');
    setPhoneInput(user?.phone || user?.phoneNumber || '');
  }, [user]);

  const saveUserInfo = () => {
    if (!user || !user._id) {
      alert('Vui lòng đăng nhập trước khi lưu thông tin');
      return;
    }
    const updated = { ...user, name: nameInput, email: emailInput, phone: phoneInput };
    dispatch({ type: 'LOGIN_SUCCESS', payload: updated });
    alert('Đã lưu thông tin người dùng');
  };

  /* ===== XOÁ SÁCH ===== */
  const removeBook = (bookId) => {
    const updated = cart.filter(item => (item._id || item.isbn) !== bookId);
    setCart(updated);
    localStorage.setItem("borrowCart", JSON.stringify(updated));
  };

  /* ===== TĂNG / GIẢM SỐ LƯỢNG ===== */
  const updateQty = (bookId, type) => {
    const updated = cart.map(item => {
      const id = item._id || item.isbn;
      if (id === bookId) {
        let qty =
          type === "inc" ? item.borrowQty + 1 : item.borrowQty - 1;
        if (qty < 1) qty = 1;
        return { ...item, borrowQty: qty };
      }
      return item;
    });

    setCart(updated);
    localStorage.setItem("borrowCart", JSON.stringify(updated));
  };

  /* ===== TÍNH SỐ NGÀY MƯỢN ===== */
  const calculateDays = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays || 7; // Mặc định 7 ngày nếu không tính được
  };

  /* ===== GỬI ĐƠN MƯỢN LÊN BACKEND ===== */
  const submitBorrow = async () => {
    if (!user || !user._id) {
      alert("⚠ Vui lòng đăng nhập để mượn sách");
      return;
    }

    if (!receiveDate || !returnDate) {
      alert("⚠ Vui lòng chọn ngày nhận và ngày trả sách");
      return;
    }

    if (cart.length === 0) {
      alert("⚠ Giỏ mượn đang trống");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const days = calculateDays(receiveDate, returnDate);
      const borrowPromises = [];

      // Gửi từng cuốn sách với số lượng tương ứng
      for (const book of cart) {
        const bookId = book._id || book.book_id;
        if (!bookId) {
          console.error("Book ID không tồn tại:", book);
          continue;
        }

        // Gửi từng cuốn sách theo số lượng borrowQty
        for (let i = 0; i < book.borrowQty; i++) {
          borrowPromises.push(
            axios.post(API_URL + "api/service/borrows", {
              user_id: user._id,
              book_id: bookId,
              days: days,
            })
          );
        }
      }

      // Chờ tất cả các request hoàn thành
      await Promise.all(borrowPromises);

      alert("✅ Đã gửi yêu cầu mượn sách thành công!\nVui lòng đến thư viện đúng lịch hẹn.");
      localStorage.removeItem("borrowCart");
      setCart([]);
      setReceiveDate("");
      setReturnDate("");
    } catch (err) {
      console.error("Error submitting borrow request:", err);
      const errorMessage = err.response?.data?.message || err.message || "Không thể gửi yêu cầu mượn sách";
      setError(errorMessage);
      alert(`❌ Lỗi: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    console.log("[BorrowCart] Cart is empty, showing empty message. Current cart state:", cart);
    return (
      <div style={{ padding: "120px 20px", textAlign: "center" }}>
        <h3>🛒 Giỏ mượn đang trống</h3>
        <p style={{ color: "#888", marginTop: "10px" }}>Hãy quay lại trang danh sách sách để thêm sách vào giỏ</p>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <h2>🛒 Xác nhận mượn sách</h2>

      <div className="cart-layout">

        {/* ===== DANH SÁCH SÁCH ===== */}
        <div className="cart-left">
          {cart.map((book, index) => {
            const bookId = book._id || book.isbn || index;
            return (
              <div className="cart-item" key={bookId}>
                <img
                  src={book.image || `https://covers.openlibrary.org/b/isbn/${book.isbn || "0000000000"}-M.jpg`}
                  alt={book.title}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "/no-book-cover.png";
                  }}
                />
                <div className="cart-info">
                  <h4>{book.title}</h4>
                  <p>Tác giả: {book.author}</p>

                  <div className="qty-control">
                    <button onClick={() => updateQty(bookId, "dec")}>−</button>
                    <span>{book.borrowQty}</span>
                    <button onClick={() => updateQty(bookId, "inc")}>+</button>
                  </div>

                  <button
                    className="remove-btn"
                    onClick={() => removeBook(bookId)}
                  >
                    ❌ Xoá
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ===== THÔNG TIN MƯỢN ===== */}
        <div className="cart-right">
          <p className="notice">
            ⚠ Thư viện không hỗ trợ đọc sách online.  
            Người đọc cần đến trực tiếp thư viện để nhận và trả sách theo lịch đã đăng ký.
          </p>

          <label>📅 Ngày đến nhận sách</label>
          <input
            type="date"
            value={receiveDate}
            onChange={e => setReceiveDate(e.target.value)}
          /> <br />

          <label>📅 Ngày dự kiến trả sách</label>
          <input
            type="date"
            value={returnDate}
            onChange={e => setReturnDate(e.target.value)}
          />

          {/* 👤 THÔNG TIN NGƯỜI MƯỢN (có thể chỉnh sửa) */}
          <div className="user-info">
            <label><strong>Họ tên:</strong></label>
            <input type="text" value={nameInput} onChange={e => setNameInput(e.target.value)} />

            <label><strong>Email:</strong></label>
            <input type="email" value={emailInput} onChange={e => setEmailInput(e.target.value)} />

            <label><strong>SĐT:</strong></label>
            <input type="text" value={phoneInput} onChange={e => setPhoneInput(e.target.value)} />

            <div style={{ marginTop: 8 }}>
              <button type="button" onClick={saveUserInfo} className="btn-confirm" style={{ padding: '6px 12px', marginRight: 8 }}>
                💾 Lưu thông tin
              </button>
            </div>
          </div>

          {error && (
            <p style={{ color: "red", fontSize: "14px", marginTop: "10px" }}>
              ⚠ {error}
            </p>
          )}

          <button
            className="btn-confirm"
            onClick={submitBorrow}
            disabled={submitting || !user}
          >
            {submitting ? "⏳ Đang gửi..." : "📤 Xác nhận mượn sách"}
          </button>
        </div>

      </div>
    </div>
  );
}

export default BorrowCart;
