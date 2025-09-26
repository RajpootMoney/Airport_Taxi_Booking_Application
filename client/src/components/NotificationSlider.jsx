import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { format } from 'date-fns';

const socket = io('http://localhost:5000', { transports: ['websocket'] });

const NotificationSlider = ({ onClose }) => {
  const [notifications, setNotifications] = useState([]);

  const token = sessionStorage.getItem('token');
  if (!token) return <p>Loading...</p>;

  const decodedToken = jwtDecode(token);
  const userId = decodedToken.id;

  // ✅ Fetch Existing Notifications
  const fetchNotifications = async () => {
    try {
      const res = await axios.get(
        'http://localhost:5000/api/notifications/get-user-notification',
        {
          headers: { Authorization: token },
        }
      );

      if (res.status === 200) {
        setNotifications(res.data);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    if (userId) {
      socket.emit('join', userId);
      fetchNotifications();

      socket.on('notification', (data) => {
        setNotifications((prev) => [data, ...prev]);
      });

      return () => socket.off('notification');
    }
  }, [userId]);

  return (
    <div className="w-full h-full bg-gray-800 bg-opacity-90 fixed top-0 left-0 z-50 font-poppins">
      {/* Notification Slider with Fixed Width */}
      <div className="2xl:w-4/12 w-full md:w-1/3 bg-gray-200 h-screen overflow-y-auto p-8 absolute right-0">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-2xl font-semibold text-gray-800">Notifications</p>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-800 text-lg"
          >
            ✖️
          </button>
        </div>

        {/* Notification List */}
        {notifications.length > 0 ? (
          notifications.map((notification, index) => (
            <div
              key={index}
              className="flex flex-col rounded-xl bg-gray-600 p-4 mb-4 shadow-lg hover:shadow-xl transition-shadow duration-300"
            >
              {/* Notification Content with Word Wrap */}
              <div className="overflow-hidden">
                {notification.user ? (
                  <p className="break-words text-white">
                    <span className="text-indigo-400 font-semibold">
                      {notification.user}
                    </span>{' '}
                    {notification.action}
                  </p>
                ) : (
                  <p className="break-words text-antiqueWhite font-medium">
                    🔔 {notification.message}
                  </p>
                )}
                {notification.createdAt && (
                  <p className="text-xs text-gray-400 mt-2">
                    {format(
                      new Date(notification?.createdAt),
                      'dd MMM yyyy, hh:mm a'
                    )}
                  </p>
                )}
              </div>
            </div>
          ))
        ) : (
          <p className="text-gray-500 text-center">No notifications yet.</p>
        )}
      </div>
    </div>
  );
};

export default NotificationSlider;
