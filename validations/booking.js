import Validator from 'validator';
import isEmpty from './is-empty.js';
import moment from 'moment';

const validateBookingInput = (data) => {
  let errors = {};

  if (isEmpty(data.pickupLocation) || isEmpty(data.pickupLocation.name)) {
    errors.pickupLocation = 'Pickup Location is required';
  }

  if (isEmpty(data.vehicleType) || isEmpty(data.vehicleType)) {
    errors.vehicleType = 'Vehicle type is required';
  }

  if (isEmpty(data.passengerMobile)) {
    errors.passengerMobile = 'Passenger mobile number is required';
  }

  if (isEmpty(data.passengerName)) {
    errors.passengerName = 'Passenger name is required';
  }

  if (isEmpty(data.dropoffLocation) || isEmpty(data.dropoffLocation.name)) {
    errors.dropoffLocation = 'Dropoff Location is required';
  }

  data.fare = !isEmpty(data.fare) ? data.fare : '';
  data.pickupTime = !isEmpty(data.pickupTime) ? data.pickupTime : '';

  if (Validator.isEmpty(data.pickupTime)) {
    errors.pickupTime = 'pickupTime field is required';
  } else if (moment(data.pickupTime).isBefore(moment())) {
    errors.pickupTime = 'Pickup time cannot be in the past';
  }

  return {
    errors,
    isValid: isEmpty(errors),
  };
};

export default validateBookingInput;
