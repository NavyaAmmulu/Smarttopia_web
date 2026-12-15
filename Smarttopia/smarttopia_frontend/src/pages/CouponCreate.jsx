import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    TicketPercent,
    Save,
    CalendarDays,
    Tag,
    Percent,
    IndianRupee,
    Info
} from "lucide-react";

import API from "../services/api";

function CouponCreate() {
    const navigate = useNavigate();

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [form, setForm] = useState({
        name: "",
        code: "",
        description: "",
        discount_type: "percentage",
        discount_value: "",
        max_discount: "",
        min_purchase: "0",
        applicable_scope: "all_courses",
        applicable_course_ids: "",
        applicable_categories: "",
        start_at: "",
        expires_at: "",
        usage_limit: "",
        per_user_limit: "1",
        status: "active"
    });

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!form.name.trim() || !form.code.trim()) {
            setError("Please enter coupon name and coupon code.");
            return;
        }

        if (!form.discount_value || Number(form.discount_value) <= 0) {
            setError("Please enter a valid discount value.");
            return;
        }

        if (!form.start_at || !form.expires_at) {
            setError("Please select coupon start and expiry dates.");
            return;
        }

        if (new Date(form.expires_at) <= new Date(form.start_at)) {
            setError("Expiry date must be later than start date.");
            return;
        }

        if (
            form.discount_type === "percentage" &&
            Number(form.discount_value) > 100
        ) {
            setError("Percentage discount cannot exceed 100%.");
            return;
        }

        const payload = {
            ...form,
            code: form.code.trim().toUpperCase(),
            name: form.name.trim(),
            discount_value: Number(form.discount_value),
            max_discount: form.max_discount
                ? Number(form.max_discount)
                : null,
            min_purchase: Number(form.min_purchase || 0),
            usage_limit: form.usage_limit
                ? Number(form.usage_limit)
                : null,
            per_user_limit: Number(form.per_user_limit || 1),
            start_at: new Date(form.start_at).toISOString(),
            expires_at: new Date(form.expires_at).toISOString(),
            applicable_course_ids:
                form.applicable_scope === "selected_courses"
                    ? form.applicable_course_ids
                        .split(",")
                        .map((id) => Number(id.trim()))
                        .filter((id) => Number.isInteger(id) && id > 0)
                    : null,
            applicable_categories:
                form.applicable_scope === "selected_categories"
                    ? form.applicable_categories
                        .split(",")
                        .map((category) => category.trim())
                        .filter(Boolean)
                    : null
        };

        try {
            setSaving(true);

            await API.post("/super-admin/coupons", payload);

            alert("Coupon created successfully!");

            navigate("/admin-coupons");
        } catch (err) {
            console.error("Coupon Creation Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to create coupon. Please check your details."
            );
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

    const labelClass =
        "text-sm font-semibold text-slate-700";

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">

            <div className="mx-auto max-w-5xl">

                {/* Header */}

                <div className="mb-7">
                    <button
                        type="button"
                        onClick={() => navigate("/admin-coupons")}
                        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600"
                    >
                        <ArrowLeft size={17} />
                        Back to Coupons
                    </button>

                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
                            <TicketPercent size={25} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                                Create New Coupon
                            </h1>
                            <p className="mt-1 text-sm text-slate-500">
                                Configure a discount offer for Smarttopia learners.
                            </p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>

                    {/* Basic Information */}

                    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

                        <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                            <Tag className="text-blue-600" size={21} />
                            <div>
                                <h2 className="font-bold text-slate-900">
                                    Basic Information
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    Enter the coupon name and promotional code.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">

                            <div>
                                <label className={labelClass}>
                                    Coupon Name *
                                </label>
                                <input
                                    className={inputClass}
                                    placeholder="Example: New Year Special"
                                    value={form.name}
                                    onChange={(e) => updateField("name", e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Coupon Code *
                                </label>
                                <input
                                    className={inputClass}
                                    placeholder="Example: SMART20"
                                    value={form.code}
                                    onChange={(e) =>
                                        updateField("code", e.target.value.toUpperCase())
                                    }
                                    required
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className={labelClass}>
                                    Description
                                </label>
                                <textarea
                                    rows={3}
                                    className={inputClass}
                                    placeholder="Describe this promotional offer..."
                                    value={form.description}
                                    onChange={(e) => updateField("description", e.target.value)}
                                />
                            </div>

                        </div>
                    </section>

                    {/* Discount Configuration */}

                    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

                        <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                            <Percent className="text-blue-600" size={21} />
                            <div>
                                <h2 className="font-bold text-slate-900">
                                    Discount Configuration
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    Set the discount type and amount.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">

                            <div>
                                <label className={labelClass}>
                                    Discount Type *
                                </label>
                                <select
                                    className={inputClass}
                                    value={form.discount_type}
                                    onChange={(e) =>
                                        updateField("discount_type", e.target.value)
                                    }
                                >
                                    <option value="percentage">
                                        Percentage Discount (%)
                                    </option>
                                    <option value="fixed">
                                        Fixed Amount (₹)
                                    </option>
                                </select>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Discount Value *
                                </label>
                                <div className="relative">
                                    {form.discount_type === "percentage" ? (
                                        <Percent
                                            size={17}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                                        />
                                    ) : (
                                        <IndianRupee
                                            size={17}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                                        />
                                    )}

                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        max={
                                            form.discount_type === "percentage"
                                                ? "100"
                                                : undefined
                                        }
                                        className={inputClass}
                                        placeholder="Enter discount value"
                                        value={form.discount_value}
                                        onChange={(e) =>
                                            updateField("discount_value", e.target.value)
                                        }
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Maximum Discount Amount (₹)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className={inputClass}
                                    placeholder="Optional"
                                    value={form.max_discount}
                                    onChange={(e) =>
                                        updateField("max_discount", e.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Minimum Purchase Amount (₹)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className={inputClass}
                                    value={form.min_purchase}
                                    onChange={(e) =>
                                        updateField("min_purchase", e.target.value)
                                    }
                                />
                            </div>

                        </div>
                    </section>

                    {/* Applicable Courses */}

                    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

                        <div className="mb-6 border-b border-slate-100 pb-4">
                            <h2 className="font-bold text-slate-900">
                                Applicable Courses
                            </h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Choose where this coupon can be used.
                            </p>
                        </div>

                        <div>
                            <label className={labelClass}>
                                Apply Coupon To
                            </label>

                            <select
                                className={inputClass}
                                value={form.applicable_scope}
                                onChange={(e) =>
                                    updateField("applicable_scope", e.target.value)
                                }
                            >
                                <option value="all_courses">All Courses</option>
                                <option value="selected_courses">Selected Courses</option>
                                <option value="selected_categories">Selected Categories</option>
                            </select>
                        </div>

                        {form.applicable_scope === "selected_courses" && (
                            <div className="mt-5">
                                <label className={labelClass}>
                                    Course IDs
                                </label>
                                <input
                                    className={inputClass}
                                    placeholder="Example: 1, 2, 5"
                                    value={form.applicable_course_ids}
                                    onChange={(e) =>
                                        updateField("applicable_course_ids", e.target.value)
                                    }
                                />
                                <p className="mt-2 text-xs text-slate-400">
                                    Enter course IDs separated by commas.
                                </p>
                            </div>
                        )}

                        {form.applicable_scope === "selected_categories" && (
                            <div className="mt-5">
                                <label className={labelClass}>
                                    Category Names
                                </label>
                                <input
                                    className={inputClass}
                                    placeholder="Example: Programming, Design"
                                    value={form.applicable_categories}
                                    onChange={(e) =>
                                        updateField("applicable_categories", e.target.value)
                                    }
                                />
                                <p className="mt-2 text-xs text-slate-400">
                                    Enter category names separated by commas.
                                </p>
                            </div>
                        )}

                    </section>

                    {/* Validity */}

                    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

                        <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                            <CalendarDays className="text-blue-600" size={21} />
                            <div>
                                <h2 className="font-bold text-slate-900">
                                    Validity & Usage Limits
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    Define the offer period and redemption limits.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">

                            <div>
                                <label className={labelClass}>
                                    Start Date & Time *
                                </label>
                                <input
                                    type="datetime-local"
                                    className={inputClass}
                                    value={form.start_at}
                                    onChange={(e) => updateField("start_at", e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Expiry Date & Time *
                                </label>
                                <input
                                    type="datetime-local"
                                    className={inputClass}
                                    value={form.expires_at}
                                    onChange={(e) => updateField("expires_at", e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Total Usage Limit
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    className={inputClass}
                                    placeholder="Leave empty for unlimited"
                                    value={form.usage_limit}
                                    onChange={(e) => updateField("usage_limit", e.target.value)}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Per Student Usage Limit
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    className={inputClass}
                                    value={form.per_user_limit}
                                    onChange={(e) =>
                                        updateField("per_user_limit", e.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Initial Status
                                </label>
                                <select
                                    className={inputClass}
                                    value={form.status}
                                    onChange={(e) => updateField("status", e.target.value)}
                                >
                                    <option value="active">Active</option>
                                    <option value="paused">Paused</option>
                                </select>
                            </div>

                        </div>
                    </section>

                    {/* Information */}

                    <div className="mb-6 flex gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
                        <Info size={20} className="mt-0.5 shrink-0" />
                        <p className="leading-6">
                            Coupon creation saves the offer in the system.
                            Student checkout discount calculation and homepage
                            offer publishing will be connected in later steps.
                        </p>
                    </div>

                    {/* Error */}

                    {error && (
                        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {/* Buttons */}

                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-6 sm:flex-row">

                        <button
                            type="button"
                            onClick={() => navigate("/admin-coupons")}
                            className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Save size={18} />
                            {saving ? "Creating Coupon..." : "Create Coupon"}
                        </button>

                    </div>

                </form>

            </div>
        </div>
    );
}

export default CouponCreate;