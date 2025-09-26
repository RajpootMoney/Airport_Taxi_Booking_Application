import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Bell,
  History,
  Briefcase,
  MessageCircle,
  LogOut,
} from 'lucide-react';
import { jwtDecode } from 'jwt-decode';
import { useChat } from '../contexts/ChatContext';
import { Button } from '@/components/ui/button';
import NotificationSlider from '../components/NotificationSlider';
import React, { useState } from 'react';

const SideNav = () => {
  const { unreadCount } = useChat();
  const navigate = useNavigate();
  const [selectedComponent, setSelectedComponent] = useState(null);

  const token = sessionStorage.getItem('token');
  let role = '';

  if (token) {
    try {
      const decodedToken = jwtDecode(token);
      role = decodedToken.role;
    } catch (error) {
      console.error('Invalid token:', error);
    }
  }

  const handleNotificationClick = () => {
    setSelectedComponent('Notification');
  };

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    navigate('/');
  };

  return (
    <div className="w-64 h-full p-6 bg-gradient-to-b from-emerald-500 to-teal-600 shadow-xl text-white flex flex-col justify-between font-poppins">
      <div>
        <h2 className="text-2xl font-bold mb-8">SkyMove</h2>
        <ul className="space-y-4">
          {role === 'ADMIN' ? (
            <>
              <li>
                <Link
                  to="/jobs"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all "
                >
                  <Briefcase size={20} /> Jobs
                </Link>
              </li>
              <li>
                <Link
                  onClick={handleNotificationClick}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all relative "
                >
                  <Bell size={20} /> Notifications
                  <span className="absolute bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full -top-2 -right-2 ">
                    1
                  </span>
                </Link>
              </li>
            </>
          ) : role === 'DRIVER' ? (
            <>
              <li>
                <Link
                  to="/open-jobs"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all "
                >
                  <Briefcase size={20} /> Open Jobs
                </Link>
              </li>
              <li>
                <Link
                  onClick={handleNotificationClick}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all relative "
                >
                  <Bell size={20} /> Notifications
                  <span className="absolute bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full -top-2 -right-2 ">
                    1
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  to="/job-history"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all "
                >
                  <History size={20} /> Job History
                </Link>
              </li>
              <li>
                <Link
                  to="/messages"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all "
                >
                  <MessageCircle size={20} /> Messages
                  {unreadCount > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full ">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link
                  to="/dashboard"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all "
                >
                  <MapPin size={20} /> Book a Ride
                </Link>
              </li>
              <li>
                <Link
                  onClick={handleNotificationClick}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all relative "
                >
                  <Bell size={20} /> Notifications
                  <span className="absolute bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full -top-2 -right-2 ">
                    1
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  to="/booking-history"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all "
                >
                  <History size={20} /> Booking History
                </Link>
              </li>
              <li>
                <Link
                  to="/messages"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white hover:text-emerald-600 transition-all "
                >
                  <MessageCircle size={20} /> Messages
                  {unreadCount > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full ">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            </>
          )}
        </ul>
        {selectedComponent === 'Notification' && (
          <NotificationSlider onClose={() => setSelectedComponent(null)} />
        )}
      </div>

      <Button
        onClick={handleLogout}
        className="w-full flex items-center gap-3 mt-6 bg-red-600 hover:bg-red-700 "
      >
        <LogOut size={20} /> Logout
      </Button>
    </div>
  );
};

export default SideNav;
