"""Quiz scoring/history, PDF report, and admin access control."""
from conftest import register


def _answer_all_correctly(app, client, headers):
    """Fetch questions, look up correct options in the test DB, submit."""
    from app.extensions import db
    from app.models import QuizQuestion

    questions = client.get("/api/quiz/questions", headers=headers).get_json()
    assert isinstance(questions, list) and questions
    answers = []
    with app.app_context():
        for item in questions:
            question = db.session.get(QuizQuestion, item["id"])
            correct = next(o for o in question.options if o.is_correct)
            answers.append({"question_id": item["id"], "option_id": correct.id})
    return questions, client.post("/api/quiz/submit", headers=headers,
                                  json={"answers": answers})


def test_quiz_questions_hide_answers(client, auth_headers):
    questions = client.get("/api/quiz/questions", headers=auth_headers).get_json()
    assert len(questions) == 10
    for question in questions:
        assert set(question) == {"id", "question", "category", "options"}
        for option in question["options"]:
            assert set(option) == {"id", "text"}  # no is_correct leak


def test_quiz_seed_has_30_questions(app, client, admin_headers):
    data = client.get("/api/admin/quiz/questions", headers=admin_headers).get_json()
    assert data["total"] >= 30
    categories = {q["category"] for q in data["questions"]}
    assert len(categories) >= 10
    for question in data["questions"]:
        assert sum(1 for o in question["options"] if o["is_correct"]) == 1


def test_quiz_submit_score_and_history(app, client, auth_headers):
    _questions, response = _answer_all_correctly(app, client, auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data["score"] == data["total"] == 10
    assert data["percentage"] == 100.0
    assert data["feedback"]
    assert all(r["correct"] and r["explanation"] for r in data["results"])

    history = client.get("/api/quiz/history", headers=auth_headers).get_json()
    assert len(history["history"]) == 1
    assert history["ranking"]
    assert history["ranking"][0]["best_percentage"] == 100.0
    assert history["ranking"][0]["attempts"] == 1


def test_quiz_submit_wrong_answers(app, client, auth_headers):
    from app.extensions import db
    from app.models import QuizQuestion

    questions = client.get("/api/quiz/questions?limit=5", headers=auth_headers).get_json()
    answers = []
    with app.app_context():
        for item in questions:
            question = db.session.get(QuizQuestion, item["id"])
            wrong = next(o for o in question.options if not o.is_correct)
            answers.append({"question_id": item["id"], "option_id": wrong.id})
    data = client.post("/api/quiz/submit", headers=auth_headers,
                       json={"answers": answers}).get_json()
    assert data["score"] == 0
    assert data["percentage"] == 0.0
    assert all(not r["correct"] for r in data["results"])


def test_report_summary_and_pdf_download(client, auth_headers):
    client.post("/api/url/analyze", headers=auth_headers,
                json={"url": "https://example.com"})
    summary = client.get("/api/reports", headers=auth_headers)
    assert summary.status_code == 200
    data = summary.get_json()
    for key in ("user", "generated_at", "total_checks", "url_summary",
                "file_hashes", "quiz_results", "recent_activities"):
        assert key in data, key
    assert data["url_summary"]["total"] == 1

    pdf = client.get("/api/reports/download", headers=auth_headers)
    assert pdf.status_code == 200
    assert pdf.mimetype == "application/pdf"
    assert pdf.data.startswith(b"%PDF")
    assert "attachment" in pdf.headers.get("Content-Disposition", "")


def test_admin_forbidden_for_regular_user(client, auth_headers):
    for path in ("/api/admin/dashboard", "/api/admin/users",
                 "/api/admin/activities", "/api/admin/quiz/questions"):
        response = client.get(path, headers=auth_headers)
        assert response.status_code == 403, path
        assert "error" in response.get_json()


def test_admin_access_and_user_management(client, admin_headers):
    register(client)  # a regular user for the admin to manage
    dashboard = client.get("/api/admin/dashboard", headers=admin_headers)
    assert dashboard.status_code == 200
    data = dashboard.get_json()
    assert data["total_users"] == 2
    assert data["active_users"] == 2
    for key in ("total_checks", "total_url_analyses", "total_quiz_attempts",
                "activity_chart", "tool_usage"):
        assert key in data, key

    users = client.get("/api/admin/users?search=abdul",
                       headers=admin_headers).get_json()["users"]
    assert len(users) == 1 and users[0]["email"] == "abdul@example.com"
    user_id = users[0]["id"]

    # Deactivate -> login blocked; reactivate -> login works again.
    updated = client.put(f"/api/admin/users/{user_id}", headers=admin_headers,
                         json={"is_active": False})
    assert updated.status_code == 200
    blocked = client.post("/api/auth/login", json={
        "email": "abdul@example.com", "password": "StrongPass1!"})
    assert blocked.status_code == 403
    client.put(f"/api/admin/users/{user_id}", headers=admin_headers,
               json={"is_active": True})

    # Admin cannot demote/deactivate/delete themselves.
    me = client.get("/api/auth/me", headers=admin_headers).get_json()["user"]
    assert client.put(f"/api/admin/users/{me['id']}", headers=admin_headers,
                      json={"role": "user"}).status_code == 400
    assert client.put(f"/api/admin/users/{me['id']}", headers=admin_headers,
                      json={"is_active": False}).status_code == 400
    assert client.delete(f"/api/admin/users/{me['id']}",
                         headers=admin_headers).status_code == 400

    deleted = client.delete(f"/api/admin/users/{user_id}", headers=admin_headers)
    assert deleted.status_code == 200
    remaining = client.get("/api/admin/users", headers=admin_headers).get_json()
    assert remaining["total"] == 1


def test_admin_quiz_question_crud(client, admin_headers):
    payload = {
        "question": "What should you do with an unexpected attachment?",
        "category": "Malware",
        "explanation": "Unexpected attachments are a top malware delivery method.",
        "options": [
            {"text": "Open it immediately", "is_correct": False},
            {"text": "Verify with the sender through another channel first", "is_correct": True},
            {"text": "Forward it to everyone", "is_correct": False},
            {"text": "Rename and open it", "is_correct": False},
        ],
    }
    created = client.post("/api/admin/quiz/questions", headers=admin_headers, json=payload)
    assert created.status_code == 201
    question_id = created.get_json()["question"]["id"]

    # Exactly one correct option is enforced.
    bad = dict(payload, question="Another question entirely?",
               options=[{"text": "A", "is_correct": True},
                        {"text": "B", "is_correct": True}])
    assert client.post("/api/admin/quiz/questions", headers=admin_headers,
                       json=bad).status_code == 400

    payload["category"] = "Safe Internet"
    updated = client.put(f"/api/admin/quiz/questions/{question_id}",
                         headers=admin_headers, json=payload)
    assert updated.status_code == 200
    assert updated.get_json()["question"]["category"] == "Safe Internet"

    assert client.delete(f"/api/admin/quiz/questions/{question_id}",
                         headers=admin_headers).status_code == 200
    assert client.delete(f"/api/admin/quiz/questions/{question_id}",
                         headers=admin_headers).status_code == 404


def test_activities_are_own_records_only(client, auth_headers):
    client.post("/api/ip/check", headers=auth_headers, json={"ip": "8.8.8.8"})
    other = register(client, email="other@example.com")
    other_headers = {"Authorization": f"Bearer {other.get_json()['token']}"}
    mine = client.get("/api/activities", headers=auth_headers).get_json()
    theirs = client.get("/api/activities", headers=other_headers).get_json()
    assert mine["total"] == 1
    assert theirs["total"] == 0
    searched = client.get("/api/activities?tool=IP", headers=auth_headers).get_json()
    assert searched["total"] == 1
