import React, { useContext, useState } from "react";
import "../AdminDashboard/AdminDashboard.css";
import "./MemberDashboard.css";
import LibraryBooksIcon from "@material-ui/icons/LibraryBooks";
import AccountCircleIcon from "@material-ui/icons/AccountCircle";
import PowerSettingsNewIcon from "@material-ui/icons/PowerSettingsNew";
import { AuthContext } from "../../../Context/AuthContext";
import MyBorrows from '../../MyBorrows';
import axios from 'axios';

function MemberDashboard() {
  const { user, dispatch } = useContext(AuthContext);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    age: user?.age || '',
    dateOfBirth: user?.dateOfBirth ? user.dateOfBirth.split('T')[0] : '',
    address: user?.address || '',
    phone: user?.phone || '',
    profileImage: user?.profileImage || null
  });
  const [imagePreview, setImagePreview] = useState(user?.profileImage || './assets/images/Profile.png');

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const base64 = evt.target.result;
        setFormData(prev => ({ ...prev, profileImage: base64 }));
        setImagePreview(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    try {
      const res = await axios.put(API_URL + `api/auth/user/${user._id}`, formData);
      dispatch({ type: 'LOGIN', payload: res.data.user });
      localStorage.setItem('user', JSON.stringify(res.data.user));
      alert('Cập nhật thông tin thành công');
      setEditMode(false);
    } catch (e) {
      console.error(e);
      alert('Cập nhật thất bại: ' + (e.response?.data?.message || e.message));
    }
  };

  const logout = () => {
    localStorage.removeItem("user");
    window.location.reload();
  };

  return (
    <div className="dashboard">
      <div className="dashboard-card">
        <div className="dashboard-options active">
          <div className="dashboard-logo">
            <LibraryBooksIcon style={{ fontSize: 50 }} />
            <p className="logo-name">LCMS</p>
          </div>
          <p className="dashboard-option clicked">
            <AccountCircleIcon className="dashboard-option-icon" /> Thông tin cá nhân
          </p>
          <p className="dashboard-option" onClick={logout}>
            <PowerSettingsNewIcon className="dashboard-option-icon" /> Đăng xuất
          </p>
        </div>

        <div className="dashboard-option-content">
          <div className="member-profile-content">
            <div className="user-details-topbar">
              <img
                className="user-profileimage"
                src={imagePreview}
                alt=""
              ></img>
              <div className="user-info">
                <p className="user-name">{formData.name || "User"}</p>
                <p className="user-email">{formData.email}</p>
                <p className="user-id">{user?._id}</p>
              </div>
            </div>
            
            {/* Profile Edit Section */}
            <div className="profile-edit-section">
              <h3>Thông tin cá nhân</h3>
              {editMode ? (
                <div className="profile-form">
                  <div className="image-upload-section">
                    <div className="image-preview">
                      <img src={imagePreview} alt="preview" />
                    </div>
                    <div className="image-upload-input">
                      <label htmlFor="profileImage">Chọn hình ảnh:</label>
                      <input type="file" id="profileImage" accept="image/*" onChange={handleImageChange} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-col">
                      <label>Tên:</label>
                      <input type="text" name="name" value={formData.name} onChange={handleChange} />
                    </div>
                    <div className="form-col">
                      <label>Email:</label>
                      <input type="email" name="email" value={formData.email} onChange={handleChange} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-col">
                      <label>Tuổi:</label>
                      <input type="number" name="age" value={formData.age} onChange={handleChange} />
                    </div>
                    <div className="form-col">
                      <label>Ngày sinh:</label>
                      <input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-col">
                      <label>Địa chỉ:</label>
                      <input type="text" name="address" value={formData.address} onChange={handleChange} />
                    </div>
                    <div className="form-col">
                      <label>Điện thoại:</label>
                      <input type="tel" name="phone" value={formData.phone} onChange={handleChange} />
                    </div>
                  </div>
                  <div className="form-actions">
                    <button className="btn-save" onClick={handleSave}>Lưu</button>
                    <button className="btn-cancel" onClick={() => setEditMode(false)}>Hủy</button>
                  </div>
                </div>
              ) : (
                <div className="profile-display">
                  <div className="info-row"><span>Tên:</span> {formData.name}</div>
                  <div className="info-row"><span>Email:</span> {formData.email}</div>
                  <div className="info-row"><span>Tuổi:</span> {formData.age || 'Chưa cập nhật'}</div>
                  <div className="info-row"><span>Ngày sinh:</span> {formData.dateOfBirth ? new Date(formData.dateOfBirth).toLocaleDateString() : 'Chưa cập nhật'}</div>
                  <div className="info-row"><span>Địa chỉ:</span> {formData.address || 'Chưa cập nhật'}</div>
                  <div className="info-row"><span>Điện thoại:</span> {formData.phone || 'Chưa cập nhật'}</div>
                  <button className="btn-edit" onClick={() => setEditMode(true)}>Chỉnh sửa</button>
                </div>
              )}
            </div>

            <p className="member-dashboard-heading">Giao dịch mượn của bạn</p>
            <MyBorrows />
          </div>
        </div>
      </div>
    </div>
  );
}

export default MemberDashboard;
