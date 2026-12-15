import React, { useEffect, useState } from "react";

import AdminPageHeader from "../components/common/AdminPageHeader";

import {
    Search,
    Trash2,
    RefreshCw,
    Users,
    Mail,
    ShieldCheck,
    GraduationCap,
    UserRound,
    AlertCircle,
    X
} from "lucide-react";

import API from "../services/api";
import "./AdminStudents.css";

function AdminStudents() {

    const [students, setStudents] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deletingId, setDeletingId] = useState(null);

    const token = localStorage.getItem("access_token");

    // FETCH STUDENTS
    const fetchStudents = async () => {

        setLoading(true);
        setError("");

        try {

            const response = await API.get("/admin/students", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setStudents(response.data.students || []);

        } catch (err) {

            console.error(err.response?.data || err);

            setError(
                err.response?.data?.message ||
                err.response?.data?.msg ||
                "Unable to load students."
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {
        fetchStudents();
    }, []);

    // DELETE STUDENT
    const handleDelete = async (studentId) => {

        const confirmDelete = window.confirm(
            "Are you sure you want to delete this student? This action cannot be undone."
        );

        if (!confirmDelete) return;

        setDeletingId(studentId);

        try {

            const response = await API.delete(
                `/admin/students/${studentId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(response.data.message || "Student deleted successfully.");

            await fetchStudents();

        } catch (err) {

            console.error(err.response?.data || err);

            alert(
                err.response?.data?.message ||
                err.response?.data?.msg ||
                "Unable to delete student."
            );

        } finally {

            setDeletingId(null);

        }

    };

    // SEARCH FILTER
    const filteredStudents = students.filter((student) => {

        const studentName = String(student.name || "").toLowerCase();
        const studentEmail = String(student.email || "").toLowerCase();
        const studentId = String(student.id || "");

        const query = search.toLowerCase().trim();

        return (
            studentName.includes(query) ||
            studentEmail.includes(query) ||
            studentId.includes(query)
        );

    });

    return (

        <div className="admin-students-page">

            {/* HEADER */}

            <AdminPageHeader
                breadcrumb="Administration / Students"
                title="Manage Students"
                description="View, search and manage all registered students on your learning platform."
                headerClassName="students-top-header"
                headingClassName="students-heading"
                breadcrumbClassName="students-breadcrumb"
                buttonClassName="students-dashboard-button"
            />

            {/* SUMMARY CARDS */}

            <section className="students-summary-grid">

                <div className="students-summary-card">

                    <div className="students-summary-icon blue">
                        <Users size={23} />
                    </div>

                    <div>
                        <span>Total Students</span>
                        <h2>{loading ? "..." : students.length}</h2>
                    </div>

                </div>

                <div className="students-summary-card">

                    <div className="students-summary-icon green">
                        <GraduationCap size={23} />
                    </div>

                    <div>
                        <span>Matching Results</span>
                        <h2>{loading ? "..." : filteredStudents.length}</h2>
                    </div>

                </div>

                <div className="students-summary-card">

                    <div className="students-summary-icon purple">
                        <ShieldCheck size={23} />
                    </div>

                    <div>
                        <span>Student Records</span>
                        <h2>{loading ? "..." : students.length}</h2>
                    </div>

                </div>

            </section>

            {/* STUDENT MANAGEMENT */}

            <section className="students-management-card">

                <div className="students-management-heading">

                    <div>
                        <h2>Student Directory</h2>
                        <p>Manage your registered student accounts.</p>
                    </div>

                    <button
                        className="students-refresh-button"
                        onClick={fetchStudents}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "students-spinning" : ""}
                        />

                        {loading ? "Loading..." : "Refresh"}
                    </button>

                </div>

                {/* SEARCH */}

                <div className="students-toolbar">

                    <div className="students-search-box">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search by student name, email or ID..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                className="students-clear-search"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                <X size={16} />
                            </button>
                        )}

                    </div>

                    <span className="students-result-count">
                        {filteredStudents.length} results
                    </span>

                </div>

                {/* LOADING */}

                {loading ? (

                    <div className="students-state">

                        <div className="students-loader"></div>

                        <h3>Loading students</h3>

                        <p>Please wait while we fetch student records.</p>

                    </div>

                ) : error ? (

                    /* ERROR */

                    <div className="students-state students-error-state">

                        <AlertCircle size={38} />

                        <h3>Unable to load students</h3>

                        <p>{error}</p>

                        <button onClick={fetchStudents}>
                            <RefreshCw size={16} />
                            Try Again
                        </button>

                    </div>

                ) : (

                    /* TABLE */

                    <div className="students-table-wrapper">

                        <table className="students-table">

                            <thead>
                                <tr>
                                    <th>Student ID</th>
                                    <th>Student Details</th>
                                    <th>Email Address</th>
                                    <th>Role</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>

                                {filteredStudents.length > 0 ? (

                                    filteredStudents.map((student) => (

                                        <tr key={student.id}>

                                            <td>
                                                <span className="student-id">
                                                    #{student.id}
                                                </span>
                                            </td>

                                            <td>

                                                <div className="student-name-cell">

                                                    <div className="student-avatar">
                                                        <UserRound size={19} />
                                                    </div>

                                                    <strong>
                                                        {student.name}
                                                    </strong>

                                                </div>

                                            </td>

                                            <td>

                                                <div className="student-email-cell">

                                                    <Mail size={15} />

                                                    <span>{student.email}</span>

                                                </div>

                                            </td>

                                            <td>

                                                <span className="student-role-badge">
                                                    <ShieldCheck size={13} />
                                                    {student.role}
                                                </span>

                                            </td>

                                            <td>

                                                <button
                                                    className="student-delete-button"
                                                    onClick={() =>
                                                        handleDelete(student.id)
                                                    }
                                                    disabled={deletingId === student.id}
                                                >

                                                    {deletingId === student.id ? (
                                                        <>
                                                            <span className="student-delete-spinner"></span>
                                                            Deleting
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Trash2 size={15} />
                                                            Delete
                                                        </>
                                                    )}

                                                </button>

                                            </td>

                                        </tr>

                                    ))

                                ) : (

                                    <tr>
                                        <td colSpan="5">

                                            <div className="students-empty-state">

                                                <Users size={38} />

                                                <h3>No students found</h3>

                                                <p>
                                                    {search
                                                        ? "Try searching with a different name, email or ID."
                                                        : "No students have registered yet."
                                                    }
                                                </p>

                                                {search && (
                                                    <button
                                                        onClick={() => setSearch("")}
                                                    >
                                                        Clear Search
                                                    </button>
                                                )}

                                            </div>

                                        </td>
                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                )}

                {/* TABLE FOOTER */}

                {!loading && !error && students.length > 0 && (

                    <div className="students-table-footer">

                        <span>
                            Showing {filteredStudents.length} of {students.length} students
                        </span>

                        <span>
                            Smarttopia Student Management
                        </span>

                    </div>

                )}

            </section>

            {/* FOOTER */}

            <footer className="students-page-footer">

                © 2026 Smarttopia EduTech. All rights reserved.

            </footer>

        </div>

    );

}

export default AdminStudents;