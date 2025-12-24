import React, { useState, useContext, useEffect } from 'react'
import { Link } from 'react-router-dom'
import './Header.css'
import { AuthContext } from '../Context/AuthContext' // Import Context để kiểm tra đăng nhập

import MenuIcon from '@material-ui/icons/Menu';
import ClearIcon from '@material-ui/icons/Clear';
import ShoppingCartIcon from '@material-ui/icons/ShoppingCart';

function Header() {

    const [menutoggle, setMenutoggle] = useState(false)
    
    // Lấy thông tin user từ Context
    const { user } = useContext(AuthContext)
    const [cartCount, setCartCount] = useState(0);
    const [toast, setToast] = useState('');

    useEffect(() => {
        try {
            const saved = JSON.parse(localStorage.getItem('borrowCart') || '[]');
            setCartCount(Array.isArray(saved) ? saved.length : 0);
        } catch (e) {
            setCartCount(0);
        }
    }, []);

    useEffect(() => {
        const onUpdate = (e) => {
            try {
                const cart = e?.detail?.cart ?? JSON.parse(localStorage.getItem('borrowCart') || '[]');
                const len = Array.isArray(cart) ? cart.length : (cart.items ? cart.items.length : 0);
                setCartCount(len);
                // show toast when event carries info
                if (e?.detail?.cart) {
                    setToast('Đã thêm sách vào giỏ');
                    setTimeout(() => setToast(''), 2000);
                }
            } catch (err) {
                console.error('cart update handler error', err);
            }
        };

        window.addEventListener('borrowCartUpdated', onUpdate);
        return () => window.removeEventListener('borrowCartUpdated', onUpdate);
    }, []);

    const Toggle = () => {
        setMenutoggle(!menutoggle)
    }

    const closeMenu = () => {
        setMenutoggle(false)
    }

    return (
        <div className="header">
            <div className="logo-nav">
                <Link to='/'>
                    <a href="#home">LIBRARY</a>
                </Link>
            </div>
            <div className='nav-right'>
                <input className='search-input' type='text' placeholder='Search a Book'/>
                <div className="cart-link">
                    <Link to='/books/borrow-cart' onClick={closeMenu}>
                        <ShoppingCartIcon style={{ fontSize: 28 }} />
                        {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                    </Link>
                </div>
                <ul className={menutoggle ? "nav-options active" : "nav-options"}>
                    <li className="option" onClick={() => { closeMenu() }}>
                        <Link to='/'>
                            <a href="#home">Home</a>
                        </Link>
                    </li>
                    <li className="option" onClick={() => { closeMenu() }}>
                        <Link to='/books'>
                            <a href="#books">Books</a>
                        </Link>
                    </li>

                    {/* Logic kiểm tra: Đã đăng nhập thì hiện Dashboard, chưa thì hiện SignIn */}
                    {user ? (
                        <>
                        <li className="option" onClick={() => { closeMenu() }}>
                            <Link to={user.roles?.includes('admin') ? '/dashboard@admin' : '/dashboard@member'}>
                                <a href="#dashboard">Dashboard</a>
                            </Link>
                        </li>
                        { (user.roles?.includes('admin') || user.role === 'admin' || user.isAdmin) && (
                          <li className="option" onClick={() => { closeMenu() }}>
                              <Link to={'/admin/requests'}>
                                  <a href="#admin-requests">Yêu cầu</a>
                              </Link>
                          </li>
                        ) }
                        </>
                    ) : (
                        <li className="option" onClick={() => { closeMenu() }}>
                            <Link to='/signin'>
                                <a href='signin'>SignIn</a>
                            </Link>
                        </li>
                    )}
                    
                </ul>
            </div>

            <div className="mobile-menu" onClick={() => { Toggle() }}>
                {menutoggle ? (
                    <ClearIcon className="menu-icon" style={{ fontSize: 40 }} />
                ) : (
                    <MenuIcon className="menu-icon" style={{ fontSize: 40 }} />
                )}
            </div>
            {toast && <div className="cart-toast">{toast}</div>}
        </div>
    )
}

export default Header