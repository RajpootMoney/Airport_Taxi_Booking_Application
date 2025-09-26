import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import SideNav from './SideNav';

const Layout = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    setIsLoggedIn(!!token);
  }, [location]);

  return (
    <div className="flex h-screen overflow-hidden">
      {isLoggedIn && <SideNav />}
      <div className="flex-1 overflow-y-auto">
        <main>{children}</main>
      </div>
    </div>
  );
};

export default Layout;
