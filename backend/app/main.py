import logging

from fastapi import FastAPI, HTTPException, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import iterate_in_threadpool
from .db import connect, disconnect
from .repositories import ClientRepository, SlotRepository, BookingRepository
from .models import Client, Booking
from pydantic import BaseModel
from typing import List, Optional

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
logger = logging.getLogger('cooking')
logger.setLevel(logging.DEBUG)

app = FastAPI(title="Cooking Backend")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware('http')
async def log_requests(request: Request, call_next):
    logger.info('HTTP request %s %s', request.method, request.url)
    logger.debug('Request headers: %s', dict(request.headers))
    body = await request.body()
    if body:
        try:
            body_text = body.decode('utf-8')
        except Exception:
            body_text = repr(body)
        logger.debug('Request body: %s', body_text)

    response = await call_next(request)

    response_body = b''
    if hasattr(response, 'body_iterator'):
        async for chunk in response.body_iterator:
            response_body += chunk
        response.body_iterator = iterate_in_threadpool(iter([response_body]))

    logger.info('HTTP response %s %s', response.status_code, request.url)
    logger.debug('Response headers: %s', dict(response.headers))
    if response_body:
        try:
            response_text = response_body.decode('utf-8')
        except Exception:
            response_text = repr(response_body)
        logger.debug('Response body: %s', response_text)

    return response


@app.on_event("startup")
async def startup():
    await connect()


@app.on_event("shutdown")
async def shutdown():
    await disconnect()


class AuthIn(BaseModel):
    phone: str
    name: str = ""


@app.post('/auth', response_model=Client)
async def auth(payload: AuthIn):
    client = await ClientRepository.get_by_phone(payload.phone)
    if client:
        return client
    created = await ClientRepository.create(payload.phone, payload.name or payload.phone)
    return created


@app.get('/slots')
async def list_slots():
    rows = await SlotRepository.list_active()
    return rows


class BookingIn(BaseModel):
    client_id: str
    slot_id: str
    equipment_choice: str
    allergies: str = None


@app.post('/bookings')
async def create_booking(payload: BookingIn):
    try:
        booking = await BookingRepository.create(payload.client_id, payload.slot_id, payload.equipment_choice, payload.allergies)
        return booking
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get('/bookings')
async def list_bookings(client_id: Optional[str] = Query(None)):
    if not client_id:
        raise HTTPException(status_code=400, detail='client_id is required')
    bookings = await BookingRepository.list_by_client(client_id)
    return bookings


@app.get('/health')
async def health():
    return {"status": "ok"}


# Profile endpoints
class ProfileUpdate(BaseModel):
    name: str


@app.get('/profile/{client_id}', response_model=Client)
async def get_profile(client_id: str):
    client = await ClientRepository.get_by_id(client_id)
    if not client:
        raise HTTPException(status_code=404, detail='Client not found')
    return client


@app.put('/profile/{client_id}', response_model=Client)
async def update_profile(client_id: str, payload: ProfileUpdate):
    client = await ClientRepository.update(client_id, payload.name)
    if not client:
        raise HTTPException(status_code=404, detail='Client not found')
    return client


@app.post('/bookings/{booking_id}/cancel', response_model=Booking)
async def cancel_booking(booking_id: str, payload: BaseModel = None):
    reason = None
    try:
        cancelled = await BookingRepository.cancel(booking_id, reason)
        return cancelled
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
