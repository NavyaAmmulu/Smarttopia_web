from extensions import db
from datetime import datetime


class Coupon(db.Model):

    __tablename__ = 'coupons'

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    # Basic Information
    name = db.Column(
        db.String(150),
        nullable=False
    )

    code = db.Column(
        db.String(50),
        unique=True,
        nullable=False
    )

    description = db.Column(
        db.Text,
        nullable=True
    )

    # Discount Configuration
    discount_type = db.Column(
        db.String(20),
        nullable=False
    )
    # percentage or fixed

    discount_value = db.Column(
        db.Float,
        nullable=False
    )

    max_discount = db.Column(
        db.Float,
        nullable=True
    )

    min_purchase = db.Column(
        db.Float,
        default=0.0
    )

    # Coupon Applicability
    applicable_scope = db.Column(
        db.String(30),
        default='all_courses',
        nullable=False
    )
    # all_courses, selected_courses, categories

    applicable_course_ids = db.Column(
        db.JSON,
        nullable=True
    )

    applicable_categories = db.Column(
        db.JSON,
        nullable=True
    )

    # Validity
    start_at = db.Column(
        db.DateTime,
        nullable=False
    )

    expires_at = db.Column(
        db.DateTime,
        nullable=False
    )

    # Usage Limits
    usage_limit = db.Column(
        db.Integer,
        nullable=True
    )

    per_user_limit = db.Column(
        db.Integer,
        default=1
    )

    used_count = db.Column(
        db.Integer,
        default=0,
        nullable=False
    )

    # Status
    status = db.Column(
        db.String(20),
        default='active',
        nullable=False
    )
    # active, paused

    # Created By
    created_by = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )