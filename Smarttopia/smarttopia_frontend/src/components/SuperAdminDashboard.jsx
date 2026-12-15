import React from "react";
import AdminDashboard from "./AdminDashboard";

function SuperAdminDashboard() {
    return <AdminDashboard isSuperAdmin={true} />;
}

export default SuperAdminDashboard;