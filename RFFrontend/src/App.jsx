
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/auth/Login";
import VolunteerRegister from "./pages/auth/VolunteerRegister";
import RestaurantRegister from "./pages/auth/RestaurantRegister";

import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageUsers from "./pages/admin/ManageUsers";
import AdminProfile from "./pages/admin/AdminProfile";
import FoodDonations from "./pages/admin/FoodDonations";
import Reports from "./pages/admin/Reports";
import Settings from "./pages/admin/Settings";

import VolunteerLayout from "./layouts/VolunteerLayout";
import VolunteerDashboard from "./pages/volunteer/VolunteerDashboard";
import VolunteerProfile from "./pages/volunteer/VolunteerProfile";

import RestaurantLayout from "./layouts/RestaurantLayout";
import RestaurantDashboard from "./pages/restaurant/RestaurantDashboard";
import RestaurantProfile from "./pages/restaurant/RestaurantProfile";
import AddFoodOrder from "./pages/restaurant/AddFoodOrder";
import MyFoodOrders from "./pages/restaurant/MyFoodOrders";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Authentication Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register/volunteer" element={<VolunteerRegister />} />
        <Route path="/register/restaurant" element={<RestaurantRegister />} />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="ADMIN">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="donations" element={<FoodDonations />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>

        {/* Volunteer Routes */}
        <Route
          path="/volunteer"
          element={
            <ProtectedRoute role="VOLUNTEER">
              <VolunteerLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<VolunteerDashboard />} />
          <Route path="profile" element={<VolunteerProfile />} />
        </Route>

        {/* Restaurant Routes */}
        <Route
          path="/restaurant"
          element={
            <ProtectedRoute role="RESTAURANT">
              <RestaurantLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<RestaurantDashboard />} />
          <Route path="profile" element={<RestaurantProfile />} />
          <Route path="add-order" element={<AddFoodOrder />} />
          <Route path="orders" element={<MyFoodOrders />} />
        </Route>

        {/* Invalid Routes */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
