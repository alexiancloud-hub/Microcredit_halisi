from __future__ import annotations

from fastapi import APIRouter, Depends, Header
from fastapi.responses import Response

from ..db import get_conn
from ..errors import AppError
from ..halisi.base import HalisiClient
from ..halisi.factory import get_halisi_client
from ..schemas import ChatIn, CreditIn, FaceLoginIn, RegisterIn, VerifyFaceIn
from ..services import assistant, credits, loan, users

router = APIRouter(prefix="/api/v1")


def current_user(authorization: str | None = Header(default=None)) -> dict:
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
    with get_conn() as conn:
        row = users.user_from_token(conn, token)
        return users.user_public(row)


# ---------- Authentification & biométrie ----------
@router.post("/auth/register", status_code=201)
def register(body: RegisterIn, client: HalisiClient = Depends(get_halisi_client)):
    with get_conn() as conn:
        user, token = users.register(
            conn,
            client,
            full_name=body.full_name,
            birth_date=body.birth_date,
            phone=body.phone,
            address=body.address,
            selfie_b64=body.selfie_base64,
            consent=body.consent,
        )
    return {"token": token, "user": user}


@router.post("/auth/login-face")
def login_face(body: FaceLoginIn, client: HalisiClient = Depends(get_halisi_client)):
    with get_conn() as conn:
        user, token = users.login_face(conn, client, phone=body.phone, selfie_b64=body.selfie_base64)
    return {"token": token, "user": user}


@router.post("/auth/verify-face")
def verify_face(
    body: VerifyFaceIn,
    user: dict = Depends(current_user),
    client: HalisiClient = Depends(get_halisi_client),
):
    with get_conn() as conn:
        return users.verify_face_for_user(conn, client, user["id"], selfie_b64=body.selfie_base64)


@router.get("/users/me")
def me(user: dict = Depends(current_user)):
    return user


@router.get("/users/me/avatar")
def avatar(user: dict = Depends(current_user)):
    with get_conn() as conn:
        row = conn.execute("SELECT avatar FROM users WHERE id = ?", (user["id"],)).fetchone()
    if row is None or not row["avatar"]:
        raise AppError(404, "not_found", "Aucune photo.")
    data = bytes(row["avatar"])
    media = "image/png" if data.startswith(b"\x89PNG") else "image/jpeg"
    return Response(content=data, media_type=media, headers={"Cache-Control": "private, max-age=3600"})


# ---------- Crédits (Small Business Growth, USD) ----------
@router.get("/credits/questions")
def list_questions():
    return {
        "loan_type": loan.LOAN_TYPE,
        "currency": loan.CURRENCY,
        "questions": [
            {
                "id": q.id,
                "section": q.section,
                "label_fr": q.label_fr,
                "options": [{"label_fr": o.label_fr, "value_en": o.value_en} for o in q.options],
            }
            for q in loan.QUESTIONS
        ],
    }


@router.post("/credits", status_code=201)
def create_credit(
    body: CreditIn,
    user: dict = Depends(current_user),
    client: HalisiClient = Depends(get_halisi_client),
):
    with get_conn() as conn:
        return credits.create_request(
            conn,
            client,
            user["id"],
            currency=body.currency,
            loan_amount=body.loan_amount,
            annual_income=body.annual_income,
            answers=body.answers,
            verification_token=body.verification_token,
        )


@router.get("/credits")
def list_credits(user: dict = Depends(current_user)):
    with get_conn() as conn:
        return {"items": credits.list_requests(conn, user["id"])}


@router.get("/credits/{request_id}")
def get_credit(request_id: str, user: dict = Depends(current_user)):
    with get_conn() as conn:
        return credits.get_request(conn, user["id"], request_id)


# ---------- Assistant (ouvert aux invités) ----------
@router.post("/chat")
def chat(body: ChatIn):
    message = (body.message or "").strip()
    if not message:
        raise AppError(422, "empty_message", "Écrivez votre question.")
    if len(message) > 600:
        raise AppError(422, "message_too_long", "Votre message est trop long (600 caractères maximum).")
    return assistant.reply(message)
