import React from "react";
import { Navigate } from "react-router-dom";

import StudentDashboard from "./StudentDashboard";
import AdminDashboard from "./AdminDashboard";
import SuperAdminDashboard from "./SuperAdminDashboard";
import UniversityDashboard from "./UniversityDashboard";
import CareerManagerDashboard from "./CareerManagerDashboard";

function Dashboard() {
    const token = localStorage.getItem("access_token");

    const role =
        localStorage.getItem("user_role") ||
        localStorage.getItem("admin_role");

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    switch (role) {
        case "student":
            return <StudentDashboard />;

        case "admin":
            return <AdminDashboard />;

        case "super_admin":
            return <SuperAdminDashboard />;

        case "university":
            return <UniversityDashboard />;

        case "career_manager":
            return <CareerManagerDashboard />;

        default:
            return <Navigate to="/login" replace />;
    }
}

export default Dashboard;