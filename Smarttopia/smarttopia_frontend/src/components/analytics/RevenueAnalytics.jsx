import React, { useEffect, useState } from "react";

import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";

import { TrendingUp } from "lucide-react";

import API from "../../services/api";
import "./RevenueAnalytics.css";


function RevenueAnalytics() {

    const currentDate = new Date();

    const [revenueData, setRevenueData] = useState([]);
    const [revenueLoading, setRevenueLoading] = useState(false);
    const [revenueError, setRevenueError] = useState("");

    const [revenuePeriod, setRevenuePeriod] = useState("year");

    const [selectedMonth, setSelectedMonth] = useState(
        currentDate.getMonth() + 1
    );

    const [selectedYear, setSelectedYear] = useState(
        currentDate.getFullYear()
    );

    const [revenueSummary, setRevenueSummary] = useState({
        total_revenue: 0,
        successful_payments: 0
    });


    // FETCH REVENUE ANALYTICS

    const fetchRevenueAnalytics = async (
        period = revenuePeriod,
        month = selectedMonth,
        year = selectedYear
    ) => {

        try {

            setRevenueLoading(true);
            setRevenueError("");

            const response = await API.get(
                "/super-admin/revenue-analytics",
                {
                    params: {
                        period: period,
                        month: month,
                        year: year
                    }
                }
            );

            const data = response.data;

            setRevenueData(data.chart_data || []);

            setRevenueSummary({
                total_revenue: data.total_revenue || 0,
                successful_payments: data.successful_payments || 0
            });

        } catch (error) {

            console.error(
                "Revenue Analytics Error:",
                error.response?.data || error
            );

            setRevenueError(
                error.response?.data?.message ||
                "Unable to load revenue analytics."
            );

        } finally {

            setRevenueLoading(false);

        }

    };


    // LOAD INITIAL REVENUE DATA

    useEffect(() => {

        fetchRevenueAnalytics();

    }, []);


    // RENDER

    return (

        <section className="super-revenue-section">

            <div className="super-revenue-header">

                <div>

                    <h2>
                        <TrendingUp
                            size={23}
                            style={{
                                display: "inline",
                                marginRight: "8px",
                                verticalAlign: "middle"
                            }}
                        />

                        Revenue Analysis
                    </h2>

                    <p>
                        Track Smarttopia revenue and successful payments.
                    </p>

                </div>

                <span className="super-revenue-badge">
                    Analytics
                </span>

            </div>


            {/* DATE FILTERS */}

            <div className="revenue-filter-container">

                <div className="revenue-filter-buttons">

                    {[
                        { label: "Today", value: "today" },
                        { label: "This Week", value: "week" },
                        { label: "This Month", value: "month" },
                        { label: "Yearly", value: "year" }
                    ].map((filter) => (

                        <button
                            key={filter.value}
                            className={
                                revenuePeriod === filter.value
                                    ? "revenue-filter-btn active"
                                    : "revenue-filter-btn"
                            }
                            onClick={() => {

                                const month =
                                    currentDate.getMonth() + 1;

                                const year =
                                    currentDate.getFullYear();

                                setRevenuePeriod(filter.value);

                                if (filter.value === "month") {

                                    setSelectedMonth(month);
                                    setSelectedYear(year);

                                    fetchRevenueAnalytics(
                                        "month",
                                        month,
                                        year
                                    );

                                } else if (filter.value === "year") {

                                    setSelectedYear(year);

                                    fetchRevenueAnalytics(
                                        "year",
                                        selectedMonth,
                                        year
                                    );

                                } else {

                                    fetchRevenueAnalytics(
                                        filter.value,
                                        selectedMonth,
                                        selectedYear
                                    );

                                }

                            }}
                        >
                            {filter.label}
                        </button>

                    ))}

                </div>


                {/* MONTH AND YEAR SELECTORS */}

                <div className="revenue-select-group">

                    <select
                        value={selectedMonth}
                        onChange={(e) => {

                            const month = Number(e.target.value);

                            setSelectedMonth(month);
                            setRevenuePeriod("month");

                            fetchRevenueAnalytics(
                                "month",
                                month,
                                selectedYear
                            );

                        }}
                    >

                        {[
                            "January", "February", "March",
                            "April", "May", "June",
                            "July", "August", "September",
                            "October", "November", "December"
                        ].map((month, index) => (

                            <option
                                key={index}
                                value={index + 1}
                            >
                                {month}
                            </option>

                        ))}

                    </select>


                    <select
                        value={selectedYear}
                        onChange={(e) => {

                            const year = Number(e.target.value);

                            setSelectedYear(year);

                            if (revenuePeriod === "month") {

                                fetchRevenueAnalytics(
                                    "month",
                                    selectedMonth,
                                    year
                                );

                            } else {

                                setRevenuePeriod("year");

                                fetchRevenueAnalytics(
                                    "year",
                                    selectedMonth,
                                    year
                                );

                            }

                        }}
                    >

                        {Array.from(
                            { length: 7 },
                            (_, index) =>
                                currentDate.getFullYear() - index
                        ).map((year) => (

                            <option
                                key={year}
                                value={year}
                            >
                                {year}
                            </option>

                        ))}

                    </select>

                </div>

            </div>


            {/* SUMMARY CARDS */}

            <div className="super-revenue-summary">

                <div className="super-revenue-summary-card">

                    <span>Total Revenue</span>

                    <strong>
                        {Number(
                            revenueSummary.total_revenue
                        ).toLocaleString("en-IN", {
                            style: "currency",
                            currency: "INR",
                            maximumFractionDigits: 2
                        })}
                    </strong>

                </div>


                <div className="super-revenue-summary-card">

                    <span>Successful Payments</span>

                    <strong>
                        {Number(
                            revenueSummary.successful_payments
                        ).toLocaleString("en-IN")}
                    </strong>

                </div>

            </div>


            {/* REVENUE LINE GRAPH */}

            <div className="super-revenue-chart">

                <div className="super-revenue-chart-title">
                    Revenue Trend
                </div>


                {revenueLoading ? (

                    <div className="super-revenue-loading">
                        Loading revenue analytics...
                    </div>

                ) : revenueError ? (

                    <div className="super-revenue-error">
                        {revenueError}
                    </div>

                ) : revenueData.length === 0 ? (

                    <div className="super-revenue-empty">
                        No revenue data available.
                    </div>

                ) : (

                    <ResponsiveContainer
                        width="100%"
                        height={340}
                    >

                        <LineChart
                            data={revenueData}
                            margin={{
                                top: 20,
                                right: 25,
                                left: 15,
                                bottom: 10
                            }}
                        >

                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="label"
                                tick={{ fontSize: 12 }}
                                tickLine={false}
                            />

                            <YAxis
                                tickFormatter={(value) =>
                                    `₹${Number(value).toLocaleString("en-IN")}`
                                }
                                tick={{ fontSize: 12 }}
                                tickLine={false}
                                axisLine={false}
                            />

                            <Tooltip
                                formatter={(value) => [
                                    Number(value).toLocaleString("en-IN", {
                                        style: "currency",
                                        currency: "INR",
                                        maximumFractionDigits: 2
                                    }),
                                    "Revenue"
                                ]}
                                labelFormatter={(label, payload) => {

                                    const payments =
                                        payload?.[0]?.payload?.payments || 0;

                                    return `${label} | ${payments} Successful Payments`;

                                }}
                            />

                            <Line
                                type="monotone"
                                dataKey="revenue"
                                stroke="#4f46e5"
                                strokeWidth={3}
                                dot={{
                                    r: 4,
                                    fill: "#4f46e5"
                                }}
                                activeDot={{
                                    r: 7
                                }}
                            />

                        </LineChart>

                    </ResponsiveContainer>

                )}

            </div>

        </section>

    );

}

export default RevenueAnalytics;