from datetime import datetime, timedelta, timezone
from typing import Optional, Any
import secrets
import hashlib
import logging
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.hashing import verify_password, get_password_hash
from app.core.security import create_access_token
from app.constants.constants import AccountStatus, Gender, NotificationType
from app.models.user.user import User
from app.models.user.session import UserSession
from app.models.user.profile import UserProfile
from app.schemas.user.user import UserCreate
from app.schemas.auth.auth import TokenResponse, Token
from app.repositories.user.user_repository import UserRepository
from app.repositories.user.session_repository import SessionRepository
from app.core.exceptions import InvalidCredentials, AccountLocked
from app.core.config import settings

logger = logging.getLogger(__name__)

class AuthController:
    """MVC Controller handling Authentication and Authorization business logic."""
    def __init__(
        self,
        db: AsyncSession,
        user_repo: Optional[UserRepository] = None,
        session_repo: Optional[SessionRepository] = None
    ):
        self.db = db
        self.user_repo = user_repo or UserRepository(db)
        self.session_repo = session_repo or SessionRepository(db)

    async def register(self, user_data: UserCreate) -> TokenResponse:
        """Register a new user and return tokens (Auto-Login)"""
        if await self.user_repo.get_by_email(user_data.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        hashed_password = get_password_hash(user_data.password)
        user_data_dict = user_data.model_dump(exclude={"password", "name"})
        user_data_dict.update({
            "password_hash": hashed_password,
            "email_verified": True,
            "account_status": AccountStatus.ACTIVE
        })
        
        user = await self.user_repo.create(user_data_dict)

        from app.utils.name_utils import split_full_name
        name_parts = split_full_name(user_data.name)

        profile = UserProfile(
            user_id=user.id,
            first_name=name_parts["first_name"],
            middle_name=name_parts["middle_name"],
            last_name=name_parts["last_name"],
            gender=Gender.PREFER_NOT_TO_SAY,
            phone_number=None,
            phone_country_code="+91",
            current_city="Not Specified",
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
        self.db.add(profile)
        user.profile = profile
        await self.db.flush()

        refresh_token_raw = secrets.token_urlsafe(64)
        refresh_token_hash = hashlib.sha256(refresh_token_raw.encode()).hexdigest()
        access_token_jti = secrets.token_urlsafe(16)

        await self._enforce_session_limit(user.id)

        session = UserSession(
            user_id=user.id,
            refresh_token_hash=refresh_token_hash,
            access_token_jti=access_token_jti,
            user_agent="Auto-Login (Registration)",
            ip_address=None,
            device_name="Registration Device",
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        )
        self.db.add(session)
        await self.db.commit()

        try:
            from app.repositories.user.notification_repository import NotificationRepository
            notification_repo = NotificationRepository(self.db)
            await notification_repo.create_notification(
                user_id=user.id,
                type=NotificationType.SYSTEM,
                title="Welcome to Tripo!",
                message="Complete your traveler profile to start planning your next trip.",
                action_url="/profile-setup",
                metadata={"source": "registration"}
            )
            await self.db.commit()
        except Exception as e:
            logger.error(f"Failed to send welcome notification: {e}")

        access_token = create_access_token(
            {"sub": str(user.id), "email": user.email, "jti": access_token_jti}
        )
        
        user = await self._ensure_user_loaded(user)

        return TokenResponse(
            token=Token(
                access_token=access_token,
                refresh_token=refresh_token_raw,
                token_type="bearer"
            ),
            user=self._create_user_response(user)
        )

    async def login(self, email: str, password: str, remember_me: bool = False, user_agent: str = None, ip_address: str = None) -> TokenResponse:
        """Authenticate user and create session"""
        user = await self.user_repo.get_by_email(email)
        
        if not user:
            from app.core.exceptions import AuthException
            raise AuthException(detail="User not found")

        if not verify_password(password, user.password_hash):
            await self._handle_failed_login(user)
            from app.core.exceptions import AuthException
            raise AuthException(detail="Incorrect password entered")
            
        if not user.email_verified:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please verify your email before logging in"
            )
            
        if user.locked_until and user.locked_until > datetime.now(timezone.utc):
            raise AccountLocked()
            
        if user.deleted_at:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="ACCOUNT_SOFT_DELETED"
            )
            
        await self.user_repo.update(user.id, {
            "failed_login_attempts": 0,
            "last_login_at": datetime.now(timezone.utc),
            "last_login_ip": ip_address
        })
        
        refresh_token_raw = secrets.token_urlsafe(64)
        refresh_token_hash = hashlib.sha256(refresh_token_raw.encode()).hexdigest()
        access_token_jti = secrets.token_urlsafe(16)

        expire_days = 20 if remember_me else 1
        expires_at = datetime.now(timezone.utc) + timedelta(days=expire_days)

        from app.utils.user_agent_utils import generate_device_name
        from app.utils.geolocation_utils import get_location_from_ip
        
        device_name = generate_device_name(user_agent)
        location = await get_location_from_ip(ip_address)

        await self._enforce_session_limit(user.id)

        session = UserSession(
            user_id=user.id,
            refresh_token_hash=refresh_token_hash,
            access_token_jti=access_token_jti,
            user_agent=user_agent,
            ip_address=ip_address,
            device_name=device_name,
            country=location.get("country"),
            city=location.get("city"),
            expires_at=expires_at
        )
        self.db.add(session)
        await self.db.commit()
        
        access_token = create_access_token(
            {"sub": str(user.id), "email": user.email, "jti": access_token_jti}
        )
        
        user = await self._ensure_user_loaded(user)

        return TokenResponse(
            token=Token(
                access_token=access_token,
                refresh_token=refresh_token_raw,
                token_type="bearer"
            ),
            user=self._create_user_response(user)
        )

    async def _handle_failed_login(self, user: Optional[User]) -> None:
        if not user:
            return
            
        max_attempts = settings.MAX_LOGIN_ATTEMPTS
        lock_time = settings.ACCOUNT_LOCK_TIME_MINUTES
        
        new_attempts = user.failed_login_attempts + 1
        updates = {"failed_login_attempts": new_attempts}
        
        if new_attempts >= max_attempts:
            lock_until = datetime.now(timezone.utc) + timedelta(minutes=lock_time)
            updates.update({
                "locked_until": lock_until,
                "failed_login_attempts": 0
            })
        
        await self.user_repo.update(user.id, updates)

    async def restore_account(self, email: str, password: str, user_agent: str = None, ip_address: str = None) -> TokenResponse:
        user = await self.user_repo.get_by_email(email)
        
        if not user:
            from app.core.exceptions import AuthException
            raise AuthException(detail="User not found")

        if not verify_password(password, user.password_hash):
            from app.core.exceptions import AuthException
            raise AuthException(detail="Incorrect password")
            
        if not user.deleted_at:
            from app.core.exceptions import AuthException
            raise AuthException(detail="Account is not deleted")

        user.deleted_at = None
        user.is_active = True
        user.account_status = AccountStatus.ACTIVE
        
        refresh_token_raw = secrets.token_urlsafe(64)
        refresh_token_hash = hashlib.sha256(refresh_token_raw.encode()).hexdigest()
        access_token_jti = secrets.token_urlsafe(16)
        
        expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

        from app.utils.user_agent_utils import generate_device_name
        from app.utils.geolocation_utils import get_location_from_ip
        device_name = generate_device_name(user_agent)
        location = await get_location_from_ip(ip_address)

        await self._enforce_session_limit(user.id)

        session = UserSession(
            user_id=user.id,
            refresh_token_hash=refresh_token_hash,
            access_token_jti=access_token_jti,
            user_agent=user_agent,
            ip_address=ip_address,
            device_name=device_name,
            country=location.get("country"),
            city=location.get("city"),
            expires_at=expires_at
        )
        self.db.add(session)
        await self.db.commit()
        
        access_token = create_access_token(
            {"sub": str(user.id), "email": user.email, "jti": access_token_jti}
        )
        
        user = await self._ensure_user_loaded(user)
        return TokenResponse(
            token=Token(
                access_token=access_token,
                refresh_token=refresh_token_raw,
                token_type="bearer"
            ),
            user=self._create_user_response(user)
        )

    async def verify_email(self, token: str) -> bool:
        user = await self.user_repo.get_by_verification_token(token)
        if not user:
            return False

        if user.email_verified:
            return True

        await self.user_repo.update(user.id, {
            "email_verified": True,
            "account_status": AccountStatus.ACTIVE,
            "email_verification_token": None,
            "email_verification_token_expires_at": None
        })

        return True

    async def refresh_token(self, refresh_token: str) -> TokenResponse:
        def hash_token(token: str) -> str:
            return hashlib.sha256(token.encode()).hexdigest()

        incoming_token_hash = hash_token(refresh_token)
        session = await self.session_repo.get_by_refresh_token(incoming_token_hash)
        
        if not session or session.revoked_at or session.expires_at < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token"
            )
            
        user = await self.user_repo.get_by_id(session.user_id)
        if not user or (not user.is_active and not user.deleted_at):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or inactive"
            )
            
        new_refresh_token_raw = secrets.token_urlsafe(64)
        new_refresh_token_hash = hash_token(new_refresh_token_raw)
        new_access_token_jti = secrets.token_urlsafe(16)
        
        session.refresh_token_hash = new_refresh_token_hash
        session.access_token_jti = new_access_token_jti
        session.last_activity_at = datetime.now(timezone.utc)
        session.expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        
        self.db.add(session)
        await self.db.commit()
        
        access_token = create_access_token(
            {"sub": str(user.id), "email": user.email, "jti": new_access_token_jti}
        )
        
        user = await self._ensure_user_loaded(user)

        return TokenResponse(
            token=Token(
                access_token=access_token,
                refresh_token=new_refresh_token_raw,
                token_type="bearer"
            ),
            user=self._create_user_response(user)
        )

    async def logout(self, refresh_token: str) -> None:
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        session = await self.session_repo.get_by_refresh_token(token_hash)
        if session:
            session.revoked_at = datetime.now(timezone.utc)
            await self.db.commit()

    async def _ensure_user_loaded(self, user: User) -> User:
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload
        
        stmt = select(User).options(selectinload(User.profile)).where(User.id == user.id)
        result = await self.db.execute(stmt)
        return result.scalar_one()

    def _create_user_response(self, user: User) -> Any:
        from app.schemas.user.user import UserResponse
        
        name = "Unknown"
        if user.profile:
            parts = [user.profile.first_name, user.profile.middle_name, user.profile.last_name]
            name = " ".join([p for p in parts if p]).strip() or "Unknown"
        elif user.name:
             name = user.name

        return UserResponse(
            id=user.id,
            email=user.email,
            name=name,
            email_verified=user.email_verified,
            account_status=user.account_status.name if hasattr(user.account_status, 'name') else str(user.account_status),
            is_active=user.is_active,
            role=user.role.name if hasattr(user.role, 'name') else str(user.role),
            subscription_plan=None,
            profile_completeness=0, 
            two_factor_enabled=user.two_factor_enabled,
            last_login_ip=str(user.last_login_ip) if user.last_login_ip else None,
            created_at=user.created_at,
            updated_at=user.updated_at
        )

    async def _enforce_session_limit(self, user_id: UUID) -> None:
        from sqlalchemy import select, and_
        max_sessions = settings.MAX_SESSIONS_PER_USER
        
        query = (
            select(UserSession)
            .where(
                and_(
                    UserSession.user_id == user_id,
                    UserSession.revoked_at.is_(None),
                    UserSession.expires_at > datetime.now(timezone.utc)
                )
            )
            .order_by(UserSession.last_activity_at.asc())
        )
        
        result = await self.db.execute(query)
        active_sessions = result.scalars().all()
        
        if len(active_sessions) >= max_sessions:
            num_to_revoke = len(active_sessions) - max_sessions + 1
            for i in range(num_to_revoke):
                oldest = active_sessions[i]
                oldest.revoke(reason=f"Automatically logged out: session limit of {max_sessions} reached.")
                self.db.add(oldest)
            await self.db.flush()

# Alias for service compatibility
AuthService = AuthController
