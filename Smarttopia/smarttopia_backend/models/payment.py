from extensions import db
from datetime import datetime


class Payment(db.Model):
    __tablename__ = 'payments'

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=False
    )

    course_id = db.Column(
        db.Integer,
        db.ForeignKey('courses.id'),
        nullable=False
    )

    # Coupon Information
    coupon_id = db.Column(
        db.Integer,
        db.ForeignKey('coupons.id'),
        nullable=True
    )

    coupon_code = db.Column(
        db.String(50),
        nullable=True
    )

    # Payment Amount Details
    original_amount = db.Column(
        db.Float,
        nullable=True
    )

    discount_amount = db.Column(
        db.Float,
        default=0.0,
        nullable=False
    )

    # Final amount actually paid
    amount = db.Column(
        db.Float,
        nullable=False
    )

    currency = db.Column(
        db.String(10),
        default='INR'
    )

    razorpay_order_id = db.Column(
        db.String(100),
        unique=True,
        nullable=False
    )

    razorpay_payment_id = db.Column(
        db.String(100),
        unique=True,
        nullable=True
    )

    status = db.Column(
        db.String(20),
        default='Created'
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    paid_at = db.Column(
        db.DateTime,
        nullable=True
    )