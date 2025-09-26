import { useEffect, useState } from 'react';
import axios from 'axios';
import { Loader } from 'lucide-react';
import ChatSlider from '../components/ChatSlider';
import UpdateBookingModal from '../components/EditBooking';
const env = import.meta.env;

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedChat, setSelectedChat] = useState(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState({
    show: false,
    bookingId: null,
  });

  const handleChatWithDriver = (driverId, driverName, bookingId) => {
    setSelectedChat({ id: driverId, name: driverName, bookingId: bookingId }); // Store driver details
  };

  useEffect(() => {
    const fetchBookings = async () => {
      debugger;
      const token = sessionStorage.getItem('token');
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/booking/my-bookings`,
          {
            headers: {
              Authorization: token,
            },
          }
        );
        setBookings(response.data);
      } catch (error) {
        console.error('Error fetching booking history:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const handleEditBooking = (booking) => {
    setSelectedBooking(booking);
    setIsUpdateModalOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACCEPTED':
        return 'text-teal-600';
      case 'PENDING':
        return 'text-yellow-600';
      case 'COMPLETED':
        return 'text-green-600';
      case 'CANCELLED':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const handleCancelBooking = async (bookingId) => {
    setShowConfirmation({ show: true, bookingId });
  };

  const confirmCancelBooking = async (bookingId) => {
    try {
      const token = sessionStorage.getItem('token');
      await axios.post(
        `${env.VITE_BASE_URL}/booking/cancel/${bookingId}`,
        {},
        {
          headers: {
            Authorization: token,
          },
        }
      );
      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: 'CANCELLED' }
            : booking
        )
      );
      setShowConfirmation({ show: false, bookingId: null });
    } catch (error) {
      console.error('Error cancelling booking:', error);
    }
  };

  return (
    <div className="flex flex-col items-center font-poppins p-6 bg-gray-50 min-h-screen">
      <div className="w-full bg-white shadow-xl rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-teal-500 to-teal-700 text-white p-6 text-center text-2xl font-bold rounded-t-2xl">
          Booking History
        </div>
        <div className="p-6">
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <Loader className="animate-spin h-8 w-8 text-teal-600" />
            </div>
          ) : bookings.length > 0 ? (
            <table className="w-full text-gray-700 shadow-sm border-collapse overflow-hidden rounded-xl">
              <thead>
                <tr className="bg-gray-100">
                  <th className="py-4 px-6 text-left font-semibold">
                    Pickup Time
                  </th>
                  <th className="py-4 px-6 text-left font-semibold">
                    Pickup Location
                  </th>
                  <th className="py-4 px-6 text-left font-semibold">
                    Dropoff Location
                  </th>
                  <th className="py-4 px-6 text-left font-semibold">Fare</th>
                  <th className="py-4 px-6 text-left font-semibold">Status</th>
                  <th className="py-4 px-6 text-left font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking, index) => (
                  <tr
                    key={booking.id}
                    className={`border-b ${
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                    } hover:bg-gray-100 transition-colors`}
                  >
                    <td className="py-4 px-6">
                      {new Date(booking.pickupTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-4 px-6">{booking.pickupLocation.name}</td>
                    <td className="py-4 px-6">
                      {booking.dropoffLocation.name}
                    </td>
                    <td className="py-4 px-6 font-semibold text-gray-900">
                      ${booking.fare.toFixed(2)}
                    </td>
                    <td
                      className={`py-4 px-6 font-medium ${getStatusColor(
                        booking.status
                      )}`}
                    >
                      {booking.status}
                    </td>
                    <td className="py-4 px-6">
                      {booking.status === 'ACCEPTED' ? (
                        <button
                          onClick={() =>
                            handleChatWithDriver(
                              booking.assignedDriverId,
                              booking.assignedDriver.name,
                              booking.id
                            )
                          }
                          className="bg-teal-500 hover:bg-teal-600 text-white py-2 px-4 rounded-lg shadow-md text-sm transition-colors"
                        >
                          Message
                        </button>
                      ) : booking.status === 'PENDING' ? (
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleCancelBooking(booking.id)}
                            className="bg-rose-500 hover:bg-rose-600 text-white py-2 px-4 rounded-lg shadow-md text-sm transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleEditBooking(booking)}
                            className="bg-yellow-500 hover:bg-yellow-600 text-white py-2 px-4 rounded-lg shadow-md text-sm transition-colors"
                          >
                            Edit
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">
                          No Actions Available
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-center text-gray-500">No bookings found</p>
          )}
        </div>
      </div>

      {selectedChat && (
        <ChatSlider chat={selectedChat} onClose={() => setSelectedChat(null)} />
      )}

      {showConfirmation.show && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Confirm Cancellation</h2>
            <p>Are you sure you want to cancel this booking?</p>
            <div className="mt-4 flex justify-end gap-4">
              <button
                onClick={() =>
                  setShowConfirmation({ show: false, bookingId: null })
                }
                className="px-4 py-2 bg-gray-300 rounded-lg"
              >
                No
              </button>
              <button
                onClick={() => confirmCancelBooking(showConfirmation.bookingId)}
                className="px-4 py-2 bg-rose-500 text-white rounded-lg"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {isUpdateModalOpen && (
        <UpdateBookingModal
          open={isUpdateModalOpen}
          onClose={() => setIsUpdateModalOpen(false)}
          bookingData={selectedBooking}
          onUpdateSuccess={(updatedBooking) => {
            setBookings((prev) =>
              prev.map((b) => (b.id === updatedBooking.id ? updatedBooking : b))
            );
            setIsUpdateModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default BookingHistory;
