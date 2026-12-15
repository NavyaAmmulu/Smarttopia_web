from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from functools import wraps
from datetime import datetime

from extensions import db
from models.user import User
from models.coupon import Coupon


coupon_bp = Blueprint('coupons', __name__)


# ==================================
# SUPER ADMIN AUTHENTICATION
# ==================================

def super_admin_required(fn):

    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):

        user_id = get_jwt_identity()
        user = db.session.get(User, int(user_id))

        if not user or user.role != 'super_admin':
            return jsonify({
                "success": False,
                "message": "Super Admin access only"
            }), 403

        return fn(*args, **kwargs)

    return wrapper


# ==================================
# HELPER FUNCTIONS
# ==================================

def format_coupon(coupon):

    now = datetime.utcnow()

    if coupon.status == 'paused':
        display_status = 'paused'
    elif now < coupon.start_at:
        display_status = 'scheduled'
    elif now > coupon.expires_at:
        display_status = 'expired'
    elif (
        coupon.usage_limit is not None
        and coupon.used_count >= coupon.usage_limit
    ):
        display_status = 'limit_reached'
    else:
        display_status = 'active'

    return {
        "id": coupon.id,
        "name": coupon.name,
        "code": coupon.code,
        "description": coupon.description,

        "discount_type": coupon.discount_type,
        "discount_value": coupon.discount_value,
        "max_discount": coupon.max_discount,
        "min_purchase": coupon.min_purchase,

        "applicable_scope": coupon.applicable_scope,
        "applicable_course_ids": coupon.applicable_course_ids,
        "applicable_categories": coupon.applicable_categories,

        "start_at": coupon.start_at.isoformat(),
        "expires_at": coupon.expires_at.isoformat(),

        "usage_limit": coupon.usage_limit,
        "per_user_limit": coupon.per_user_limit,
        "used_count": coupon.used_count,

        "status": coupon.status,
        "display_status": display_status,

        "created_at": (
            coupon.created_at.isoformat()
            if coupon.created_at else None
        )
    }


def parse_datetime(value):

    if not value:
        return None

    try:
        parsed = datetime.fromisoformat(
            value.replace('Z', '+00:00')
        )

        if parsed.tzinfo is not None:
            parsed = parsed.astimezone(
                __import__('datetime').timezone.utc
            ).replace(tzinfo=None)

        return parsed

    except (ValueError, TypeError, AttributeError):
        return None
# ==================================
# PUBLIC ACTIVE COUPONS
# Homepage Offers Section
# ==================================

@coupon_bp.route(
    '/coupons/active',
    methods=['GET']
)
def get_public_active_coupons():

    now = datetime.utcnow()

    coupons = Coupon.query.filter(
        Coupon.status == 'active',
        Coupon.start_at <= now,
        Coupon.expires_at >= now
    ).order_by(
        Coupon.created_at.desc()
    ).all()

    active_coupons = []

    for coupon in coupons:

        # Skip coupons whose usage limit is reached
        if (
            coupon.usage_limit is not None
            and coupon.used_count >= coupon.usage_limit
        ):
            continue

        active_coupons.append({
            "id": coupon.id,
            "name": coupon.name,
            "code": coupon.code,
            "description": coupon.description,
            "discount_type": coupon.discount_type,
            "discount_value": coupon.discount_value,
            "max_discount": coupon.max_discount,
            "min_purchase": coupon.min_purchase,
            "applicable_scope": coupon.applicable_scope,
            "applicable_course_ids": coupon.applicable_course_ids,
            "applicable_categories": coupon.applicable_categories,
            "expires_at": coupon.expires_at.isoformat()
        })

    return jsonify({
        "success": True,
        "coupons": active_coupons
    }), 200

# ==================================
# GET ALL COUPONS
# ==================================

@coupon_bp.route(
    '/super-admin/coupons',
    methods=['GET']
)
@super_admin_required
def get_coupons():

    coupons = Coupon.query.order_by(
        Coupon.created_at.desc()
    ).all()

    return jsonify({
        "success": True,
        "total": len(coupons),
        "coupons": [
            format_coupon(coupon)
            for coupon in coupons
        ]
    }), 200


# ==================================
# CREATE COUPON
# ==================================

@coupon_bp.route(
    '/super-admin/coupons',
    methods=['POST']
)
@super_admin_required
def create_coupon():

    data = request.get_json() or {}

    name = data.get('name', '').strip()
    code = data.get('code', '').strip().upper()

    description = data.get('description')

    discount_type = data.get('discount_type')
    discount_value = data.get('discount_value')

    max_discount = data.get('max_discount')
    min_purchase = data.get('min_purchase', 0)

    applicable_scope = data.get(
        'applicable_scope',
        'all_courses'
    )

    applicable_course_ids = data.get(
        'applicable_course_ids'
    )

    applicable_categories = data.get(
        'applicable_categories'
    )

    start_at = parse_datetime(data.get('start_at'))
    expires_at = parse_datetime(data.get('expires_at'))

    usage_limit = data.get('usage_limit')
    per_user_limit = data.get('per_user_limit', 1)

    status = data.get('status', 'active')

    # Required fields
    if not name or not code:
        return jsonify({
            "success": False,
            "message": "Coupon name and code are required"
        }), 400

    if discount_type not in ['percentage', 'fixed']:
        return jsonify({
            "success": False,
            "message": "Invalid discount type"
        }), 400

    try:
        discount_value = float(discount_value)
        min_purchase = float(min_purchase)

        if max_discount not in [None, '']:
            max_discount = float(max_discount)
        else:
            max_discount = None

        if usage_limit not in [None, '']:
            usage_limit = int(usage_limit)
        else:
            usage_limit = None

        per_user_limit = int(per_user_limit)

    except (ValueError, TypeError):
        return jsonify({
            "success": False,
            "message": "Invalid numeric values"
        }), 400

    if discount_value <= 0 or min_purchase < 0:
        return jsonify({
            "success": False,
            "message": "Discount and purchase values must be valid"
        }), 400

    if discount_type == 'percentage' and discount_value > 100:
        return jsonify({
            "success": False,
            "message": "Percentage discount cannot exceed 100"
        }), 400

    if max_discount is not None and max_discount <= 0:
        return jsonify({
            "success": False,
            "message": "Maximum discount must be greater than zero"
        }), 400

    if usage_limit is not None and usage_limit < 1:
        return jsonify({
            "success": False,
            "message": "Usage limit must be at least 1"
        }), 400

    if per_user_limit < 1:
        return jsonify({
            "success": False,
            "message": "Per-user limit must be at least 1"
        }), 400

    if applicable_scope not in [
        'all_courses',
        'selected_courses',
        'categories'
    ]:
        return jsonify({
            "success": False,
            "message": "Invalid applicable scope"
        }), 400

    if status not in ['active', 'paused']:
        return jsonify({
            "success": False,
            "message": "Invalid coupon status"
        }), 400

    if not start_at or not expires_at:
        return jsonify({
            "success": False,
            "message": "Valid start and expiry dates are required"
        }), 400

    if expires_at <= start_at:
        return jsonify({
            "success": False,
            "message": "Expiry date must be after start date"
        }), 400

    if applicable_scope == 'selected_courses':
        if not isinstance(applicable_course_ids, list) or not applicable_course_ids:
            return jsonify({
                "success": False,
                "message": "Select at least one course"
            }), 400

        try:
            applicable_course_ids = [
                int(course_id)
                for course_id in applicable_course_ids
            ]
        except (ValueError, TypeError):
            return jsonify({
                "success": False,
                "message": "Invalid course IDs"
            }), 400

    if applicable_scope == 'categories':
        if not isinstance(applicable_categories, list) or not applicable_categories:
            return jsonify({
                "success": False,
                "message": "Select at least one category"
            }), 400

    existing = Coupon.query.filter_by(
        code=code
    ).first()

    if existing:
        return jsonify({
            "success": False,
            "message": "Coupon code already exists"
        }), 409

    user_id = int(get_jwt_identity())

    coupon = Coupon(
        name=name,
        code=code,
        description=description,

        discount_type=discount_type,
        discount_value=discount_value,
        max_discount=max_discount,
        min_purchase=min_purchase,

        applicable_scope=applicable_scope,
        applicable_course_ids=applicable_course_ids,
        applicable_categories=applicable_categories,

        start_at=start_at,
        expires_at=expires_at,

        usage_limit=usage_limit,
        per_user_limit=per_user_limit,

        status=status,
        created_by=user_id
    )

    try:
        db.session.add(coupon)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Coupon created successfully",
            "coupon": format_coupon(coupon)
        }), 201

    except Exception:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to create coupon"
        }), 500


# ==================================
# UPDATE COUPON
# ==================================

@coupon_bp.route(
    '/super-admin/coupons/<int:coupon_id>',
    methods=['PUT']
)
@super_admin_required
def update_coupon(coupon_id):

    coupon = db.session.get(Coupon, coupon_id)

    if not coupon:
        return jsonify({
            "success": False,
            "message": "Coupon not found"
        }), 404

    data = request.get_json() or {}

    # Prevent changing code to another coupon's code
    if 'code' in data:

        new_code = str(data['code']).strip().upper()

        existing = Coupon.query.filter(
            Coupon.code == new_code,
            Coupon.id != coupon.id
        ).first()

        if existing:
            return jsonify({
                "success": False,
                "message": "Coupon code already exists"
            }), 409

        coupon.code = new_code

    if 'name' in data:
        coupon.name = str(data['name']).strip()

    if 'description' in data:
        coupon.description = data['description']

    if 'discount_type' in data:
        if data['discount_type'] not in ['percentage', 'fixed']:
            return jsonify({
                "success": False,
                "message": "Invalid discount type"
            }), 400

        coupon.discount_type = data['discount_type']

    if 'discount_value' in data:
        try:
            coupon.discount_value = float(data['discount_value'])
        except (ValueError, TypeError):
            return jsonify({
                "success": False,
                "message": "Invalid discount value"
            }), 400

    if coupon.discount_value <= 0:
        return jsonify({
            "success": False,
            "message": "Discount must be greater than zero"
        }), 400

    if (
        coupon.discount_type == 'percentage'
        and coupon.discount_value > 100
    ):
        return jsonify({
            "success": False,
            "message": "Percentage discount cannot exceed 100"
        }), 400

    if 'max_discount' in data:
        try:
            coupon.max_discount = (
                float(data['max_discount'])
                if data['max_discount'] not in [None, '']
                else None
            )
        except (ValueError, TypeError):
            return jsonify({
                "success": False,
                "message": "Invalid maximum discount"
            }), 400

    if 'min_purchase' in data:
        try:
            coupon.min_purchase = float(data['min_purchase'])
        except (ValueError, TypeError):
            return jsonify({
                "success": False,
                "message": "Invalid minimum purchase"
            }), 400

    if 'applicable_scope' in data:
        if data['applicable_scope'] not in [
            'all_courses',
            'selected_courses',
            'categories'
        ]:
            return jsonify({
                "success": False,
                "message": "Invalid applicable scope"
            }), 400

        coupon.applicable_scope = data['applicable_scope']

    if 'applicable_course_ids' in data:
        coupon.applicable_course_ids = data['applicable_course_ids']

    if 'applicable_categories' in data:
        coupon.applicable_categories = data['applicable_categories']

    if 'start_at' in data:
        parsed = parse_datetime(data['start_at'])

        if not parsed:
            return jsonify({
                "success": False,
                "message": "Invalid start date"
            }), 400

        coupon.start_at = parsed

    if 'expires_at' in data:
        parsed = parse_datetime(data['expires_at'])

        if not parsed:
            return jsonify({
                "success": False,
                "message": "Invalid expiry date"
            }), 400

        coupon.expires_at = parsed

    if coupon.expires_at <= coupon.start_at:
        return jsonify({
            "success": False,
            "message": "Expiry date must be after start date"
        }), 400

    if 'usage_limit' in data:
        try:
            coupon.usage_limit = (
                int(data['usage_limit'])
                if data['usage_limit'] not in [None, '']
                else None
            )
        except (ValueError, TypeError):
            return jsonify({
                "success": False,
                "message": "Invalid usage limit"
            }), 400

    if 'per_user_limit' in data:
        try:
            coupon.per_user_limit = int(data['per_user_limit'])
        except (ValueError, TypeError):
            return jsonify({
                "success": False,
                "message": "Invalid per-user limit"
            }), 400

    if coupon.per_user_limit < 1:
        return jsonify({
            "success": False,
            "message": "Per-user limit must be at least 1"
        }), 400

    if (
        coupon.usage_limit is not None
        and coupon.usage_limit < coupon.used_count
    ):
        return jsonify({
            "success": False,
            "message": "Usage limit cannot be less than coupons already used"
        }), 400

    if 'status' in data:
        if data['status'] not in ['active', 'paused']:
            return jsonify({
                "success": False,
                "message": "Invalid status"
            }), 400

        coupon.status = data['status']

    try:
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Coupon updated successfully",
            "coupon": format_coupon(coupon)
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to update coupon"
        }), 500


# ==================================
# DELETE COUPON
# ==================================

@coupon_bp.route(
    '/super-admin/coupons/<int:coupon_id>',
    methods=['DELETE']
)
@super_admin_required
def delete_coupon(coupon_id):

    coupon = db.session.get(Coupon, coupon_id)

    if not coupon:
        return jsonify({
            "success": False,
            "message": "Coupon not found"
        }), 404

    if coupon.used_count > 0:
        return jsonify({
            "success": False,
            "message": "A used coupon cannot be deleted. Pause it instead."
        }), 409

    try:
        db.session.delete(coupon)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Coupon deleted successfully"
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to delete coupon"
        }), 500