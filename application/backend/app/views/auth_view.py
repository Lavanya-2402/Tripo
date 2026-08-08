from typing import Optional
from fastapi import APIRouter, Depends, Request, Response, status, Query, Cookie, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_session
from app.schemas.user.user import UserCreate
from app.schemas.auth.auth import TokenResponse, LoginRequest
from app.controllers.auth_controller import AuthController

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(
    user_data: UserCreate,
    response: Response,
    db: AsyncSession = Depends(get_session)
):
    """Register a new user account."""
    controller = AuthController(db)
    token_response = await controller.register(user_data)
    
    # Set cookies
    response.set_cookie(
        key="access_token",
        value=f"Bearer {token_response.token.access_token}",
        httponly=True,
        max_age=1728000,
        samesite="lax"
    )
    response.set_cookie(
        key="refresh_token",
        value=token_response.token.refresh_token,
        httponly=True,
        max_age=1728000,
        samesite="lax"
    )
    return token_response

@router.post("/login", response_model=TokenResponse)
async def login(
    login_data: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_session)
):
    """Authenticate user with email and password."""
    controller = AuthController(db)
    user_agent = request.headers.get("user-agent")
    ip_address = request.client.host if request.client else None
    
    token_response = await controller.login(
        email=login_data.email,
        password=login_data.password,
        remember_me=login_data.remember_me,
        user_agent=user_agent,
        ip_address=ip_address
    )
    
    # Set both access_token and refresh_token cookies
    cookie_max_age = 86400 if not login_data.remember_me else 1728000
    response.set_cookie(
        key="access_token",
        value=f"Bearer {token_response.token.access_token}",
        httponly=True,
        max_age=cookie_max_age,
        samesite="lax"
    )
    response.set_cookie(
        key="refresh_token",
        value=token_response.token.refresh_token,
        httponly=True,
        max_age=cookie_max_age,
        samesite="lax"
    )
    return token_response

@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(
    response: Response,
    refresh_token: Optional[str] = Query(None, description="Refresh token string"),
    refresh_token_cookie: Optional[str] = Cookie(None, alias="refresh_token"),
    db: AsyncSession = Depends(get_session)
):
    """Obtain a new access token using a refresh token."""
    token_to_use = refresh_token or refresh_token_cookie
    if not token_to_use:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token is missing"
        )
        
    controller = AuthController(db)
    token_response = await controller.refresh_token(token_to_use)
    
    # Set both access_token and refresh_token cookies in response
    response.set_cookie(
        key="access_token",
        value=f"Bearer {token_response.token.access_token}",
        httponly=True,
        max_age=1728000,
        samesite="lax"
    )
    response.set_cookie(
        key="refresh_token",
        value=token_response.token.refresh_token,
        httponly=True,
        max_age=1728000,
        samesite="lax"
    )
    return token_response

@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    response: Response,
    refresh_token: Optional[str] = Query(None, description="Refresh token string"),
    refresh_token_cookie: Optional[str] = Cookie(None, alias="refresh_token"),
    db: AsyncSession = Depends(get_session)
):
    """Revoke user session."""
    token_to_use = refresh_token or refresh_token_cookie
    if token_to_use:
        controller = AuthController(db)
        await controller.logout(token_to_use)
        
    # Clear both cookies
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@router.get("/verify-email")
async def verify_email(
    token: str = Query(...),
    db: AsyncSession = Depends(get_session)
):
    """Verify email token."""
    controller = AuthController(db)
    success = await controller.verify_email(token)
    return {"success": success, "message": "Email verified successfully" if success else "Invalid token"}

@router.post("/restore-account", response_model=TokenResponse)
async def restore_account(
    login_data: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_session)
):
    """Restore a soft-deleted account."""
    controller = AuthController(db)
    user_agent = request.headers.get("user-agent")
    ip_address = request.client.host if request.client else None
    token_response = await controller.restore_account(
        email=login_data.email,
        password=login_data.password,
        user_agent=user_agent,
        ip_address=ip_address
    )
    
    # Set cookies
    response.set_cookie(
        key="access_token",
        value=f"Bearer {token_response.token.access_token}",
        httponly=True,
        max_age=1728000,
        samesite="lax"
    )
    response.set_cookie(
        key="refresh_token",
        value=token_response.token.refresh_token,
        httponly=True,
        max_age=1728000,
        samesite="lax"
    )
    return token_response
