import React, { useEffect, useState } from "react";
import {
  Users,
  BookOpen,
  Search,
  CalendarDays,
  Clock,
  CheckCircle,
  Activity,
  GraduationCap
} from "lucide-react";

import API from "../services/api";
import "./AdminEnrollments.css";

function AdminEnrollments() {

  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchEnrollments = async () => {
    try {
      const token = localStorage.getItem("access_token");

      const response = await API.get("/admin/enrollments", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setEnrollments(response.data.enrollments || []);

    } catch (error) {
      console.error("Enrollment Error:", error);
      alert("Unable to load enrollments");

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnrollments();
  }, []);

  // Search enrollments
  const filteredEnrollments = enrollments.filter((item) =>
  `
    ${item.student_name || ""}
    ${item.student_email || ""}
    ${item.course_name || ""}
    ${item.university_name || ""}
  `
    .toLowerCase()
    .includes(search.toLowerCase())
);

  // Summary counts
  const activeCount = enrollments.filter(
    (item) => item.status === "active"
  ).length;

  const inactiveCount = enrollments.filter(
    (item) => item.status === "inactive"
  ).length;

  const completedCount = enrollments.filter(
    (item) => item.status === "completed"
  ).length;

  // Date formatting
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date.replace(" ", "T")).toLocaleString();
  };

  // Progress percentage
  const getProgress = (item) => {
    if (!item.total_lessons) return 0;

    return Math.round(
      (item.completed_lessons / item.total_lessons) * 100
    );
  };

  return (
    <div className="admin-enrollments-page">

      {/* Header */}
      <div className="enrollment-header">
        <div>
          <h1>Student Enrollments</h1>
          <p>
            Monitor student course enrollments and learning progress.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="enrollment-summary">

        <div className="enrollment-summary-card">
          <Users size={28} />
          <div>
            <p>Total Enrollments</p>
            <h2>{enrollments.length}</h2>
          </div>
        </div>

        <div className="enrollment-summary-card">
          <Activity size={28} />
          <div>
            <p>Active Enrollments</p>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="enrollment-summary-card">
          <Clock size={28} />
          <div>
            <p>Inactive Enrollments</p>
            <h2>{inactiveCount}</h2>
          </div>
        </div>

        <div className="enrollment-summary-card">
          <CheckCircle size={28} />
          <div>
            <p>Completed Enrollments</p>
            <h2>{completedCount}</h2>
          </div>
        </div>

      </div>

      {/* Enrollment Table */}
      <div className="enrollment-table-section">

        <div className="enrollment-table-header">
          <h2>Enrollment Details</h2>

          <div className="enrollment-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search student ,course or university..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (

          <p className="enrollment-message">
            Loading enrollments...
          </p>

        ) : filteredEnrollments.length === 0 ? (

          <p className="enrollment-message">
            No enrollments found.
          </p>

        ) : (

          <div className="enrollment-table-wrapper">

            <table className="enrollment-table">

              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Course</th>
                  <th>University</th>
                  <th>Enrolled Date</th>
                  <th>Lesson Progress</th>
                  <th>Last Activity</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {filteredEnrollments.map((item) => {

                  const percentage = getProgress(item);

                  return (

                    <tr key={item.enrollment_id}>

                      <td>#{item.enrollment_id}</td>

                      <td className="enrollment-student">
                        <Users size={17} />
                        {item.student_name}
                      </td>

                      <td>{item.student_email}</td>

                      <td>
                        <span className="enrollment-course-name">
                          {item.course_name}
                        </span>
                      </td>
                      <td>
                        <span className="enrollment-university-name">
                          <GraduationCap size={16} />
                          {item.university_name || "Platform Course"}
                        </span>
                      </td>

                      <td>
                        <span className="enrollment-date">
                          <CalendarDays size={15} />
                          {formatDate(item.enrolled_at)}
                        </span>
                      </td>

                      {/* Lesson Progress */}
                      <td>
                        <div className="enrollment-progress-info">

                          <span>
                            {item.completed_lessons || 0} / {item.total_lessons || 0} lessons
                          </span>

                          <div className="enrollment-progress-bar">
                            <div
                              className="enrollment-progress-fill"
                              style={{
                                width: `${percentage}%`
                              }}
                            />
                          </div>

                          <small>{percentage}% completed</small>

                        </div>
                      </td>

                      {/* Last Activity */}
                      <td>
                        <span className="enrollment-date">
                          <Clock size={15} />
                          {formatDate(item.last_activity)}
                        </span>
                      </td>

                      {/* Automatic Status */}
                      <td>
                        <span
                          className={`enrollment-status ${item.status}`}
                        >
                          {item.status}
                        </span>
                      </td>

                    </tr>

                  );

                })}

              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
}

export default AdminEnrollments;
