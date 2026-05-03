import { Routes, Route, Navigate } from 'react-router-dom';
import Login from '../pages/Login.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import AddMedicine from '../pages/AddMedicine.jsx';
import Feedback from '../pages/Feedback.jsx';
import Insights from '../pages/Insights.jsx';
import Profile from '../pages/Profile.jsx';
import UploadPrescription from '../pages/UploadPrescription.jsx';
import AppLayout from '../components/AppLayout.jsx';

const isAuthenticated = () => {
  return Boolean(localStorage.getItem(import.meta.env.VITE_AUTH_TOKEN_KEY));
};

const ProtectedRoute = ({ element }) => {
  return isAuthenticated() ? element : <Navigate to="/login" replace />;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={isAuthenticated() ? <Navigate to="/dashboard" replace /> : <Login />} />
    <Route path="/" element={<AppLayout />}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<ProtectedRoute element={<Dashboard />} />} />
      <Route path="add-medicine" element={<ProtectedRoute element={<AddMedicine />} />} />
      <Route path="feedback" element={<ProtectedRoute element={<Feedback />} />} />
      <Route path="insights" element={<ProtectedRoute element={<Insights />} />} />
      <Route path="profile" element={<ProtectedRoute element={<Profile />} />} />
      <Route path="upload-prescription" element={<ProtectedRoute element={<UploadPrescription />} />} />
    </Route>
    <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes>
);

export default AppRoutes;
