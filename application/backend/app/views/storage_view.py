import uuid
import mimetypes
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from fastapi.responses import Response
from app.core.security import get_current_user
from app.models.user.user import User
from app.services.storage.storage_service import storage_service
from app.core.config import settings

router = APIRouter(prefix="/storage", tags=["Storage"])

@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """
    Upload an image or audio message to Cloudflare R2 bucket.
    Returns the URL to access/view the uploaded file.
    """
    try:
        content = await file.read()
        file_extension = mimetypes.guess_extension(file.content_type) or ""
        
        # Standardize extensions for common types if guess fails
        if not file_extension:
            if "audio" in file.content_type:
                file_extension = ".webm"
            elif "image" in file.content_type:
                file_extension = ".png"
        
        # Generate a secure unique key
        unique_id = uuid.uuid4()
        file_key = f"uploads/{current_user.id}/{unique_id}{file_extension}"
        
        # Upload using the storage service
        storage_service.upload_file(
            file_content=content,
            file_key=file_key,
            content_type=file.content_type
        )
        
        # Build access URL
        if settings.R2_PUBLIC_URL:
            # If public R2 URL/domain is configured, use it
            public_url = f"{settings.R2_PUBLIC_URL.rstrip('/')}/{file_key}"
        else:
            # Otherwise, use the server's own endpoint as a secure proxy
            public_url = f"/api/v1/storage/view/{file_key}"
            
        return {
            "file_key": file_key,
            "url": public_url,
            "content_type": file.content_type
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to upload file to storage: {str(e)}"
        )

@router.get("/view/{file_key:path}")
async def view_file(file_key: str):
    """
    View or download a file from R2 bucket.
    Acts as a secure proxy if the R2 bucket is private.
    """
    try:
        # Check existence first
        if not storage_service.file_exists(file_key):
            raise HTTPException(status_code=404, detail="File not found")
            
        # Download file content
        content = storage_service.download_file(file_key)
        
        # Guess mimetype
        content_type, _ = mimetypes.guess_type(file_key)
        if not content_type:
            if file_key.endswith(".webm"):
                content_type = "audio/webm"
            elif file_key.endswith(".mp4"):
                content_type = "audio/mp4"
            else:
                content_type = "application/octet-stream"
                
        return Response(content=content, media_type=content_type)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error accessing file storage: {str(e)}"
        )
