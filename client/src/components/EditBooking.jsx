import axios from 'axios';
import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import MapComponent from '../components/MapComponent';
import { debounce } from 'lodash';
import { useToast } from '@/components/ui/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

const UpdateBookingModal = ({
  open,
  onClose,
  bookingData,
  onUpdateSuccess,
}) => {
  const [pickup, setPickup] = useState('');
  const [loading, setLoading] = useState(false);
  const [drop, setDrop] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [pickupSuggestions, setPickupSuggestions] = useState([]);
  const [dropSuggestions, setDropSuggestions] = useState([]);
  const [distance, setDistance] = useState(null);
  const [fare, setFare] = useState(null);
  const [pickupCoords, setPickupCoords] = useState({});
  const [dropCoords, setDropCoords] = useState({});
  const [passengerName, setPassengerName] = useState('');
  const [passengerMobileNumber, setPassengerMobileNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [noteForDriver, setNoteForDriver] = useState('');
  const [errors, setErrors] = useState({});

  const { toast } = useToast();
  const vehicleOptions = ['LUXURY', 'MINI', 'HATCHBACK', 'SUV', 'SEDAN'];

  const azureSubscriptionKey =
    'Your_Azure_Maps_Subscription_Key_Here';

  const formattedPickupTime = bookingData.pickupTime
    ? new Date(bookingData.pickupTime).toISOString().slice(0, 16)
    : '';

  // Populate form with booking data when modal opens
  useEffect(() => {
    debugger;
    if (bookingData && open) {
      setPickup(bookingData.pickupLocation?.name || '');
      setDrop(bookingData.dropoffLocation?.name || '');
      setPickupTime(formattedPickupTime || '');
      setFare(bookingData.fare || null);
      setPassengerName(bookingData.passengerName || '');
      setPassengerMobileNumber(bookingData.passengerMobile || '');
      setVehicleType(bookingData.vehicleType || '');
      setNoteForDriver(bookingData.noteForDriver || '');

      // Set coordinates
      if (bookingData.pickupLocation) {
        setPickupCoords({
          lat: bookingData.pickupLocation.lat,
          lng: bookingData.pickupLocation.lng,
        });
      }

      if (bookingData.dropoffLocation) {
        setDropCoords({
          lat: bookingData.dropoffLocation.lat,
          lng: bookingData.dropoffLocation.lng,
        });
      }
    }
  }, [bookingData, open]);

  const formatToLocalDateTime = (pickupTime) => {
    debugger;
    localDate = new Date(pickupTime).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    return localDate;
  };

  // Fetch address suggestions with debounce
  const fetchSuggestions = async (query, setSuggestions) => {
    if (!query) {
      setSuggestions([]);
      return;
    }

    try {
      const response = await axios.get(
        `https://atlas.microsoft.com/search/address/json?api-version=1.0&query=${encodeURIComponent(
          query
        )}&subscription-key=${azureSubscriptionKey}`
      );

      if (response.data.results?.length > 0) {
        setSuggestions(
          response.data.results.map((res) => res.address.freeformAddress)
        );
      } else {
        setSuggestions([]);
      }
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!pickup) newErrors.pickup = 'Pickup location is required.';
    if (!drop) newErrors.drop = 'Drop-off location is required.';
    if (!pickupTime) newErrors.pickupTime = 'Pickup time is required.';
    if (!passengerName) newErrors.passengerName = 'Passenger name is required.';
    if (!passengerMobileNumber)
      newErrors.passengerMobileNumber = 'Passenger mobile number is required.';
    if (!vehicleType) newErrors.vehicleType = 'Vehicle type is required.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getCoordinates = async (address) => {
    const response = await axios.get(
      `https://atlas.microsoft.com/search/address/json?api-version=1.0&query=${encodeURIComponent(
        address
      )}&subscription-key=${azureSubscriptionKey}`
    );
    return response.data.results[0]?.position;
  };

  const handlePickupSelect = async (selectedPickup) => {
    setPickup(selectedPickup);
    setPickupSuggestions([]); // Close suggestions
    const coords = await getCoordinates(selectedPickup);
    if (coords) {
      setPickupCoords({ lat: coords.lat, lng: coords.lon });
    }
  };

  const handleDropSelect = async (selectedDrop) => {
    setDrop(selectedDrop);
    setDropSuggestions([]); // Close suggestions
    const coords = await getCoordinates(selectedDrop);
    if (coords) {
      setDropCoords({ lat: coords.lat, lng: coords.lon });
    }
  };

  const debouncedFetchSuggestions = useCallback(
    debounce(fetchSuggestions, 500),
    []
  );

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setLoading(true);
    const token = sessionStorage.getItem('token');

    try {
      const response = await axios.put(
        `http://localhost:5000/api/booking/${bookingData.id}`,
        {
          pickupLocation: {
            name: pickup,
            lat: pickupCoords.lat,
            lng: pickupCoords.lng,
          },
          dropoffLocation: {
            name: drop,
            lat: dropCoords.lat,
            lng: dropCoords.lng,
          },
          fare: fare,
          passengerName: passengerName,
          passengerMobile: passengerMobileNumber,
          vehicleType: vehicleType,
          noteForDriver: noteForDriver,
          pickupTime: pickupTime,
        },
        {
          headers: {
            Authorization: token,
            'Content-Type': 'application/json',
          },
        }
      );

      toast.success('Booking successfully updated!');
      setLoading(false);

      if (onUpdateSuccess) {
        onUpdateSuccess(response.data);
      }

      onClose();
    } catch (error) {
      setLoading(false);
      toast.error(error.response?.data?.message || 'Error updating booking');
      console.error('Error updating booking:', error);
    }
  };

  // Calculate distance and fare automatically on pickup and drop change
  const calculateDistanceAndFare = async () => {
    if (!pickup || !drop) {
      return;
    }

    try {
      const pickupCoords = await getCoordinates(pickup);
      const dropCoords = await getCoordinates(drop);

      if (!pickupCoords || !dropCoords) {
        setDistance('Invalid locations');
        return;
      }

      const response = await axios.get(
        `https://atlas.microsoft.com/route/directions/json?subscription-key=${azureSubscriptionKey}&api-version=1.0&query=${pickupCoords.lat},${pickupCoords.lon}:${dropCoords.lat},${dropCoords.lon}`
      );

      const distanceMeters = response.data.routes[0]?.summary.lengthInMeters;
      if (distanceMeters) {
        const distanceInKm = (distanceMeters / 1000).toFixed(2);
        setDistance(`${distanceInKm}`);
        setFare((distanceInKm * 1.6).toFixed(2));
      } else {
        setDistance('Could not fetch distance.');
        setFare(null);
      }
    } catch (error) {
      console.error('Error fetching distance:', error);
      setDistance('Error fetching distance.');
      setFare(null);
    }
  };

  useEffect(() => {
    if (pickup && drop) {
      const timer = setTimeout(() => {
        calculateDistanceAndFare();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [pickup, drop]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-6xl bg-white p-6 rounded-lg shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            Update Booking
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col md:flex-row gap-8">
          {/* Left Side Form */}
          <div className="space-y-4 md:w-1/2">
            {/* Passenger Name */}
            <Input
              type="text"
              placeholder="Passenger Name"
              value={passengerName}
              onChange={(e) => setPassengerName(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg"
            />
            {errors.passengerName && (
              <p className="text-red-500 text-sm">{errors.passengerName}</p>
            )}

            {/* Passenger Mobile Number */}
            <Input
              type="text"
              placeholder="Passenger Mobile Number"
              value={passengerMobileNumber}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9]/g, '');
                setPassengerMobileNumber(value);
              }}
              className="w-full p-3 border border-gray-300 rounded-lg"
            />
            {errors.passengerMobileNumber && (
              <p className="text-red-500 text-sm">
                {errors.passengerMobileNumber}
              </p>
            )}

            {/* Vehicle Type Dropdown */}
            {/* <Select
              value={vehicleType}
              onValueChange={(value) => setVehicleType(value)}
            >
              <SelectTrigger className="w-full p-3 border border-gray-300 rounded-lg">
                <SelectValue placeholder="Select Vehicle Type" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-300 shadow-lg rounded-md">
                {vehicleOptions.map((option, index) => (
                  <SelectItem key={index} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select> */}
            <Select value={vehicleType} onValueChange={setVehicleType}>
              <SelectTrigger className="w-full p-3 border border-slate-200 rounded-lg text-slate-700">
                <SelectValue placeholder="Select Vehicle Type" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-slate-200 shadow-lg rounded-lg">
                {vehicleOptions.map((option, index) => (
                  <SelectItem
                    key={index}
                    value={option}
                    className="cursor-pointer py-2"
                  >
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.vehicleType && (
              <p className="text-red-500 text-sm">{errors.vehicleType}</p>
            )}

            {/* Note for Driver */}
            <textarea
              placeholder="Note for Driver (Optional)"
              value={noteForDriver}
              onChange={(e) => setNoteForDriver(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg"
            />

            {/* Pickup and Drop-off Inputs */}
            {[
              {
                label: 'Pickup',
                value: pickup,
                setValue: setPickup,
                suggestions: pickupSuggestions,
                handleSelect: handlePickupSelect,
                error: errors.pickup,
              },
              {
                label: 'Drop-off',
                value: drop,
                setValue: setDrop,
                suggestions: dropSuggestions,
                handleSelect: handleDropSelect,
                error: errors.drop,
              },
            ].map((item, index) => (
              <div className="relative" key={index}>
                <Input
                  type="text"
                  placeholder={`Enter ${item.label} Location`}
                  value={item.value}
                  onChange={(e) => {
                    item.setValue(e.target.value);
                    debouncedFetchSuggestions(
                      e.target.value,
                      index === 0 ? setPickupSuggestions : setDropSuggestions
                    );
                  }}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                />
                {item.error && (
                  <p className="text-red-500 text-sm">{item.error}</p>
                )}
                {item.suggestions.length > 0 && (
                  <ul className="absolute z-10 bg-white border w-full max-h-40 overflow-y-auto mt-1 rounded-lg shadow-lg">
                    {item.suggestions.map((suggestion, index) => (
                      <li
                        key={index}
                        className="p-2 hover:bg-blue-100 cursor-pointer"
                        onClick={() => item.handleSelect(suggestion)}
                      >
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            {/* Fare Display */}
            <div className="w-full p-3 border border-gray-200 bg-gray-100 rounded-lg text-gray-800 font-semibold">
              {fare ? `$${fare}` : 'Estimated Cost'}
            </div>

            {/* Pickup Time Input */}
            <Input
              type="datetime-local"
              value={pickupTime.slice(0, 16)} // Extracts "yyyy-MM-ddThh:mm"
              onChange={(e) => setPickupTime(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              className="w-full p-3 border border-gray-300 rounded-lg"
            />
            {errors.pickupTime && (
              <p className="text-red-500 text-sm">{errors.pickupTime}</p>
            )}

            {/* Distance Display */}
            <p className="text-center text-md font-medium text-blue-600">
              {distance === null || distance === undefined
                ? 'Calculating distance...'
                : `Distance: ${distance} km`}
            </p>

            {/* Footer with Buttons */}
            <div className="flex justify-left mt-4 space-x-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white"
                disabled={loading}
              >
                {loading ? 'Updating...' : 'Update Booking'}
              </Button>
            </div>
          </div>

          {/* Right Side - Map */}
          <div className="mx-auto md:w-1/2 h-64 md:h-96">
            <MapComponent
              pickup={
                pickupCoords.lat ? { ...pickupCoords, name: pickup } : null
              }
              drop={dropCoords.lat ? { ...dropCoords, name: drop } : null}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UpdateBookingModal;
