from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models.community import (
    CommunityComment,
    CommunityCommentVote,
    CommunityPost,
    CommunityPostLike,
)
from models.course import Course
from models.enrollment import Enrollment
from models.user import User
from utils.validators import sanitize_text

community_bp = Blueprint("community", __name__)

VALID_POST_TYPES = {"discussion", "question", "project", "resource"}


def _get_student_user():
    uid = get_jwt_identity()
    if not uid:
        return None
    user = User.query.get(int(uid))
    if not user or not user.is_active or user.role != "student":
        return None
    return user


def _enrolled_course_ids(user_id: int) -> list[int]:
    rows = (
        Enrollment.query.filter_by(user_id=user_id)
        .filter(Enrollment.status.in_(["active", "enrolled", "completed"]))
        .all()
    )
    return [r.course_id for r in rows]


def _is_actively_enrolled(user_id: int, course_id: int) -> bool:
    return (
        Enrollment.query.filter_by(user_id=user_id, course_id=course_id)
        .filter(Enrollment.status.in_(["active", "enrolled", "completed"]))
        .first()
        is not None
    )


def _post_dict(post: CommunityPost, current_user_id: int) -> dict:
    like_count = CommunityPostLike.query.filter_by(post_id=post.id).count()
    liked_by_me = (
        CommunityPostLike.query.filter_by(post_id=post.id, user_id=current_user_id).first()
        is not None
    )
    comment_count = CommunityComment.query.filter_by(post_id=post.id, is_deleted=False).count()
    return {
        "id": post.id,
        "user_id": post.user_id,
        "author_name": post.author.name if post.author else "Student",
        "course_id": post.course_id,
        "course_title": post.course.title if post.course else None,
        "title": post.title,
        "content": post.content,
        "post_type": post.post_type,
        "like_count": like_count,
        "liked_by_me": liked_by_me,
        "comment_count": comment_count,
        "is_owner": post.user_id == current_user_id,
        "created_at": post.created_at.isoformat() if post.created_at else None,
        "updated_at": post.updated_at.isoformat() if post.updated_at else None,
    }


def _comment_dict(comment: CommunityComment, current_user_id: int) -> dict:
    vote_count = CommunityCommentVote.query.filter_by(comment_id=comment.id).count()
    voted_by_me = (
        CommunityCommentVote.query.filter_by(comment_id=comment.id, user_id=current_user_id).first()
        is not None
    )
    return {
        "id": comment.id,
        "post_id": comment.post_id,
        "user_id": comment.user_id,
        "author_name": comment.author.name if comment.author else "Student",
        "parent_comment_id": comment.parent_comment_id,
        "content": comment.content,
        "is_accepted_answer": comment.is_accepted_answer,
        "vote_count": vote_count,
        "voted_by_me": voted_by_me,
        "is_owner": comment.user_id == current_user_id,
        "created_at": comment.created_at.isoformat() if comment.created_at else None,
        "updated_at": comment.updated_at.isoformat() if comment.updated_at else None,
    }


@community_bp.route("/community/posts", methods=["GET"])
@jwt_required()
def list_posts():
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    enrolled_ids = _enrolled_course_ids(user.id)
    post_type = (request.args.get("type") or "").strip().lower()
    course_id_raw = (request.args.get("course_id") or "").strip()
    mine = (request.args.get("mine") or "").strip().lower() == "true"

    try:
        page = max(1, int(request.args.get("page", 1)))
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        return jsonify({"message": "Invalid pagination parameters"}), 400

    query = CommunityPost.query.filter_by(is_deleted=False)

    if course_id_raw:
        try:
            course_id = int(course_id_raw)
        except ValueError:
            return jsonify({"message": "Invalid course_id"}), 400
        if course_id not in enrolled_ids:
            return jsonify({"message": "You must be enrolled in this course to view its discussions"}), 403
        query = query.filter(CommunityPost.course_id == course_id)
    else:
        if enrolled_ids:
            query = query.filter(
                db.or_(CommunityPost.course_id.is_(None), CommunityPost.course_id.in_(enrolled_ids))
            )
        else:
            query = query.filter(CommunityPost.course_id.is_(None))

    if post_type in VALID_POST_TYPES:
        query = query.filter(CommunityPost.post_type == post_type)

    if mine:
        query = query.filter(CommunityPost.user_id == user.id)

    pagination = query.order_by(CommunityPost.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify({
        "posts": [_post_dict(p, user.id) for p in pagination.items],
        "page": pagination.page,
        "per_page": pagination.per_page,
        "total": pagination.total,
        "has_next": pagination.has_next,
    }), 200


@community_bp.route("/community/posts", methods=["POST"])
@jwt_required()
def create_post():
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    data = request.get_json(silent=True) or {}
    title = sanitize_text(data.get("title", ""), max_length=200, allow_newlines=False)
    content = sanitize_text(data.get("content", ""), max_length=5000, allow_newlines=True)
    post_type = (data.get("post_type") or "discussion").strip().lower()
    course_id = data.get("course_id")

    if not title or not content:
        return jsonify({"message": "Title and content are required"}), 400

    if post_type not in VALID_POST_TYPES:
        return jsonify({"message": "Invalid post type"}), 400

    if course_id is not None and str(course_id).strip() != "":
        try:
            course_id = int(course_id)
        except (TypeError, ValueError):
            return jsonify({"message": "Invalid course_id"}), 400
        course = Course.query.get(course_id)
        if not course:
            return jsonify({"message": "Course not found"}), 404
        if not _is_actively_enrolled(user.id, course_id):
            return jsonify({"message": "You must be actively enrolled in this course to post"}), 403
    else:
        course_id = None

    post = CommunityPost(
        user_id=user.id,
        course_id=course_id,
        title=title,
        content=content,
        post_type=post_type,
    )
    db.session.add(post)
    db.session.commit()

    return jsonify({"message": "Post created", "post": _post_dict(post, user.id)}), 201


@community_bp.route("/community/posts/<int:post_id>", methods=["GET"])
@jwt_required()
def get_post(post_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    post = CommunityPost.query.filter_by(id=post_id, is_deleted=False).first()
    if not post:
        return jsonify({"message": "Post not found"}), 404

    if post.course_id and not _is_actively_enrolled(user.id, post.course_id):
        return jsonify({"message": "Access denied to this course discussion"}), 403

    return jsonify({"post": _post_dict(post, user.id)}), 200


@community_bp.route("/community/posts/<int:post_id>", methods=["PUT"])
@jwt_required()
def update_post(post_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    post = CommunityPost.query.filter_by(id=post_id, is_deleted=False).first()
    if not post:
        return jsonify({"message": "Post not found"}), 404

    if post.user_id != user.id:
        return jsonify({"message": "You can only edit your own posts"}), 403

    data = request.get_json(silent=True) or {}
    if "title" in data:
        title = sanitize_text(data.get("title", ""), max_length=200, allow_newlines=False)
        if not title:
            return jsonify({"message": "Title cannot be empty"}), 400
        post.title = title
    if "content" in data:
        content = sanitize_text(data.get("content", ""), max_length=5000, allow_newlines=True)
        if not content:
            return jsonify({"message": "Content cannot be empty"}), 400
        post.content = content

    db.session.commit()
    return jsonify({"message": "Post updated", "post": _post_dict(post, user.id)}), 200


@community_bp.route("/community/posts/<int:post_id>", methods=["DELETE"])
@jwt_required()
def delete_post(post_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    post = CommunityPost.query.filter_by(id=post_id, is_deleted=False).first()
    if not post:
        return jsonify({"message": "Post not found"}), 404

    if post.user_id != user.id:
        return jsonify({"message": "You can only delete your own posts"}), 403

    post.is_deleted = True
    db.session.commit()
    return jsonify({"message": "Post deleted"}), 200


@community_bp.route("/community/posts/<int:post_id>/like", methods=["POST"])
@jwt_required()
def toggle_like(post_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    post = CommunityPost.query.filter_by(id=post_id, is_deleted=False).first()
    if not post:
        return jsonify({"message": "Post not found"}), 404

    if post.course_id and not _is_actively_enrolled(user.id, post.course_id):
        return jsonify({"message": "Access denied"}), 403

    existing = CommunityPostLike.query.filter_by(post_id=post.id, user_id=user.id).first()
    if existing:
        db.session.delete(existing)
        liked = False
    else:
        db.session.add(CommunityPostLike(post_id=post.id, user_id=user.id))
        liked = True

    db.session.commit()
    like_count = CommunityPostLike.query.filter_by(post_id=post.id).count()
    return jsonify({"liked": liked, "like_count": like_count}), 200


@community_bp.route("/community/posts/<int:post_id>/comments", methods=["GET"])
@jwt_required()
def list_comments(post_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    post = CommunityPost.query.filter_by(id=post_id, is_deleted=False).first()
    if not post:
        return jsonify({"message": "Post not found"}), 404

    if post.course_id and not _is_actively_enrolled(user.id, post.course_id):
        return jsonify({"message": "Access denied"}), 403

    comments = (
        CommunityComment.query.filter_by(post_id=post.id, is_deleted=False)
        .order_by(CommunityComment.is_accepted_answer.desc(), CommunityComment.created_at.asc())
        .all()
    )
    return jsonify({"comments": [_comment_dict(c, user.id) for c in comments]}), 200


@community_bp.route("/community/posts/<int:post_id>/comments", methods=["POST"])
@jwt_required()
def create_comment(post_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    post = CommunityPost.query.filter_by(id=post_id, is_deleted=False).first()
    if not post:
        return jsonify({"message": "Post not found"}), 404

    if post.course_id and not _is_actively_enrolled(user.id, post.course_id):
        return jsonify({"message": "Access denied"}), 403

    data = request.get_json(silent=True) or {}
    content = sanitize_text(data.get("content", ""), max_length=3000, allow_newlines=True)
    if not content:
        return jsonify({"message": "Comment content is required"}), 400

    parent_comment_id = data.get("parent_comment_id")
    if parent_comment_id is not None and str(parent_comment_id).strip() != "":
        parent = CommunityComment.query.filter_by(
            id=int(parent_comment_id), post_id=post.id, is_deleted=False
        ).first()
        if not parent:
            return jsonify({"message": "Parent comment not found on this post"}), 404
        if parent.parent_comment_id is not None:
            return jsonify({"message": "Replies are limited to one level"}), 400
        parent_comment_id = parent.id
    else:
        parent_comment_id = None

    comment = CommunityComment(
        post_id=post.id,
        user_id=user.id,
        parent_comment_id=parent_comment_id,
        content=content,
    )
    db.session.add(comment)
    db.session.commit()

    return jsonify({"message": "Comment added", "comment": _comment_dict(comment, user.id)}), 201


@community_bp.route("/community/comments/<int:comment_id>", methods=["PUT"])
@jwt_required()
def update_comment(comment_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    comment = CommunityComment.query.filter_by(id=comment_id, is_deleted=False).first()
    if not comment:
        return jsonify({"message": "Comment not found"}), 404

    if comment.user_id != user.id:
        return jsonify({"message": "You can only edit your own comments"}), 403

    data = request.get_json(silent=True) or {}
    content = sanitize_text(data.get("content", ""), max_length=3000, allow_newlines=True)
    if not content:
        return jsonify({"message": "Comment content cannot be empty"}), 400

    comment.content = content
    db.session.commit()
    return jsonify({"message": "Comment updated", "comment": _comment_dict(comment, user.id)}), 200


@community_bp.route("/community/comments/<int:comment_id>", methods=["DELETE"])
@jwt_required()
def delete_comment(comment_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    comment = CommunityComment.query.filter_by(id=comment_id, is_deleted=False).first()
    if not comment:
        return jsonify({"message": "Comment not found"}), 404

    if comment.user_id != user.id:
        return jsonify({"message": "You can only delete your own comments"}), 403

    comment.is_deleted = True
    db.session.commit()
    return jsonify({"message": "Comment deleted"}), 200


@community_bp.route("/community/comments/<int:comment_id>/vote", methods=["POST"])
@jwt_required()
def toggle_comment_vote(comment_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    comment = CommunityComment.query.filter_by(id=comment_id, is_deleted=False).first()
    if not comment:
        return jsonify({"message": "Comment not found"}), 404

    existing = CommunityCommentVote.query.filter_by(comment_id=comment.id, user_id=user.id).first()
    if existing:
        db.session.delete(existing)
        voted = False
    else:
        db.session.add(CommunityCommentVote(comment_id=comment.id, user_id=user.id))
        voted = True

    db.session.commit()
    vote_count = CommunityCommentVote.query.filter_by(comment_id=comment.id).count()
    return jsonify({"voted": voted, "vote_count": vote_count}), 200


@community_bp.route("/community/posts/<int:post_id>/accept-answer/<int:comment_id>", methods=["POST"])
@jwt_required()
def accept_answer(post_id, comment_id):
    user = _get_student_user()
    if not user:
        return jsonify({"message": "Student access required"}), 403

    post = CommunityPost.query.filter_by(id=post_id, is_deleted=False).first()
    if not post:
        return jsonify({"message": "Post not found"}), 404

    if post.post_type != "question":
        return jsonify({"message": "Only question posts can have an accepted answer"}), 400

    if post.user_id != user.id:
        return jsonify({"message": "Only the question owner can accept an answer"}), 403

    comment = CommunityComment.query.filter_by(
        id=comment_id, post_id=post.id, is_deleted=False, parent_comment_id=None
    ).first()
    if not comment:
        return jsonify({"message": "Answer not found for this question"}), 404

    CommunityComment.query.filter_by(post_id=post.id).update({"is_accepted_answer": False})
    comment.is_accepted_answer = True
    db.session.commit()

    return jsonify({"message": "Answer accepted", "comment": _comment_dict(comment, user.id)}), 200
