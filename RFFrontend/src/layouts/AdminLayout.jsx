import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";

function AdminLayout() {
  return (
    <div className="admin-layout">
      <Sidebar />

      <main className="admin-main">
        <header className="admin-header">
          <h2>Admin Dashboard</h2>
          <span>Administrator</span>
        </header>

        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;