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
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

const Dashboard = () => {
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
  const navigate = useNavigate();

  const azureSubscriptionKey =
    ''; // Replace with your key

  const vehicleOptions = ['LUXURY', 'MINI', 'HATCHBACK', 'SUV', 'SEDAN'];

  const token = sessionStorage.getItem('token');
  if (!token) return <p>Loading...</p>;

  const decodedToken = jwtDecode(token);
  const userName = decodedToken.name;

  useEffect(() => {
    setPassengerName(userName);
  }, [userName]);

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

      console.log(response);

      if (response.data.results.length > 0) {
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
    if (!passengerName)
      newErrors.passengerName = 'Passenger name time is required.';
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
      const response = await axios.post(
        'http://localhost:5000/api/booking',
        {
          pickupLocation: {
            name: pickup,
            lat: pickupCoords.lat, // Now properly accessing lat/lng
            lng: pickupCoords.lng,
          },
          dropoffLocation: {
            name: drop,
            lat: dropCoords.lat, // Now properly accessing lat/lng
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
            Authorization: token, // Attach token in headers
            'Content-Type': 'application/json',
          },
        }
      );

      toast.success('Booking successfully created!');

      // ⏳ 1 sec delay before redirect
      setTimeout(() => {
        navigate('/booking-history');
      }, 1000);
      console.log('Booking submitted:', {
        pickupCoords,
        dropCoords,
        fare,
        pickupTime,
      });
      setLoading(false);
    } catch (error) {
      setForgotMessage(
        error.response?.data?.message || 'Error while booking ❌'
      );
    }
  };

  // Calculate distance and fare automatically on pickup and drop change
  const calculateDistanceAndFare = async () => {
    if (!pickup || !drop) {
      return;
    }

    try {
      const getCoordinates = async (address) => {
        const response = await axios.get(
          `https://atlas.microsoft.com/search/address/json?api-version=1.0&query=${encodeURIComponent(
            address
          )}&subscription-key=${azureSubscriptionKey}`
        );
        return response.data.results[0]?.position;
      };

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
    const timer = setTimeout(() => {
      calculateDistanceAndFare();
    }, 1500); // 1 second delay

    return () => clearTimeout(timer); // Cleanup previous timeout
  }, [pickup, drop]);

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen ">
      {/* Subtle Background Pattern */}
      {/* <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTQ0MCIgaGVpZ2h0PSI4MDAiIHZpZXdCb3g9IjAgMCAxNDQwIDgwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImEiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIHN0b3AtY29sb3I9IiNmZmM3MDAiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMxNjZjZmYiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iMTQ0MCIgaGVpZ2h0PSI4MDAiIGZpbGw9InVybCgjYSkiLz48L3N2Zz4=')] bg-cover"></div> */}

      <div className="container mx-auto px-4 py-12 font-poppins relative z-10">
        <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="flex flex-col lg:flex-row">
            {/* Left Side - Map Preview Section */}
            <div className="lg:w-5/12 relative bg-slate-800">
              {/* Map Container */}
              <div className="h-full min-h-96">
                <MapComponent
                  pickup={
                    pickupCoords.lat && pickupCoords.lng
                      ? { ...pickupCoords, name: pickup }
                      : null
                  }
                  drop={
                    dropCoords.lat && dropCoords.lng
                      ? { ...dropCoords, name: drop }
                      : null
                  }
                />
              </div>

              {/* Overlay with branding elements */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-900 to-transparent p-6 text-white">
                <h3 className="text-xl font-medium mb-2">Premium Transport</h3>
                <p className="text-slate-300 text-sm mb-3">
                  Luxury vehicles • Professional drivers • 24/7 service
                </p>

                {distance && (
                  <div className="flex items-center space-x-2 bg-slate-800 bg-opacity-70 p-2 rounded-lg inline-block">
                    <svg
                      className="w-4 h-4 text-blue-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                      />
                    </svg>
                    <span>Distance: {distance} km</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Side - Booking Form */}
            <div className="lg:w-7/12 p-8 lg:p-12">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h1 className="text-3xl font-bold text-slate-800">
                    Book Your Ride
                  </h1>
                  <p className="text-slate-500 mt-1">
                    Secure, efficient, and comfortable transportation
                  </p>
                </div>
                <div className="bg-blue-50 p-2 rounded-full">
                  <svg
                    className="w-7 h-7 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7h12m0 0l-4-4m4 4l-4 4m-4 6H4m0 0l4 4m-4-4l4-4"
                    />
                  </svg>
                </div>
              </div>

              {/* Form Sections */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Passenger Information */}
                <div className="md:col-span-2">
                  <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold mb-3">
                    Passenger Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Input
                        type="text"
                        placeholder="Full Name"
                        value={passengerName}
                        onChange={(e) => setPassengerName(e.target.value)}
                        className="w-full p-3 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      {errors.passengerName && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.passengerName}
                        </p>
                      )}
                    </div>

                    <div>
                      <Input
                        type="text"
                        placeholder="Mobile Number"
                        value={passengerMobileNumber}
                        onChange={(e) => {
                          const value = e.target.value.replace(/[^0-9]/g, '');
                          setPassengerMobileNumber(value);
                        }}
                        className="w-full p-3 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      {errors.passengerMobileNumber && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.passengerMobileNumber}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Route Section */}
                <div className="md:col-span-2">
                  <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold mb-3">
                    Route Details
                  </h3>
                  <div className="relative mb-4">
                    {/* <div className="absolute top-3 left-3 text-slate-400">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    </div> */}
                    <Input
                      type="text"
                      placeholder="Pickup Location"
                      value={pickup}
                      onChange={(e) => {
                        setPickup(e.target.value);
                        debouncedFetchSuggestions(
                          e.target.value,
                          setPickupSuggestions
                        );
                      }}
                      className="w-full pl-10 p-3 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {errors.pickup && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.pickup}
                      </p>
                    )}
                    {pickupSuggestions.length > 0 && (
                      <ul className="absolute z-10 bg-white border border-slate-200 w-full max-h-40 overflow-y-auto mt-1 rounded-lg shadow-lg">
                        {pickupSuggestions.map((suggestion, index) => (
                          <li
                            key={index}
                            className="p-2 px-3 hover:bg-blue-50 cursor-pointer transition-colors"
                            onClick={() => handlePickupSelect(suggestion)}
                          >
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {/* Drop-off Location */}
                  <div className="relative mb-4">
                    {/* <div className="absolute top-3 left-3 text-slate-400">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    </div> */}
                    <Input
                      type="text"
                      placeholder="Drop-off Location"
                      value={drop}
                      onChange={(e) => {
                        setDrop(e.target.value);
                        debouncedFetchSuggestions(
                          e.target.value,
                          setDropSuggestions
                        );
                      }}
                      className="w-full pl-10 p-3 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {errors.drop && (
                      <p className="text-red-500 text-xs mt-1">{errors.drop}</p>
                    )}
                    {dropSuggestions.length > 0 && (
                      <ul className="absolute z-10 bg-white border border-slate-200 w-full max-h-40 overflow-y-auto mt-1 rounded-lg shadow-lg">
                        {dropSuggestions.map((suggestion, index) => (
                          <li
                            key={index}
                            className="p-2 px-3 hover:bg-blue-50 cursor-pointer transition-colors"
                            onClick={() => handleDropSelect(suggestion)}
                          >
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Ride Options */}
                <div className="space-y-4">
                  <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold">
                    Vehicle Type
                  </h3>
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
                    <p className="text-red-500 text-xs">{errors.vehicleType}</p>
                  )}
                </div>

                {/* Schedule */}
                <div className="space-y-4">
                  <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold">
                    Pickup Time
                  </h3>
                  <Input
                    type="datetime-local"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    className="w-full p-3 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {errors.pickupTime && (
                    <p className="text-red-500 text-xs">{errors.pickupTime}</p>
                  )}
                </div>

                {/* Additional Notes */}
                <div className="md:col-span-2">
                  <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold mb-3">
                    Additional Information
                  </h3>
                  <textarea
                    placeholder="Notes for Driver (Optional)"
                    value={noteForDriver}
                    onChange={(e) => setNoteForDriver(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent h-24 resize-none"
                  />
                </div>
              </div>

              {/* Price and Book Section */}
              <div className="mt-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between p-4 bg-gradient-to-r from-slate-50 to-blue-50 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-slate-500 text-sm">
                      Estimated Fare
                    </span>
                    <div className="text-2xl font-bold text-slate-800">
                      {fare === null && pickup && drop ? (
                        <span>Calculating...</span>
                      ) : (
                        <span>{fare !== null ? `$${fare}` : '--'}</span>
                      )}
                    </div>
                  </div>

                  <Button
                    onClick={handleSubmit}
                    className="mt-4 md:mt-0 py-3 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl transition-all shadow-md font-medium"
                  >
                    {loading ? (
                      <div className="flex items-center justify-center">
                        <svg
                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Processing
                      </div>
                    ) : (
                      'Confirm Booking'
                    )}
                  </Button>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="mt-8 flex justify-center">
                <div className="flex items-center space-x-6 text-xs text-slate-500">
                  <div className="flex items-center">
                    <svg
                      className="w-4 h-4 mr-1 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                      />
                    </svg>
                    Secure Booking
                  </div>
                  <div className="flex items-center">
                    <svg
                      className="w-4 h-4 mr-1 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    24/7 Support
                  </div>
                  <div className="flex items-center">
                    <svg
                      className="w-4 h-4 mr-1 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"
                      />
                    </svg>
                    Verified Drivers
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
