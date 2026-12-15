
import React, { useEffect, useState } from "react";
import { Copy, Check, TicketPercent, Clock } from "lucide-react";

import HeroSection from "../components/home/HeroSection";
import FeaturedCourses from "../components/home/FeaturedCourses";
import CourseCategories from "../components/home/CourseCategories";

import PartnersSection from "../components/home/PartnersSection";
import WhyChooseSection from "../components/home/WhyChooseSection";
import CareerOpportunities from "../components/home/CareerOpportunities";
import LearningOptions from "../components/home/LearningOptions";
import LearningJourney from "../components/home/LearningJourney";
import FeaturesSection from "../components/home/FeaturesSection";
import AboutSection from "../components/home/AboutSection";
import Testimonials from "../components/home/Testimonials";
import FinalCTA from "../components/home/FinalCTA";
import FaqSection from "../components/home/FaqSection";

import API from "../services/api";
import "./Home.css";

export default function Home() {
    const [coupons, setCoupons] = useState([]);
    const [copiedCode, setCopiedCode] = useState("");

    useEffect(() => {
        const fetchActiveCoupons = async () => {
            try {
                const response = await API.get("/coupons/active");
                setCoupons(response.data?.coupons || []);
            } catch (error) {
                console.error("Coupon loading error:", error);
            }
        };

        fetchActiveCoupons();
    }, []);

    const formatDiscount = (coupon) => {
        return coupon.discount_type === "percentage"
            ? `${Number(coupon.discount_value)}% OFF`
            : `₹${Number(coupon.discount_value).toLocaleString("en-IN")} OFF`;
    };

    const formatExpiry = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const copyCouponCode = async (code) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopiedCode(code);

            setTimeout(() => {
                setCopiedCode((current) =>
                    current === code ? "" : current
                );
            }, 2000);
        } catch (error) {
            console.error("Unable to copy coupon code:", error);
        }
    };

    return (
        <main className="smarttopia-home">

            {/* 1. Existing Hero Section */}
            <HeroSection />

            {/* 2. Coupon Offers - Newly Added */}
            {coupons.length > 0 && (
                <section className="home-coupon-section">
                    <div className="home-coupon-container">

                        <div className="home-coupon-title">
                            <TicketPercent size={25} />
                            <div>
                                <h2>Exclusive Offers & Discounts</h2>
                                <p>Special learning offers from Smarttopia</p>
                            </div>
                        </div>

                        <div className="home-coupon-grid">
                            {coupons.map((coupon) => (
                                <div
                                    className="home-coupon-card"
                                    key={coupon.id}
                                >
                                    <div className="home-coupon-card-top">
                                        <span className="home-coupon-discount">
                                            {formatDiscount(coupon)}
                                        </span>

                                        <TicketPercent size={28} />
                                    </div>

                                    <h3>{coupon.name}</h3>

                                    {coupon.description && (
                                        <p className="home-coupon-description">
                                            {coupon.description}
                                        </p>
                                    )}

                                    <div className="home-coupon-code-row">
                                        <span className="home-coupon-code">
                                            {coupon.code}
                                        </span>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                copyCouponCode(coupon.code)
                                            }
                                            className="home-coupon-copy"
                                        >
                                            {copiedCode === coupon.code ? (
                                                <>
                                                    <Check size={15} />
                                                    Copied
                                                </>
                                            ) : (
                                                <>
                                                    <Copy size={15} />
                                                    Copy Code
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    <div className="home-coupon-expiry">
                                        <Clock size={14} />
                                        <span>
                                            Valid until {formatExpiry(coupon.expires_at)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                    </div>
                </section>
            )}

            {/* 3. Existing Featured Courses */}
            <FeaturedCourses />

            {/* 4. Existing Course Categories */}
            <CourseCategories />

            {/* 5. All Remaining Original Sections */}

            <PartnersSection />

            <WhyChooseSection />

            <CareerOpportunities />

            <LearningOptions />

            <LearningJourney />

            <FeaturesSection />

            <AboutSection />

            <Testimonials />

            <FinalCTA />

            <FaqSection />

            {/* Coupon Section Styling */}
            <style>{`
                .home-coupon-section {
                    padding: 45px 5%;
                    background: linear-gradient(135deg, #f3f7ff, #ffffff);
                }

                .home-coupon-container {
                    max-width: 1400px;
                    margin: 0 auto;
                }

                .home-coupon-title {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    margin-bottom: 25px;
                    color: #2454bd;
                }

                .home-coupon-title h2 {
                    color: #172554;
                    font-size: 25px;
                    font-weight: 800;
                }

                .home-coupon-title p {
                    margin-top: 4px;
                    color: #64748b;
                    font-size: 13px;
                }

                .home-coupon-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                    gap: 20px;
                }

                .home-coupon-card {
                    padding: 22px;
                    border: 1px dashed #93b4f5;
                    border-radius: 16px;
                    background: white;
                    box-shadow: 0 8px 25px rgba(30, 64, 175, 0.07);
                    transition: transform 0.2s, box-shadow 0.2s;
                }

                .home-coupon-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 14px 30px rgba(30, 64, 175, 0.12);
                }

                .home-coupon-card-top {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    color: #2563eb;
                }

                .home-coupon-discount {
                    font-size: 27px;
                    font-weight: 900;
                }

                .home-coupon-card h3 {
                    margin-top: 13px;
                    color: #172554;
                    font-size: 17px;
                    font-weight: 800;
                }

                .home-coupon-description {
                    margin-top: 6px;
                    color: #64748b;
                    font-size: 13px;
                    line-height: 1.6;
                }

                .home-coupon-code-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 10px;
                    margin-top: 17px;
                    padding: 10px;
                    border: 1px dashed #93b4f5;
                    border-radius: 10px;
                    background: #f0f5ff;
                }

                .home-coupon-code {
                    overflow: hidden;
                    color: #1e40af;
                    font-size: 14px;
                    font-weight: 900;
                    letter-spacing: 1.5px;
                    text-overflow: ellipsis;
                }

                .home-coupon-copy {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    flex-shrink: 0;
                    padding: 8px 12px;
                    border: none;
                    border-radius: 8px;
                    background: #2563eb;
                    color: white;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .home-coupon-copy:hover {
                    background: #1d4ed8;
                }

                .home-coupon-expiry {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    margin-top: 13px;
                    color: #64748b;
                    font-size: 11px;
                }

                @media (max-width: 600px) {
                    .home-coupon-section {
                        padding: 30px 5%;
                    }

                    .home-coupon-title h2 {
                        font-size: 21px;
                    }

                    .home-coupon-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>

        </main>
    );
}