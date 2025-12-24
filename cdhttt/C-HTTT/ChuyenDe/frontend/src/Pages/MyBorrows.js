import React, { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../Context/AuthContext';
import './MyBorrows.css';
import { REQUEST_REASONS } from '../Constants/requestReasons';

function MyBorrows(){
  const { user } = useContext(AuthContext);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formTxId, setFormTxId] = useState(null);
  const [formType, setFormType] = useState('return');
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/';

  useEffect(()=>{
    const fetch = async () =>{
      if(!user || !user._id){
        setError('Vui lòng đăng nhập để xem giao dịch');
        setLoading(false);
        return;
      }
      try{
        setLoading(true);
        const res = await axios.get(API_URL + `api/service/borrows/user/${user._id}`);
        setTransactions(res.data.data || []);
      }catch(e){
        console.error(e);
        setError('Không thể tải giao dịch.');
      }finally{setLoading(false)}
    }
    fetch();
  }, [user, API_URL]);

  const refresh = async () => {
    if(!user?._id) return;
    try{
      const res = await axios.get(API_URL + `api/service/borrows/user/${user._id}`);
      setTransactions(res.data.data || []);
    }catch(e){ console.error(e); }
  }

  const openForm = (txId, type) =>{
    setFormTxId(txId);
    setFormType(type);
    setSelectedReason('');
    setCustomReason('');
    setShowForm(true);
  }

  const submitRequest = async () =>{
    const reason = selectedReason === 'Khác' ? (customReason || '').trim() : selectedReason;
    if(!reason){ alert('Vui lòng chọn hoặc nhập lý do'); return; }
    try{
      await axios.post(API_URL + `api/service/borrows/${formTxId}/request`, { type: formType, reason });
      alert('Yêu cầu đã gửi, chờ admin xác nhận');
      setShowForm(false);
      await refresh();
    }catch(e){
      console.error(e);
      alert('Không thể gửi yêu cầu');
    }
  }

  if(loading) return <div style={{padding:'120px 20px'}}>⏳ Đang tải...</div>
  if(error) return <div style={{padding:'120px 20px', color:'red'}}>{error}</div>

  return (
    <div className="my-borrows-page">
      <h2>📚 Giao dịch mượn của tôi</h2>
      {transactions.length === 0 && <p>Bạn chưa có giao dịch mượn nào.</p>}
      {transactions.length > 0 && (
        <table className="tx-table">
          <thead>
            <tr>
              <th>Tên sách</th>
              <th>Ngày mượn</th>
              <th>Hạn trả</th>
              <th>Trạng thái</th>
              <th>Yêu cầu</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map(tx => (
              <tr key={tx._id}>
                <td className="book-title">{tx.book_id?.title || '—'}</td>
                <td>{new Date(tx.borrow_date).toLocaleDateString()}</td>
                <td>{tx.due_date ? new Date(tx.due_date).toLocaleDateString() : '—'}</td>
                <td>
                  <span className={`status-badge status-${tx.status}`}>
                    {tx.status}
                  </span>
                </td>
                <td>
                  {tx.request && tx.request.status && tx.request.status !== 'none' ? (
                    <span className={`request-badge request-${tx.request.status}`}>
                      {tx.request.status} ({tx.request.type})
                    </span>
                  ) : (
                    <span className="request-badge request-none">—</span>
                  )}
                </td>
                <td className="actions-col">
                  {tx.status === 'borrowed' && (!tx.request || tx.request.status === 'none') && (
                    <div className="action-buttons">
                      <button className="btn-action btn-return" onClick={() => openForm(tx._id, 'return')}>Trả</button>
                      <button className="btn-action btn-cancel" onClick={() => openForm(tx._id, 'cancel')}>Huỷ</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showForm && (
        <div className="form-overlay" onClick={() => setShowForm(false)}>
          <div className="form-box" onClick={(e) => e.stopPropagation()}>
            <h3>{formType === 'return' ? 'Yêu cầu trả sách' : 'Yêu cầu huỷ giao dịch'}</h3>
            <div className="form-group">
              <label>Chọn lý do:</label>
              <select value={selectedReason} onChange={(e) => setSelectedReason(e.target.value)}>
                <option value="">-- Chọn lý do --</option>
                {(REQUEST_REASONS[formType] || []).map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            {selectedReason === 'Khác' && (
              <div className="form-group">
                <label>Lý do khác:</label>
                <textarea placeholder="Nhập lý do..." value={customReason} onChange={(e) => setCustomReason(e.target.value)}></textarea>
              </div>
            )}
            <div className="form-actions">
              <button className="secondary" onClick={() => setShowForm(false)}>Huỷ</button>
              <button className="primary" onClick={submitRequest} style={{ marginLeft: 8 }}>Gửi yêu cầu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyBorrows;
