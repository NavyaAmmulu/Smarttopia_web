import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    TicketPercent,
    Plus,
    ArrowLeft,
    Search,
    RefreshCw,
    CalendarDays,
    Tag,
    Trash2,
    PlayCircle,
    Clock,
    AlertCircle,
    Gift,
    ChevronRight
} from "lucide-react";

import API from "../services/api";

function CouponManagement() {
    const navigate = useNavigate();

    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");

    const fetchCoupons = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/super-admin/coupons");

            setCoupons(response.data.coupons || []);
        } catch (err) {
            console.error("Coupon Fetch Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load coupons. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCoupons();
    }, []);

    const handleDelete = async (coupon) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete coupon "${coupon.code}"?`
        );

        if (!confirmed) return;

        try {
            await API.delete(`/super-admin/coupons/${coupon.id}`);
            await fetchCoupons();
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to delete this coupon."
            );
        }
    };

    const getStatus = (coupon) => {
        if (coupon.status === "paused") return "Paused";

        const now = new Date();
        const start = new Date(coupon.start_at);
        const expiry = new Date(coupon.expires_at);

        if (now < start) return "Scheduled";
        if (now > expiry) return "Expired";

        return "Active";
    };

    const filteredCoupons = coupons.filter((coupon) => {
        const searchText = search.toLowerCase();

        return (
            coupon.name?.toLowerCase().includes(searchText) ||
            coupon.code?.toLowerCase().includes(searchText)
        );
    });

    const formatDiscount = (coupon) => {
        if (coupon.discount_type === "percentage") {
            return `${coupon.discount_value}%`;
        }

        return `₹${coupon.discount_value}`;
    };

    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const activeCount = coupons.filter(
        (coupon) => getStatus(coupon) === "Active"
    ).length;

    const scheduledCount = coupons.filter(
        (coupon) => getStatus(coupon) === "Scheduled"
    ).length;

    const expiredCount = coupons.filter(
        (coupon) => getStatus(coupon) === "Expired"
    ).length;

    const stats = [
        {
            title: "Total Coupons",
            value: coupons.length,
            icon: TicketPercent,
            iconStyle: "bg-blue-50 text-blue-600"
        },
        {
            title: "Active Coupons",
            value: activeCount,
            icon: PlayCircle,
            iconStyle: "bg-emerald-50 text-emerald-600"
        },
        {
            title: "Scheduled",
            value: scheduledCount,
            icon: Clock,
            iconStyle: "bg-amber-50 text-amber-600"
        },
        {
            title: "Expired",
            value: expiredCount,
            icon: CalendarDays,
            iconStyle: "bg-slate-100 text-slate-600"
        }
    ];

    const statusStyles = {
        Active: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
        Paused: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
        Scheduled: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
        Expired: "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
    };

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">

            <div className="mx-auto max-w-[1500px]">

                {/* Header */}

                <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

                    <div>
                        <button
                            onClick={() => navigate("/super-admin-dashboard")}
                            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-600"
                        >
                            <ArrowLeft size={17} />
                            Back to Dashboard
                        </button>

                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
                                <TicketPercent size={25} />
                            </div>

                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                    Coupons & Offers
                                </h1>

                                <p className="mt-1 text-sm text-slate-500">
                                    Manage discounts and promotional campaigns.
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={() => navigate("/admin-coupons/create")}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700"
                    >
                        <Plus size={19} />
                        Create Coupon
                    </button>

                </div>

                {/* Promotional Banner */}

                <div className="relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 p-6 text-white shadow-lg sm:p-8">

                    <div className="relative z-10 flex flex-col justify-between gap-5 md:flex-row md:items-center">

                        <div className="max-w-2xl">
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                                <Gift size={14} />
                                Smarttopia Promotions
                            </div>

                            <h2 className="text-2xl font-bold sm:text-3xl">
                                Grow learning through great offers.
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-blue-100">
                                Create exclusive discounts, attract more
                                learners and make quality education more
                                accessible.
                            </p>
                        </div>

                        <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-white/10 md:flex">
                            <TicketPercent size={54} strokeWidth={1.4} />
                        </div>

                    </div>

                    <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
                    <div className="absolute -bottom-28 right-40 h-64 w-64 rounded-full border-[35px] border-white/5" />

                </div>

                {/* Statistics */}

                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    {stats.map((stat) => {
                        const Icon = stat.icon;

                        return (
                            <div
                                key={stat.title}
                                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                            >
                                <div className="flex items-center justify-between">

                                    <div>
                                        <p className="text-sm font-medium text-slate-500">
                                            {stat.title}
                                        </p>

                                        <h2 className="mt-2 text-3xl font-bold text-slate-900">
                                            {stat.value}
                                        </h2>
                                    </div>

                                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.iconStyle}`}>
                                        <Icon size={24} />
                                    </div>

                                </div>
                            </div>
                        );
                    })}

                </div>

                {/* Coupons Section */}

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                    {/* Section Header */}

                    <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">

                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                All Coupons
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                View and manage your discount campaigns.
                            </p>
                        </div>

                        <button
                            onClick={fetchCoupons}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <RefreshCw
                                size={16}
                                className={loading ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>

                    </div>

                    {/* Search */}

                    <div className="border-b border-slate-100 p-5 sm:p-6">

                        <div className="relative max-w-md">

                            <Search
                                size={18}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                type="text"
                                placeholder="Search coupon name or code..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                            />

                        </div>

                    </div>

                    {/* Error */}

                    {error && (
                        <div className="m-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            <AlertCircle size={19} />
                            {error}
                        </div>
                    )}

                    {/* Loading */}

                    {loading ? (

                        <div className="flex min-h-[280px] flex-col items-center justify-center gap-4">
                            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

                            <p className="text-sm font-medium text-slate-500">
                                Loading coupons...
                            </p>
                        </div>

                    ) : filteredCoupons.length === 0 ? (

                        /* Empty State */

                        <div className="flex min-h-[320px] flex-col items-center justify-center px-5 text-center">

                            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                                <TicketPercent size={32} />
                            </div>

                            <h3 className="text-lg font-bold text-slate-800">
                                {search ? "No matching coupons" : "No coupons created yet"}
                            </h3>

                            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                {search
                                    ? "Try searching with a different coupon name or code."
                                    : "Create your first discount coupon and start your promotional campaign."}
                            </p>

                            {!search && (
                                <button
                                    onClick={() => navigate("/admin-coupons/create")}
                                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                                >
                                    <Plus size={17} />
                                    Create Your First Coupon
                                </button>
                            )}

                        </div>

                    ) : (

                        /* Coupons Table */

                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[1000px] text-left">

                                <thead className="bg-slate-50">
                                    <tr>
                                        {[
                                            "Coupon Details",
                                            "Coupon Code",
                                            "Discount",
                                            "Validity",
                                            "Usage",
                                            "Status",
                                            "Action"
                                        ].map((heading) => (
                                            <th
                                                key={heading}
                                                className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500"
                                            >
                                                {heading}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">

                                    {filteredCoupons.map((coupon) => {
                                        const status = getStatus(coupon);

                                        return (
                                            <tr
                                                key={coupon.id}
                                                className="transition hover:bg-slate-50/80"
                                            >

                                                {/* Coupon Details */}

                                                <td className="px-5 py-5">
                                                    <div className="flex items-center gap-3">

                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                            <Tag size={19} />
                                                        </div>

                                                        <div className="max-w-[220px]">
                                                            <p className="font-semibold text-slate-800">
                                                                {coupon.name}
                                                            </p>

                                                            <p className="mt-1 truncate text-xs text-slate-400">
                                                                {coupon.description || "No description"}
                                                            </p>
                                                        </div>

                                                    </div>
                                                </td>

                                                {/* Coupon Code */}

                                                <td className="px-5 py-5">
                                                    <span className="inline-flex rounded-lg border border-dashed border-blue-300 bg-blue-50 px-3 py-2 text-xs font-bold tracking-wider text-blue-700">
                                                        {coupon.code}
                                                    </span>
                                                </td>

                                                {/* Discount */}

                                                <td className="px-5 py-5">
                                                    <span className="text-base font-bold text-emerald-600">
                                                        {formatDiscount(coupon)}
                                                    </span>
                                                </td>

                                                {/* Validity */}

                                                <td className="px-5 py-5">
                                                    <div className="flex flex-col gap-1 text-sm">
                                                        <span className="font-medium text-slate-700">
                                                            {formatDate(coupon.start_at)}
                                                        </span>

                                                        <span className="text-xs text-slate-400">
                                                            Until {formatDate(coupon.expires_at)}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Usage */}

                                                <td className="px-5 py-5">
                                                    <p className="text-sm font-semibold text-slate-700">
                                                        {coupon.used_count || 0}
                                                        <span className="font-normal text-slate-400">
                                                            {" / "}
                                                            {coupon.usage_limit ?? "∞"}
                                                        </span>
                                                    </p>
                                                </td>

                                                {/* Status */}

                                                <td className="px-5 py-5">
                                                    <span
                                                        className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${statusStyles[status]}`}
                                                    >
                                                        {status}
                                                    </span>
                                                </td>

                                                {/* Action */}

                                                <td className="px-5 py-5">
                                                    <button
                                                        onClick={() => handleDelete(coupon)}
                                                        title="Delete Coupon"
                                                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 hover:text-red-700"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </td>

                                            </tr>
                                        );
                                    })}

                                </tbody>

                            </table>

                        </div>
                    )}

                    {/* Footer */}

                    {!loading && filteredCoupons.length > 0 && (
                        <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center">

                            <p className="text-xs font-medium text-slate-500">
                                Showing {filteredCoupons.length} of {coupons.length} coupons
                            </p>

                            <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                                Coupon Management
                                <ChevronRight size={14} />
                                Smarttopia Super Admin
                            </p>

                        </div>
                    )}

                </div>

            </div>
        </div>
    );
}

export default CouponManagement;