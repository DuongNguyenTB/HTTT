import React, { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../Context/AuthContext';
import './AdminRequests.css';

function AdminRequests(){
  const { user } = useContext(AuthContext);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/';

  useEffect(()=>{
    const fetch = async ()=>{
      try{
        setLoading(true);
        const res = await axios.get(API_URL + 'api/service/get_all_transaction');
        const all = res.data.data || [];
        const pending = all.filter(tx => tx.request && tx.request.status === 'pending');
        setRequests(pending);
      }catch(e){ console.error(e) }finally{ setLoading(false) }
    }
    fetch();
  }, [API_URL]);

  const process = async (txId, action) =>{
    if(!user || !user._id) return alert('Admin not signed in');
    if(!['approve','reject'].includes(action)) return;
    try{
      await axios.post(API_URL + `api/service/borrows/${txId}/process`, { action, adminId: user._id });
      alert('Đã xử lý');
      setRequests(r => r.filter(x => x._id !== txId));
    }catch(e){ console.error(e); alert('Không thể xử lý yêu cầu') }
  }

  if(loading) return <div style={{padding:'80px 20px'}}>⏳ Loading...</div>

  return (
    <div className="admin-requests-page">
      <h2>📥 Yêu cầu chờ duyệt</h2>
      {requests.length === 0 && <p>Hiện không có yêu cầu chờ duyệt.</p>}
      <div className="req-list">
        {requests.map(tx => (
          <div className="req-item" key={tx._id}>
            <div className="req-main">
              <div><strong>{tx.book_id?.title || '—'}</strong></div>
              <div className="small">Người dùng: {tx.user_id?.name || tx.user_id}</div>
              <div className="small">Loại: {tx.request?.type}</div>
              <div className="small">Lý do: {tx.request?.reason}</div>
              <div className="small">Yêu cầu lúc: {tx.request?.requested_at ? new Date(tx.request.requested_at).toLocaleString() : ''}</div>
            </div>
            <div className="req-actions">
              <button className="approve" onClick={() => process(tx._id, 'approve')}>Approve</button>
              <button className="reject" onClick={() => process(tx._id, 'reject')}>Reject</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AdminRequests;
