import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Receipt,
    Search,
    IndianRupee,
    CreditCard,
    CheckCircle,
    XCircle,
    Clock,
    RefreshCw,
    CalendarDays,
    Filter,
    GraduationCap
} from "lucide-react";

import API from "../services/api";

function PaymentHistory() {
    const navigate = useNavigate();

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    const role =
        localStorage.getItem("user_role") ||
        localStorage.getItem("admin_role");

    const isAdmin = ["admin", "super_admin"].includes(role);

    useEffect(() => {
        loadPayments();
    }, []);

    const loadPayments = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/payments/history");

            setPayments(response.data.payments || []);
        } catch (err) {
            console.error("Payment History Error:", err);

            if (err.response?.status === 401) {
                localStorage.removeItem("access_token");
                localStorage.removeItem("user_role");
                localStorage.removeItem("admin_role");
                navigate("/login");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to load payment history."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    // Format amount in Indian currency
    const formatAmount = (amount) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(amount || 0));
    };

    // Backend timestamps are stored in UTC.
    // Display them in Indian Standard Time.
    const formatIST = (value) => {
        if (!value) return "—";

        const timestamp = /Z$|[+-]\d{2}:\d{2}$/.test(value)
            ? value
            : `${value}Z`;

        const date = new Date(timestamp);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    };

    const getStatusStyle = (status) => {
        switch ((status || "").toLowerCase()) {
            case "paid":
                return "bg-green-50 text-green-700 border-green-200";

            case "failed":
                return "bg-red-50 text-red-700 border-red-200";

            default:
                return "bg-amber-50 text-amber-700 border-amber-200";
        }
    };

    const getStatusIcon = (status) => {
        switch ((status || "").toLowerCase()) {
            case "paid":
                return <CheckCircle size={14} />;

            case "failed":
                return <XCircle size={14} />;

            default:
                return <Clock size={14} />;
        }
    };

    // Search and filter
    const filteredPayments = useMemo(() => {
        return payments.filter((payment) => {
            const searchText = search.toLowerCase();

            const matchesSearch =
                (payment.course_name || "").toLowerCase().includes(searchText) ||
                (payment.student_name || "").toLowerCase().includes(searchText) ||
                (payment.student_email || "").toLowerCase().includes(searchText) ||
                (payment.coupon_code || "").toLowerCase().includes(searchText) ||
                (payment.razorpay_payment_id || "").toLowerCase().includes(searchText) ||
                (payment.razorpay_order_id || "").toLowerCase().includes(searchText);

            const matchesStatus =
                statusFilter === "All" ||
                (payment.status || "").toLowerCase() === statusFilter.toLowerCase();

            return matchesSearch && matchesStatus;
        });
    }, [payments, search, statusFilter]);

    const paidPayments = payments.filter(
        (payment) => (payment.status || "").toLowerCase() === "paid"
    );

    const totalPaid = paidPayments.reduce(
        (total, payment) => total + Number(payment.amount || 0),
        0
    );

    const totalDiscount = payments.reduce(
        (total, payment) => total + Number(payment.discount_amount || 0),
        0
    );

    const paidCount = paidPayments.length;

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">

            <div className="mx-auto max-w-7xl">

                {/* HEADER */}
                <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                    <div>
                        <button
                            onClick={() => navigate(-1)}
                            className="mb-4 flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
                        >
                            <ArrowLeft size={17} />
                            Go Back
                        </button>

                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
                                <Receipt size={25} />
                            </div>

                            <div>
                                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                                    Payment History
                                </h1>

                                <p className="mt-1 text-sm text-slate-500">
                                    View and track your course payment transactions.
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={loadPayments}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                </div>


                {/* SUMMARY CARDS */}
                <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">
                                    Total Transactions
                                </p>

                                <h2 className="mt-2 text-3xl font-bold text-slate-900">
                                    {payments.length}
                                </h2>
                            </div>

                            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                <CreditCard size={23} />
                            </div>
                        </div>
                    </div>


                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">
                                    Total Amount Paid
                                </p>

                                <h2 className="mt-2 text-2xl font-bold text-green-600">
                                    {formatAmount(totalPaid)}
                                </h2>
                            </div>

                            <div className="rounded-xl bg-green-50 p-3 text-green-600">
                                <IndianRupee size={23} />
                            </div>
                        </div>
                    </div>


                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">
                                    Successful Payments
                                </p>

                                <h2 className="mt-2 text-3xl font-bold text-slate-900">
                                    {paidCount}
                                </h2>
                            </div>

                            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                                <CheckCircle size={23} />
                            </div>
                        </div>
                    </div>

                </div>


                {/* DISCOUNT SUMMARY */}
                {totalDiscount > 0 && (
                    <div className="mb-6 flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50 px-5 py-4">
                        <GraduationCap className="shrink-0 text-indigo-600" size={22} />

                        <p className="text-sm text-indigo-800">
                            Total discounts received:
                            <strong className="ml-2">
                                {formatAmount(totalDiscount)}
                            </strong>
                        </p>
                    </div>
                )}


                {/* SEARCH AND FILTER */}
                <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                        <div className="relative flex-1">
                            <Search
                                size={19}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={
                                    isAdmin
                                        ? "Search student, course, email or transaction ID..."
                                        : "Search course, coupon or transaction ID..."
                                }
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>


                        <div className="flex items-center gap-3">
                            <Filter size={18} className="text-slate-400" />

                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-indigo-400 sm:w-44"
                            >
                                <option value="All">All Status</option>
                                <option value="Paid">Paid</option>
                                <option value="Failed">Failed</option>
                                <option value="Created">Created</option>
                            </select>
                        </div>

                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                        Showing {filteredPayments.length} of {payments.length} transactions
                    </p>

                </div>


                {/* ERROR */}
                {error && (
                    <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <XCircle size={19} />
                        {error}
                    </div>
                )}


                {/* LOADING */}
                {loading ? (
                    <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center shadow-sm">
                        <RefreshCw
                            size={32}
                            className="mx-auto animate-spin text-indigo-600"
                        />

                        <p className="mt-4 text-sm font-medium text-slate-500">
                            Loading payment history...
                        </p>
                    </div>

                ) : filteredPayments.length === 0 ? (

                    /* EMPTY STATE */
                    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-20 text-center shadow-sm">

                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <Receipt size={30} />
                        </div>

                        <h3 className="mt-5 text-lg font-bold text-slate-800">
                            {payments.length === 0
                                ? "No payment history yet"
                                : "No matching transactions"}
                        </h3>

                        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                            {payments.length === 0
                                ? "Your course payments will appear here after you complete a transaction."
                                : "Try changing your search term or payment status filter."}
                        </p>

                    </div>

                ) : (

                    /* PAYMENT TABLE */
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                        <div className="border-b border-slate-100 px-6 py-5">
                            <h2 className="text-lg font-bold text-slate-900">
                                Transaction Details
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Complete details of your payment transactions.
                            </p>
                        </div>

                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[1100px] text-left">

                                <thead className="bg-slate-50">
                                    <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">

                                        <th className="px-5 py-4">Course</th>

                                        {isAdmin && (
                                            <th className="px-5 py-4">Student</th>
                                        )}

                                        <th className="px-5 py-4">Original</th>
                                        <th className="px-5 py-4">Coupon</th>
                                        <th className="px-5 py-4">Discount</th>
                                        <th className="px-5 py-4">Final Amount</th>
                                        <th className="px-5 py-4">Status</th>
                                        <th className="px-5 py-4">Payment Date (IST)</th>

                                    </tr>
                                </thead>


                                <tbody className="divide-y divide-slate-100">

                                    {filteredPayments.map((payment) => (

                                        <tr
                                            key={payment.id}
                                            className="transition hover:bg-slate-50"
                                        >

                                            <td className="px-5 py-5">
                                                <p className="font-semibold text-slate-800">
                                                    {payment.course_name || "Course"}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-400">
                                                    Course ID: {payment.course_id}
                                                </p>
                                            </td>


                                            {isAdmin && (
                                                <td className="px-5 py-5">
                                                    <p className="text-sm font-semibold text-slate-800">
                                                        {payment.student_name}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {payment.student_email}
                                                    </p>
                                                </td>
                                            )}


                                            <td className="px-5 py-5 text-sm text-slate-600">
                                                {formatAmount(payment.original_amount)}
                                            </td>


                                            <td className="px-5 py-5">
                                                {payment.coupon_code ? (
                                                    <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-700">
                                                        {payment.coupon_code}
                                                    </span>
                                                ) : (
                                                    <span className="text-sm text-slate-400">
                                                        —
                                                    </span>
                                                )}
                                            </td>


                                            <td className="px-5 py-5 text-sm font-medium text-green-600">
                                                {formatAmount(payment.discount_amount)}
                                            </td>


                                            <td className="px-5 py-5 text-sm font-bold text-slate-900">
                                                {formatAmount(payment.amount)}
                                            </td>


                                            <td className="px-5 py-5">
                                                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(payment.status)}`}>
                                                    {getStatusIcon(payment.status)}
                                                    {payment.status || "Created"}
                                                </span>
                                            </td>


                                            <td className="px-5 py-5">
                                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                                    <CalendarDays size={15} className="shrink-0 text-slate-400" />

                                                    {formatIST(
                                                        payment.paid_at || payment.created_at
                                                    )}
                                                </div>

                                                <p className="mt-1 text-xs text-slate-400">
                                                    {payment.paid_at ? "Paid date" : "Created date"}
                                                </p>
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>


                        {/* TRANSACTION IDS */}
                        <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">

                            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                                Transaction References
                            </p>

                            <div className="space-y-3">

                                {filteredPayments.map((payment) => (

                                    <div
                                        key={payment.id}
                                        className="grid gap-2 text-xs sm:grid-cols-2"
                                    >

                                        <p className="break-all text-slate-500">
                                            <span className="font-semibold text-slate-700">
                                                Order ID:
                                            </span>{" "}
                                            {payment.razorpay_order_id || "—"}
                                        </p>

                                        <p className="break-all text-slate-500">
                                            <span className="font-semibold text-slate-700">
                                                Payment ID:
                                            </span>{" "}
                                            {payment.razorpay_payment_id || "Not available"}
                                        </p>

                                    </div>

                                ))}

                            </div>

                        </div>

                    </div>

                )}

            </div>

        </div>
    );
}

export default PaymentHistory;
