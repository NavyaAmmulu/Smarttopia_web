import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function UniversityRoute() {
    const token = localStorage.getItem("access_token");
    const role = localStorage.getItem("user_role");

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (role !== "university") {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default UniversityRoute;