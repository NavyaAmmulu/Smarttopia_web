import React, { useEffect } from "react";

import {
  Routes,
  Route,
  useLocation,
  Navigate,
  Outlet
} from "react-router-dom";

// Public and Student pages
import Jobs from "./pages/Jobs";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./components/Dashboard";
import CourseDetails from "./pages/CourseDetails";
import InstructorProfile from "./pages/InstructorProfile";
import GlobalDegree from "./pages/GlobalDegree";
import AdminEnquiries from "./pages/AdminEnquiries";
import Community from "./pages/Community";
import AdminCommunity from "./pages/AdminCommunity";
import UniversityMasters from "./pages/UniversityMasters";
import StudentMasters from "./pages/StudentMasters";
import UniversityMastersAnalytics from "./pages/UniversityMastersAnalytics";
import UniversityVisaManagement from "./pages/UniversityVisaManagement";
import StudentPreDeparture from "./pages/StudentPreDeparture";
import AdminMastersApproval from "./pages/AdminMastersApproval";
import StudentDegreeDocuments from "./pages/StudentDegreeDocuments";
import Collaborations from "./pages/Collaborations";
import AdminCollaborations from "./pages/AdminCollaborations";
import Lessons from "./pages/Lessons";
import MyProgress from "./pages/MyProgress";
import MyProfile from "./pages/MyProfile";
import Settings from "./pages/Settings";
import Courses from "./pages/Courses";
import StudentQuizzes from "./pages/StudentQuizzes";
import MyCertificates from "./pages/MyCertificates";
import StudentAssignments from "./pages/StudentAssignments";
import StudentHome from "./pages/StudentHome";
import AIChat from "./pages/AIChat";
import AIQuizCenter from "./pages/AIQuizCenter";
import CouponCreate from "./pages/CouponCreate";

// Public pages
import AboutUs from "./pages/AboutUs";
import ContactUs from "./pages/ContactUs";
import VerifyCertificate from "./pages/VerifyCertificate";
import InfoPage from "./pages/InfoPage";
import ContentPage from "./pages/info/ContentPage";
import { PAGES } from "./pages/info/pagesContent";
import CouponManagement from "./pages/CouponManagement";
import PaymentHistory from "./pages/PaymentHistory";

// Admin pages
import AdminLogin from "./pages/AdminLogin";
import AdminStudents from "./pages/AdminStudents";
import AdminCourses from "./pages/AdminCourses";
import AdminPartners from "./pages/AdminPartners";
import AdminLessons from "./pages/AdminLessons";
import QuizManagement from "./pages/QuizManagement";
import AdminEnrollments from "./pages/AdminEnrollments";
import AdminCertificates from "./pages/AdminCertificates";
import AdminProfile from "./pages/AdminProfile";
import AdminManagement from "./pages/AdminManagement";
import AdminUniversities from "./pages/AdminUniversities";
import AssignmentManagement from "./pages/AssignmentManagement";
import CareerManagerManagement from "./components/CareerManagerManagement";

// Protection
import AdminRoute from "./components/AdminRoute";

// Layout
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import WhatsAppButton from "./components/WhatsAppButton";
import Chatbot from "./components/Chatbot";


// PAGES WITHOUT COMMON NAVBAR / FOOTER
const NO_LAYOUT = [
  "/admin",
  "/super-admin",
  "/dashboard",
  "/admin-dashboard",
  "/super-admin-dashboard",
  "/university-dashboard",
  "/admin-universities",
  "/student-home",
  "/my-progress",
  "/my-certificates",
  "/profile",
  "/settings",
  "/quizzes",
  "/login",
  "/register",
  "/ai-learning",
  "/jobs",
  "/admin-coupons",
  "/payment-history",
  "/quiz-management",
  "/assignment-management",
  "/career-manager-dashboard",
  "/career-manager-management",
  "/chat",
];


// STAFF ROUTE PROTECTION
function StaffRoute() {
  const token = localStorage.getItem("access_token");

  const role =
    localStorage.getItem("user_role") ||
    localStorage.getItem("admin_role");

  if (!token) {
    return <Navigate to="/admin-login" replace />;
  }

  // Admin, Super Admin and University access
  if (
    role !== "admin" &&
    role !== "super_admin" &&
    role !== "university"
  ) {
    return <Navigate to="/student-home" replace />;
  }

  return <Outlet />;
}

function SuperAdminOnlyRoute() {
  const role =
    localStorage.getItem("user_role") ||
    localStorage.getItem("admin_role");

  if (role !== "super_admin") {
    return <Navigate to="/admin-dashboard" replace />;
  }

  return <Outlet />;
}

// MAIN APP
function App() {
  const { pathname } = useLocation();

  // =====================================
  // GLOBAL STUDENT THEME
  // =====================================

  useEffect(() => {
    const role = localStorage.getItem("user_role");

    if (role === "student") {
      const savedTheme =
        localStorage.getItem("student_theme") || "light";

      document.documentElement.setAttribute(
        "data-student-theme",
        savedTheme
      );
    } else {
      // Do not apply student theme to Admin or University pages
      document.documentElement.removeAttribute(
        "data-student-theme"
      );
    }
  }, [pathname]);


  // =====================================
  // LOGIN STATUS
  // =====================================

  const isLoggedIn = Boolean(
    localStorage.getItem("access_token")
  );

  const isCoursesPage = pathname === "/courses";


  // =====================================
  // COMMON NAVBAR
  // =====================================

  const showNavbar =
    !NO_LAYOUT.some((p) => pathname.startsWith(p)) &&
    !pathname.endsWith("/lessons") &&
    !(isCoursesPage && isLoggedIn);


  // =====================================
  // COMMON FOOTER
  // =====================================

  const showFooter =
    !NO_LAYOUT.some((p) => pathname.startsWith(p)) &&
    !pathname.endsWith("/lessons") &&
    !isCoursesPage;


  // =====================================
  // FLOATING BUTTONS
  // =====================================

  const isHomePage = pathname === "/";

  const showFloatingButtons = isHomePage;

  const NO_CHATBOT = [
    "/admin",
    "/super-admin",
    "/dashboard",
    "/university-dashboard",
    "/career-manager",
    "/my-progress",
    "/my-certificates",
    "/profile",
    "/settings",
    "/quizzes",
    "/ai-learning",
    "/ai-quiz-center",
    "/jobs",
    "/payment-history",
    "/quiz-management",
    "/assignment-management",
    "/chat",
  ];

  const showChatbot =
    !NO_CHATBOT.some((p) => pathname.startsWith(p)) &&
    !pathname.endsWith("/lessons");


  // =====================================
  // RENDER
  // =====================================

  return (
    <>

      {/* COMMON NAVBAR */}
      {showNavbar && <Navbar />}


      <Routes>

        {/* =================================
            HOME AND AUTH ROUTES
        ================================= */}

        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />


        {/* =================================
            AI LEARNING
        ================================= */}

        <Route
          path="/ai-learning"
          element={
            localStorage.getItem("access_token") &&
              localStorage.getItem("user_role") === "student"
              ? <AIChat />
              : <Navigate to="/login" replace />
          }
        />

        <Route
          path="/chat/:subject"
          element={
            localStorage.getItem("access_token") &&
              localStorage.getItem("user_role") === "student"
              ? <AIChat />
              : <Navigate to="/login" replace />
          }
        />
        <Route
  path="/ai-quiz-center"
  element={
    localStorage.getItem("access_token") &&
    localStorage.getItem("user_role") === "student"
      ? <AIQuizCenter />
      : <Navigate to="/login" replace />
  }
/>


        {/* =================================
            JOBS AND INTERNSHIPS
        ================================= */}

        <Route
          path="/jobs"
          element={
            localStorage.getItem("access_token") &&
              localStorage.getItem("user_role") === "student"
              ? <Jobs />
              : <Navigate to="/login" replace />
          }
        />


        {/* =================================
            COMMON DASHBOARD ROUTES
        ================================= */}

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/admin-dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/super-admin-dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/university-dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/career-manager-dashboard"
          element={<Dashboard />}
        />


        {/* =================================
            STUDENT HOME
        ================================= */}

        <Route
          path="/student-home"
          element={
            localStorage.getItem("access_token") &&
              localStorage.getItem("user_role") === "student"
              ? <StudentHome />
              : <Navigate to="/login" replace />
          }
        />


        {/* =================================
            STUDENT ROUTES
        ================================= */}

        <Route
          path="/my-progress"
          element={<MyProgress />}
        />

        <Route
          path="/my-certificates"
          element={<MyCertificates />}
        />

        <Route
          path="/payment-history"
          element={
            localStorage.getItem("access_token") &&
              ["student", "university", "super_admin"].includes(
                localStorage.getItem("user_role") ||
                localStorage.getItem("admin_role")
              )
              ? <PaymentHistory />
              : <Navigate to="/login" replace />
          }
        />

        <Route
          path="/profile"
          element={<MyProfile />}
        />

        <Route
          path="/settings"
          element={<Settings />}
        />

        <Route
          path="/quizzes/:id"
          element={<StudentQuizzes />}
        />

        <Route
          path="/courses/:id"
          element={<CourseDetails />}
        />

        <Route
          path="/instructors/:id"
          element={<InstructorProfile />}
        />

        <Route
          path="/global-degree"
          element={<GlobalDegree />}
        />

        <Route
          path="/admin-enquiries"
          element={<AdminEnquiries />}
        />

        <Route
          path="/community"
          element={<Community />}
        />

        <Route
          path="/admin-community"
          element={<AdminCommunity />}
        />

        <Route
          path="/university-masters"
          element={<UniversityMasters />}
        />

        <Route
          path="/student-masters"
          element={<StudentMasters />}
        />

        <Route
          path="/university-masters-analytics"
          element={<UniversityMastersAnalytics />}
        />

        <Route
          path="/university-visa"
          element={<UniversityVisaManagement />}
        />

        <Route
          path="/student-pre-departure"
          element={<StudentPreDeparture />}
        />

        <Route
          path="/admin-masters"
          element={<AdminMastersApproval />}
        />

        <Route
          path="/student-degree-documents"
          element={<StudentDegreeDocuments />}
        />

        <Route
          path="/collaborations"
          element={<Collaborations />}
        />

        <Route
          path="/admin-collaborations"
          element={<AdminCollaborations />}
        />

        <Route
          path="/courses/:id/lessons"
          element={<Lessons />}
        />

        <Route
          path="/courses"
          element={<Courses />}
        />

        <Route
          path="/courses/:id/assignments"
          element={<StudentAssignments />}
        />


        {/* =================================
            PUBLIC INFORMATION PAGES
        ================================= */}

        <Route
          path="/about"
          element={<AboutUs />}
        />

        <Route
          path="/contact"
          element={<ContactUs />}
        />

        <Route
          path="/verify"
          element={<VerifyCertificate />}
        />

        <Route
          path="/verify/:number"
          element={<VerifyCertificate />}
        />

        {Object.entries(PAGES).map(([path, page]) => (
          <Route
            key={path}
            path={path}
            element={<ContentPage page={page} />}
          />
        ))}


        {/* =================================
            ADMIN LOGIN
        ================================= */}

        <Route
          path="/admin-login"
          element={<AdminLogin />}
        />


        {/* =================================
            STAFF ROUTES
        ================================= */}

        <Route element={<StaffRoute />}>

          <Route
            path="/admin-courses"
            element={<AdminCourses />}
          />

          <Route
            path="/admin-lessons"
            element={<AdminLessons />}
          />

          <Route
            path="/quiz-management"
            element={<QuizManagement />}
          />

          <Route
            path="/assignment-management"
            element={<AssignmentManagement />}
          />

        </Route>


        {/* =================================
            ADMIN AND SUPER ADMIN ROUTES
        ================================= */}

        <Route element={<AdminRoute />}>

          <Route
            path="/admin-students"
            element={<AdminStudents />}
          />

          <Route
            path="/admin-enrollments"
            element={<AdminEnrollments />}
          />

          <Route
            path="/admin-certificates"
            element={<AdminCertificates />}
          />

          <Route
            path="/admin-partners"
            element={<AdminPartners />}
          />

          <Route
            path="/admin-profile"
            element={<AdminProfile />}
          />

          <Route
            path="/admin-management"
            element={<AdminManagement />}
          />

          <Route
            path="/career-manager-management"
            element={<CareerManagerManagement />}
          />

          <Route element={<SuperAdminOnlyRoute />}>
            <Route
              path="/admin-coupons"
              element={<CouponManagement />}
            />
          </Route>

          <Route element={<SuperAdminOnlyRoute />}>
            <Route
              path="/admin-coupons"
              element={<CouponManagement />}
            />

            <Route
              path="/admin-coupons/create"
              element={<CouponCreate />}
            />
          </Route>

          <Route
            path="/admin-universities"
            element={<AdminUniversities />}
          />

        </Route>


        {/* =================================
            PAGE NOT FOUND
        ================================= */}

        <Route
          path="*"
          element={<InfoPage title="Page not found" />}
        />

      </Routes>


      {/* COMMON FOOTER */}
      {showFooter && <Footer />}


      {/* FLOATING BUTTONS */}
      {showFloatingButtons && <WhatsAppButton />}
      {showChatbot && <Chatbot />}

    </>
  );
}

export default App;