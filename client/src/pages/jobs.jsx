import { useEffect, useState } from 'react';
import axios from 'axios';
import { Loader, UserCheck } from 'lucide-react';
import { useToast } from '../components/ui/use-toast';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

const Jobs = () => {
  const { toast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [assigning, setAssigning] = useState({});
  const [selectedDrivers, setSelectedDrivers] = useState({});

  useEffect(() => {
    const token = sessionStorage.getItem('token');

    const fetchBookings = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/booking/', {
          headers: { Authorization: token },
          withCredentials: true,
        });
        setBookings(res.data);
      } catch (error) {
        console.error('Error fetching bookings:', error);
      }
    };

    const fetchDrivers = async () => {
      try {
        const res = await axios.get(
          'http://localhost:5000/api/booking/get-driver-list',
          {
            headers: { Authorization: token },
            withCredentials: true,
          }
        );
        setDrivers(res.data);
      } catch (error) {
        console.error('Error fetching drivers:', error);
      }
    };

    const fetchData = async () => {
      await fetchBookings();
      await fetchDrivers();
    };

    fetchData();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACCEPTED':
        return 'border-green-600';
      case 'CANCELLED':
        return 'border-red-600';
      case 'COMPLETED':
        return 'border-blue-600';
      default:
        return 'border-yellow-600';
    }
  };

  const handleAssignDriver = async (bookingId) => {
    const driverId = selectedDrivers[bookingId];
    if (!driverId) return;

    setAssigning((prev) => ({ ...prev, [bookingId]: true }));
    const token = sessionStorage.getItem('token');

    try {
      await axios.post(
        `http://localhost:5000/api/booking/assign-job`,
        { bookingId, driverId },
        {
          headers: { Authorization: token },
        }
      );

      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === bookingId
            ? { ...booking, assignedDriverId: driverId, status: 'ACCEPTED' }
            : booking
        )
      );

      toast.success(`Driver Assigned.`, {
        duration: 3000,
      });
    } catch (error) {
      console.error('Error assigning driver:', error);
    } finally {
      setAssigning((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  return (
    <div className="container mx-auto bg-gray-50 min-h-screen p-8 font-poppins antialiased">
      <h1 className="text-3xl font-bold text-center text-teal-600 mb-8 ">
        Open Jobs
      </h1>
      {bookings.length > 0 ? (
        <div className="flex flex-col divide-y divide-gray-300">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className={`bg-gray-100 border-gray-500 border rounded-sm text-gray-700 mb-0.5  ${getStatusColor(
                booking.status
              )}`}
            >
              <div
                className={`flex p-3 border-l-8  ${getStatusColor(
                  booking.status
                )}`}
              >
                <div className="space-y-1 border-r-2 pr-3">
                  <div className="text-sm leading-5 font-semibold ">
                    Booking Id: {booking.id}
                  </div>
                  <div className="text-sm leading-5 font-semibold ">
                    Fare: ${booking.fare.toFixed(2)}
                  </div>
                  <div className="text-sm leading-5 font-semibold ">
                    {new Date(booking.pickupTime).toLocaleString(undefined, {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    })}
                  </div>
                </div>
                <div className="flex-1 border-r-2 pr-3">
                  <div className="ml-3 space-y-1">
                    <div className="text-base leading-6  font-normal">
                      {booking.customerName}
                    </div>
                    <div className="text-sm leading-4   font-normal">
                      Pick-up: {booking.pickupLocation.name}
                    </div>
                    <div className="text-sm leading-4  font-normal">
                      Destination: {booking.dropoffLocation.name}
                    </div>
                  </div>
                </div>
                <div className="border-r-2 w-24 flex justify-center items-center">
                  <div
                    className={`p-1 w-20 ${
                      booking.status === 'ACCEPTED'
                        ? 'bg-green-600'
                        : booking.status === 'CANCELLED'
                        ? 'bg-red-600'
                        : booking.status === 'COMPLETED'
                        ? 'bg-blue-600'
                        : 'bg-yellow-600'
                    }`}
                  >
                    <div className="uppercase text-xs leading-4  font-semibold text-center text-white">
                      {booking.status}
                    </div>
                  </div>
                </div>
                {booking.status === 'PENDING' && (
                  <div className="p-2 flex items-center gap-2">
                    <Select
                      onValueChange={(driverId) =>
                        setSelectedDrivers((prev) => ({
                          ...prev,
                          [booking.id]: driverId,
                        }))
                      }
                      value={selectedDrivers[booking.id] || undefined}
                    >
                      <SelectTrigger className="w-36 border-gray-300">
                        <SelectValue placeholder="Select Driver" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-300  shadow-lg rounded-md">
                        {drivers.map((driver) => (
                          <SelectItem key={driver.id} value={driver.id}>
                            {driver.name} ({driver.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      className="h-8 px-3 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                      disabled={assigning[booking.id]}
                      onClick={() => handleAssignDriver(booking.id)}
                    >
                      {assigning[booking.id] ? (
                        <Loader className="animate-spin w-4 h-4" />
                      ) : (
                        <UserCheck />
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-gray-300 ">No bookings found</p>
      )}
    </div>
  );
};

export default Jobs;
