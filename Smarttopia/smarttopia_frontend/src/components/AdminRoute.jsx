import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function AdminRoute() {
    const token = localStorage.getItem("access_token");

    const role =
        localStorage.getItem("user_role") ||
        localStorage.getItem("admin_role");

    if (!token || (role !== "admin" && role !== "super_admin")) {
        return <Navigate to="/admin-login" replace />;
    }

    return <Outlet />;
}

export default AdminRoute;