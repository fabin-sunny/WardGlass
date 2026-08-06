from fastapi import APIRouter, Depends, Header, HTTPException
import os
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from wardglass_api.models.db import User
from wardglass_api.db.session import get_db
from pydantic import BaseModel
import logging

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger(__name__)

class AuthRequest(BaseModel):
    github_id: str
    username: str
    avatar_url: str = None

@router.post("/sync")
async def sync_user(request: AuthRequest, x_backend_secret: str = Header(...), session: AsyncSession = Depends(get_db)):
    expected_secret = os.environ.get("BACKEND_SECRET", "dev_secret")
    if x_backend_secret != expected_secret:
        raise HTTPException(status_code=403, detail="Forbidden")
        
    result = await session.execute(select(User).filter(User.github_id == request.github_id))
    user = result.scalars().first()
    
    if not user:
        user = User(
            github_id=request.github_id,
            username=request.username,
            avatar_url=request.avatar_url
        )
        session.add(user)
    else:
        user.username = request.username
        user.avatar_url = request.avatar_url
        
    await session.commit()
    return {"status": "ok", "user_id": user.id}
