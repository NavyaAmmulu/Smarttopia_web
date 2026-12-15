import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Users, Mail, Calendar, ArrowLeft } from "lucide-react";

import API from "../services/api";
import "./AdminManagement.css";

function AdminManagement() {
    const navigate = useNavigate();

    const [admins, setAdmins] = useState([]);
    const [totalAdmins, setTotalAdmins] = useState(0);
    const [loading, setLoading] = useState(true);

    const authConfig = {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("access_token")}`
        }
    };

    const fetchAdmins = async () => {
        try {
            const response = await API.get(
                "/admin/manage-admins",
                authConfig
            );

            setAdmins(response.data.admins || []);
            setTotalAdmins(response.data.total_admins || 0);

        } catch (error) {
            console.error("Admin Fetch Error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAdmins();
    }, []);

    return (
        <div className="admin-management-page">

            <div className="admin-management-header">
                <button onClick={() => navigate("/super-admin-dashboard")}>
                    <ArrowLeft size={18} /> Back to Dashboard
                </button>

                <h1>Admin Management</h1>
                <p>View all registered administrators.</p>
            </div>

            <div className="admin-management-count">
                <ShieldCheck size={32} />
                <div>
                    <h3>Total Admins</h3>
                    <h2>{totalAdmins}</h2>
                </div>
            </div>

            <div className="admin-management-table-section">
                <h2>Administrators List</h2>

                {loading ? (
                    <p>Loading admins...</p>
                ) : admins.length === 0 ? (
                    <p>No admins found.</p>
                ) : (
                    <div className="admin-management-table-wrapper">
                        <table className="admin-management-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Created Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {admins.map((admin) => (
                                    <tr key={admin.id}>
                                        <td>{admin.id}</td>
                                        <td>
                                            <Users size={16} />
                                            {admin.name}
                                        </td>
                                        <td>
                                            <Mail size={16} />
                                            {admin.email}
                                        </td>
                                        <td>
                                            <span className="admin-role-badge">
                                                {admin.role}
                                            </span>
                                        </td>
                                        <td>
                                            <Calendar size={16} />
                                            {admin.created_at || "N/A"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

        </div>
    );
}

export default AdminManagement;