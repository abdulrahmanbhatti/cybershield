"""Quiz: randomised questions, submission/scoring, history + ranking."""
import random

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy import func

from ..extensions import db
from ..models import QuizOption, QuizQuestion, QuizResult, User
from ..services import activity_service as act
from ..utils.validation import current_user, error, json_body

quiz_bp = Blueprint("quiz", __name__)
DEFAULT_QUESTION_COUNT = 10


@quiz_bp.get("/questions")
@jwt_required()
def questions():
    try:
        limit = int(request.args.get("limit", DEFAULT_QUESTION_COUNT))
    except (TypeError, ValueError):
        limit = DEFAULT_QUESTION_COUNT
    limit = max(1, min(limit, 50))
    active = QuizQuestion.query.filter_by(is_active=True).all()
    random.shuffle(active)
    selected = active[:limit]
    result = []
    for question in selected:
        item = question.to_public_dict()  # no correct flags, no explanation
        random.shuffle(item["options"])
        result.append(item)
    return jsonify(result)


@quiz_bp.post("/submit")
@jwt_required()
def submit():
    user = current_user()
    data = json_body() or {}
    answers = data.get("answers")
    if not isinstance(answers, list) or not answers:
        return error("Answers are required.")
    if len(answers) > 100:
        return error("Too many answers.")

    results = []
    score = 0
    seen = set()
    for answer in answers:
        if not isinstance(answer, dict):
            return error("Each answer must include question_id and option_id.")
        question_id, option_id = answer.get("question_id"), answer.get("option_id")
        if not isinstance(question_id, int) or not isinstance(option_id, int):
            return error("Each answer must include numeric question_id and option_id.")
        if question_id in seen:
            return error("Duplicate answers for the same question are not allowed.")
        seen.add(question_id)
        question = db.session.get(QuizQuestion, question_id)
        if question is None:
            return error(f"Question {question_id} was not found.", 400)
        chosen = db.session.get(QuizOption, option_id)
        if chosen is None or chosen.question_id != question.id:
            return error("An answer option does not belong to its question.", 400)
        correct_option = next((o for o in question.options if o.is_correct), None)
        is_correct = bool(chosen.is_correct)
        if is_correct:
            score += 1
        results.append({
            "question_id": question.id,
            "correct": is_correct,
            "correct_option_id": correct_option.id if correct_option else None,
            "explanation": question.explanation,
        })

    total = len(results)
    percentage = round(score / total * 100, 2) if total else 0.0
    db.session.add(QuizResult(user_id=user.id, score=score, total=total,
                              percentage=percentage))
    db.session.commit()
    act.record_activity(user.id, "Quiz completed", act.TOOL_QUIZ,
                        f"Scored {score}/{total} ({percentage:.0f}%)")
    if percentage >= 80:
        feedback = "Excellent! You have strong cybersecurity awareness."
    elif percentage >= 60:
        feedback = "Good effort. Review the explanations to fill the gaps."
    elif percentage >= 40:
        feedback = "Fair. Re-read the explanations and try again."
    else:
        feedback = "Keep learning: review each explanation and retake the quiz."
    return jsonify({"score": score, "total": total, "percentage": percentage,
                    "feedback": feedback, "results": results})


@quiz_bp.get("/history")
@jwt_required()
def history():
    user = current_user()
    own = (QuizResult.query.filter_by(user_id=user.id)
           .order_by(QuizResult.created_at.desc(), QuizResult.id.desc()).all())
    # Ranking: top 10 users by their best percentage.
    rows = (db.session.query(User.full_name,
                             func.max(QuizResult.percentage).label("best"),
                             func.count(QuizResult.id).label("attempts"))
            .join(QuizResult, QuizResult.user_id == User.id)
            .group_by(User.id, User.full_name)
            .order_by(func.max(QuizResult.percentage).desc(),
                      func.count(QuizResult.id).desc())
            .limit(10).all())
    return jsonify({
        "history": [r.to_dict() for r in own],
        "ranking": [{"full_name": name, "best_percentage": best, "attempts": attempts}
                    for name, best, attempts in rows],
    })
