import { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader } from 'lucide-react';

const DriverJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const token = sessionStorage.getItem('token');
        if (!token) {
          setError('No token found. Please log in.');
          setLoading(false);
          return;
        }

        const response = await axios.get(
          'http://localhost:5000/api/booking/open-jobs',
          {
            headers: { Authorization: token },
          }
        );

        setJobs(response.data);
      } catch (err) {
        setError('Failed to load jobs. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING':
        return 'text-yellow-500';
      case 'ACCEPTED':
        return 'text-blue-500';
      case 'COMPLETED':
        return 'text-green-500';
      case 'CANCELLED':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  return (
    <div className="flex flex-col items-center p-6 bg-gray-50 min-h-screen">
      <Card className="w-full font-poppins shadow-lg rounded-xl border border-gray-200 bg-white">
        <CardHeader className="bg-gray-100 rounded-t-xl p-4">
          <CardTitle className="text-xl font-bold text-gray-800">
            Assigned Jobs
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4">
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <Loader className="animate-spin h-8 w-8 text-gray-600" />
            </div>
          ) : error ? (
            <p className="text-center text-red-500">{error}</p>
          ) : jobs.length > 0 ? (
            <div className="flex flex-col gap-3">
              {jobs.map((job) => (
                <Card
                  key={job.id}
                  className="p-4 shadow-sm rounded-lg border border-gray-300 bg-gray-50 hover:shadow-md transition-shadow"
                >
                  <CardHeader className="pb-2 bg-gray-100 rounded-t-lg p-3">
                    <CardTitle className="text-base font-semibold text-gray-900">
                      Pickup: {job.pickupLocation.name} → Dropoff:{' '}
                      {job.dropoffLocation.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1 text-gray-700 p-3">
                    <p className="text-sm">
                      <strong>Fare:</strong> ${job.fare.toFixed(2)}
                    </p>
                    <p className="text-sm">
                      <strong>Pickup Time:</strong>{' '}
                      {new Date(job.pickupTime).toLocaleString()}
                    </p>
                    <p className="text-sm">
                      <strong>Status:</strong>{' '}
                      <span
                        className={`${getStatusColor(job.status)} font-medium`}
                      >
                        {job.status}
                      </span>
                    </p>
                    <div className="mt-3 flex justify-start gap-2">
                      <Button className="bg-teal-500 hover:bg-teal-600 text-white px-3 py-1.5 rounded-md shadow-sm text-sm">
                        Start Job
                      </Button>
                      <Button className="bg-rose-500 hover:bg-rose-600 text-white px-3 py-1.5 rounded-md shadow-sm text-sm">
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500">No assigned jobs found</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DriverJobs;
