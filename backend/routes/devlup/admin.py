from fastapi import APIRouter, Depends,HTTPException
from dependencies.auth import admin_required
from database import user_collection
from bson import ObjectId 
router = APIRouter(prefix="/admin", tags=["Admin"])

@router.get("/dashboard")
def dashboard(user = Depends(admin_required)):
    return {"message": "Welcome Admin"}
