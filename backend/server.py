from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Annotated, Literal

import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict, BeforeValidator

# --------------------- ENV ---------------------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ.get("JWT_SECRET", "dev-secret-change-me-please-32bytes-min-xxxxxxxx")
JWT_ALGORITHM = "HS256"
FRONTEND_URL = os.environ.get("FRONTEND_URL", "*")

# --------------------- DB ---------------------
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# --------------------- APP ---------------------
app = FastAPI(title="Parcelize API")
api = APIRouter(prefix="/api")

cors_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("parcelize")


# --------------------- HELPERS ---------------------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


def mask_id(num: str) -> str:
    if not num:
        return ""
    s = str(num)
    if len(s) <= 4:
        return "***"
    return s[:3] + "*" * (len(s) - 3)


# --------------------- AUTH DEPENDENCY ---------------------
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Non authentifié")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="Utilisateur introuvable")
        user.pop("password_hash", None)
        user.pop("_id", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expirée")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token invalide")


# --------------------- MODELS ---------------------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str
    country: str
    phone: Optional[str] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: EmailStr
    name: str
    country: str
    phone: Optional[str] = None
    rating_avg: float = 0.0
    rating_count: int = 0
    created_at: str


class TripIn(BaseModel):
    from_country: str
    to_country: str
    departure_date: str
    arrival_date: str
    weight_kg: float = Field(gt=0)
    price_per_kg: float = Field(ge=0)
    notes: Optional[str] = None


class TripOut(TripIn):
    model_config = ConfigDict(extra="ignore")
    id: str
    traveler_id: str
    traveler_name: str
    traveler_country: str
    traveler_rating_avg: float = 0.0
    traveler_rating_count: int = 0
    weight_available_kg: float
    status: str
    created_at: str


class ParcelIn(BaseModel):
    trip_id: str
    type: Literal["documents", "vetements", "electronique", "nourriture", "autres"]
    weight_kg: float = Field(gt=0)
    photo_b64: str
    photo_blurred: bool = False
    description: Optional[str] = ""
    # recipient
    recipient_name: str
    recipient_phone: str
    recipient_id_number: str
    # sender identity
    sender_id_doc_type: Literal["passport", "cni", "titre_sejour"]
    sender_id_number: str
    consent_identity: bool
    consent_legal: bool


class PaymentIn(BaseModel):
    method: Literal["card", "orange_money", "mtn_money", "wave"]
    # mock card fields - not stored
    card_number: Optional[str] = None
    card_exp: Optional[str] = None
    card_cvc: Optional[str] = None
    phone_number: Optional[str] = None


class MessageIn(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


class RatingIn(BaseModel):
    stars: int = Field(ge=1, le=5)
    comment: Optional[str] = ""


# --------------------- STARTUP ---------------------
@app.on_event("startup")
async def startup_event():
    await db.users.create_index("email", unique=True)
    await db.trips.create_index([("from_country", 1), ("to_country", 1)])
    await db.parcels.create_index("trip_id")
    await db.parcels.create_index("sender_id")
    await db.messages.create_index("parcel_id")

    # Seed demo accounts
    demos = [
        {"email": "voyageur@demo.com", "password": "demo1234", "name": "Awa Diop", "country": "SN", "phone": "+221770000001"},
        {"email": "expediteur@demo.com", "password": "demo1234", "name": "Jean Martin", "country": "FR", "phone": "+33600000001"},
    ]
    for d in demos:
        existing = await db.users.find_one({"email": d["email"]})
        if not existing:
            await db.users.insert_one({
                "id": new_id(),
                "email": d["email"],
                "password_hash": hash_password(d["password"]),
                "name": d["name"],
                "country": d["country"],
                "phone": d["phone"],
                "rating_avg": 0.0,
                "rating_count": 0,
                "created_at": now_iso(),
            })
    logger.info("Startup complete")


@app.on_event("shutdown")
async def shutdown_event():
    client.close()


# --------------------- AUTH ROUTES ---------------------
def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=60 * 60 * 24 * 7,
        path="/",
    )


@api.post("/auth/register", response_model=UserOut)
async def register(body: RegisterIn, response: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Cet email est déjà utilisé")
    user_doc = {
        "id": new_id(),
        "email": email,
        "password_hash": hash_password(body.password),
        "name": body.name,
        "country": body.country,
        "phone": body.phone,
        "rating_avg": 0.0,
        "rating_count": 0,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user_doc)
    token = create_access_token(user_doc["id"], email)
    set_auth_cookie(response, token)
    user_doc.pop("password_hash")
    user_doc.pop("_id", None)
    return user_doc


@api.post("/auth/login", response_model=UserOut)
async def login(body: LoginIn, response: Response):
    email = body.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    token = create_access_token(user["id"], email)
    set_auth_cookie(response, token)
    user.pop("password_hash")
    user.pop("_id", None)
    return user


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return user


# --------------------- TRIPS ---------------------
def _trip_doc_to_out(t: dict, traveler: Optional[dict] = None) -> dict:
    t.pop("_id", None)
    if traveler:
        t["traveler_name"] = traveler.get("name", "")
        t["traveler_country"] = traveler.get("country", "")
        t["traveler_rating_avg"] = traveler.get("rating_avg", 0.0)
        t["traveler_rating_count"] = traveler.get("rating_count", 0)
    return t


@api.post("/trips", response_model=TripOut)
async def create_trip(body: TripIn, user: dict = Depends(get_current_user)):
    doc = {
        "id": new_id(),
        "traveler_id": user["id"],
        "traveler_name": user["name"],
        "traveler_country": user["country"],
        "traveler_rating_avg": user.get("rating_avg", 0.0),
        "traveler_rating_count": user.get("rating_count", 0),
        "from_country": body.from_country,
        "to_country": body.to_country,
        "departure_date": body.departure_date,
        "arrival_date": body.arrival_date,
        "weight_kg": body.weight_kg,
        "weight_available_kg": body.weight_kg,
        "price_per_kg": body.price_per_kg,
        "notes": body.notes or "",
        "status": "open",
        "created_at": now_iso(),
    }
    await db.trips.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.get("/trips", response_model=List[TripOut])
async def list_trips(
    from_country: Optional[str] = None,
    to_country: Optional[str] = None,
):
    query = {"status": "open", "weight_available_kg": {"$gt": 0}}
    if from_country:
        query["from_country"] = from_country
    if to_country:
        query["to_country"] = to_country
    cursor = db.trips.find(query).sort("departure_date", 1)
    out = []
    async for t in cursor:
        t.pop("_id", None)
        out.append(t)
    return out


@api.get("/trips/mine", response_model=List[TripOut])
async def my_trips(user: dict = Depends(get_current_user)):
    cursor = db.trips.find({"traveler_id": user["id"]}).sort("created_at", -1)
    out = []
    async for t in cursor:
        t.pop("_id", None)
        out.append(t)
    return out


@api.get("/trips/{trip_id}", response_model=TripOut)
async def get_trip(trip_id: str):
    t = await db.trips.find_one({"id": trip_id})
    if not t:
        raise HTTPException(status_code=404, detail="Voyage introuvable")
    t.pop("_id", None)
    return t


# --------------------- PARCELS / MISSIONS ---------------------
def _sanitize_parcel(p: dict, viewer_id: str) -> dict:
    p.pop("_id", None)
    is_owner = viewer_id == p.get("sender_id") or viewer_id == p.get("traveler_id")
    # Always mask identity numbers in returned payload (we only show full to backend/audit)
    p["sender_id_number_masked"] = mask_id(p.get("sender_id_number", ""))
    p["recipient_id_number_masked"] = mask_id(p.get("recipient_id_number", ""))
    p.pop("sender_id_number", None)
    p.pop("recipient_id_number", None)
    # mask phone for non-owners
    if not is_owner:
        ph = p.get("recipient_phone", "")
        p["recipient_phone"] = (ph[:4] + " ** ** ** " + ph[-2:]) if len(ph) > 6 else "***"
    return p


@api.post("/parcels")
async def create_parcel(body: ParcelIn, user: dict = Depends(get_current_user)):
    if not body.consent_identity or not body.consent_legal:
        raise HTTPException(status_code=400, detail="Vous devez accepter les conditions d'identité et légales")
    trip = await db.trips.find_one({"id": body.trip_id})
    if not trip:
        raise HTTPException(status_code=404, detail="Voyage introuvable")
    if trip["traveler_id"] == user["id"]:
        raise HTTPException(status_code=400, detail="Vous ne pouvez pas envoyer un colis sur votre propre voyage")
    if trip.get("weight_available_kg", 0) < body.weight_kg:
        raise HTTPException(status_code=400, detail="Capacité insuffisante sur ce voyage")

    subtotal = round(body.weight_kg * trip["price_per_kg"], 2)
    service_fee = round(max(5.0, subtotal * 0.05), 2)
    total = round(subtotal + service_fee, 2)

    doc = {
        "id": new_id(),
        "trip_id": body.trip_id,
        "sender_id": user["id"],
        "sender_name": user["name"],
        "traveler_id": trip["traveler_id"],
        "traveler_name": trip["traveler_name"],
        "from_country": trip["from_country"],
        "to_country": trip["to_country"],
        "type": body.type,
        "weight_kg": body.weight_kg,
        "photo_b64": body.photo_b64,
        "photo_blurred": body.photo_blurred,
        "description": body.description or "",
        "recipient_name": body.recipient_name,
        "recipient_phone": body.recipient_phone,
        "recipient_id_number": body.recipient_id_number,
        "sender_id_doc_type": body.sender_id_doc_type,
        "sender_id_number": body.sender_id_number,
        "price_per_kg": trip["price_per_kg"],
        "subtotal": subtotal,
        "service_fee": service_fee,
        "total": total,
        "currency": "EUR",
        "status": "pending_payment",  # pending_payment -> paid -> accepted -> in_transit -> delivered -> completed
        "payment_status": "unpaid",   # unpaid -> held (escrow) -> released
        "payment_method": None,
        "payment_intent_id": None,
        "created_at": now_iso(),
        "delivered_at": None,
        "confirmed_at": None,
        "rating": None,
    }
    await db.parcels.insert_one(doc)
    # reserve capacity
    await db.trips.update_one(
        {"id": body.trip_id},
        {"$inc": {"weight_available_kg": -body.weight_kg}},
    )
    return _sanitize_parcel(doc, user["id"])


@api.get("/parcels/mine")
async def my_parcels(user: dict = Depends(get_current_user)):
    cursor = db.parcels.find({"sender_id": user["id"]}).sort("created_at", -1)
    return [_sanitize_parcel(p, user["id"]) async for p in cursor]


@api.get("/parcels/incoming")
async def incoming_parcels(user: dict = Depends(get_current_user)):
    cursor = db.parcels.find({"traveler_id": user["id"]}).sort("created_at", -1)
    return [_sanitize_parcel(p, user["id"]) async for p in cursor]


@api.get("/parcels/{parcel_id}")
async def get_parcel(parcel_id: str, user: dict = Depends(get_current_user)):
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if user["id"] not in (p["sender_id"], p["traveler_id"]):
        raise HTTPException(status_code=403, detail="Accès refusé")
    return _sanitize_parcel(p, user["id"])


@api.post("/parcels/{parcel_id}/pay")
async def pay_parcel(parcel_id: str, body: PaymentIn, user: dict = Depends(get_current_user)):
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if p["sender_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Seul l'expéditeur peut payer")
    if p["status"] != "pending_payment":
        raise HTTPException(status_code=400, detail="Ce colis ne peut pas être payé à ce stade")
    intent_id = "pi_mock_" + secrets.token_hex(8)
    await db.parcels.update_one(
        {"id": parcel_id},
        {"$set": {
            "status": "paid",
            "payment_status": "held",
            "payment_method": body.method,
            "payment_intent_id": intent_id,
            "paid_at": now_iso(),
        }},
    )
    return {"ok": True, "payment_intent_id": intent_id, "status": "paid", "payment_status": "held"}


@api.post("/parcels/{parcel_id}/accept")
async def accept_parcel(parcel_id: str, user: dict = Depends(get_current_user)):
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if p["traveler_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Seul le voyageur peut accepter")
    if p["status"] != "paid":
        raise HTTPException(status_code=400, detail="Le paiement doit être effectué d'abord")
    await db.parcels.update_one({"id": parcel_id}, {"$set": {"status": "accepted"}})
    return {"ok": True, "status": "accepted"}


@api.post("/parcels/{parcel_id}/pickup")
async def pickup_parcel(parcel_id: str, user: dict = Depends(get_current_user)):
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if p["traveler_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Action réservée au voyageur")
    if p["status"] != "accepted":
        raise HTTPException(status_code=400, detail="Le colis doit être accepté")
    await db.parcels.update_one({"id": parcel_id}, {"$set": {"status": "in_transit"}})
    return {"ok": True, "status": "in_transit"}


@api.post("/parcels/{parcel_id}/deliver")
async def deliver_parcel(parcel_id: str, user: dict = Depends(get_current_user)):
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if p["traveler_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Action réservée au voyageur")
    if p["status"] not in ("accepted", "in_transit"):
        raise HTTPException(status_code=400, detail="Le colis n'est pas en cours d'acheminement")
    await db.parcels.update_one(
        {"id": parcel_id},
        {"$set": {"status": "delivered", "delivered_at": now_iso()}},
    )
    return {"ok": True, "status": "delivered"}


@api.post("/parcels/{parcel_id}/confirm-delivery")
async def confirm_delivery(parcel_id: str, user: dict = Depends(get_current_user)):
    """Sender confirms receipt by recipient -> releases payment to traveler."""
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if p["sender_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Seul l'expéditeur peut confirmer la livraison")
    if p["status"] != "delivered":
        raise HTTPException(status_code=400, detail="Le voyageur doit d'abord marquer le colis comme livré")
    await db.parcels.update_one(
        {"id": parcel_id},
        {"$set": {"status": "completed", "payment_status": "released", "confirmed_at": now_iso()}},
    )
    return {"ok": True, "status": "completed", "payment_status": "released"}


@api.post("/parcels/{parcel_id}/rate")
async def rate_parcel(parcel_id: str, body: RatingIn, user: dict = Depends(get_current_user)):
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if user["id"] != p["sender_id"]:
        raise HTTPException(status_code=403, detail="Seul l'expéditeur peut noter")
    if p["status"] != "completed":
        raise HTTPException(status_code=400, detail="La mission doit être terminée")
    if p.get("rating"):
        raise HTTPException(status_code=400, detail="Déjà noté")

    rating_doc = {"stars": body.stars, "comment": body.comment or "", "at": now_iso()}
    await db.parcels.update_one({"id": parcel_id}, {"$set": {"rating": rating_doc}})
    # update traveler aggregate
    traveler = await db.users.find_one({"id": p["traveler_id"]})
    if traveler:
        cnt = traveler.get("rating_count", 0)
        avg = traveler.get("rating_avg", 0.0)
        new_cnt = cnt + 1
        new_avg = round((avg * cnt + body.stars) / new_cnt, 2)
        await db.users.update_one(
            {"id": p["traveler_id"]},
            {"$set": {"rating_avg": new_avg, "rating_count": new_cnt}},
        )
    return {"ok": True, "rating": rating_doc}


# --------------------- MESSAGES ---------------------
@api.get("/parcels/{parcel_id}/messages")
async def list_messages(parcel_id: str, user: dict = Depends(get_current_user)):
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if user["id"] not in (p["sender_id"], p["traveler_id"]):
        raise HTTPException(status_code=403, detail="Accès refusé")
    cursor = db.messages.find({"parcel_id": parcel_id}).sort("created_at", 1)
    out = []
    async for m in cursor:
        m.pop("_id", None)
        out.append(m)
    return out


@api.post("/parcels/{parcel_id}/messages")
async def send_message(parcel_id: str, body: MessageIn, user: dict = Depends(get_current_user)):
    p = await db.parcels.find_one({"id": parcel_id})
    if not p:
        raise HTTPException(status_code=404, detail="Colis introuvable")
    if user["id"] not in (p["sender_id"], p["traveler_id"]):
        raise HTTPException(status_code=403, detail="Accès refusé")
    doc = {
        "id": new_id(),
        "parcel_id": parcel_id,
        "sender_id": user["id"],
        "sender_name": user["name"],
        "content": body.content,
        "created_at": now_iso(),
    }
    await db.messages.insert_one(doc)
    doc.pop("_id", None)
    return doc


# --------------------- HEALTH ---------------------
@api.get("/")
async def root():
    return {"service": "Parcelize", "ok": True}


app.include_router(api)
