from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from typing import List
import os
import uuid
import shutil
from pathlib import Path
from auth import get_current_user_id

router = APIRouter(prefix="/api/files", tags=["files"])

# Create uploads directory
UPLOAD_DIR = Path("/app/uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

# Maximum file size (10MB)
MAX_FILE_SIZE = 10 * 1024 * 1024

# Allowed file extensions
ALLOWED_EXTENSIONS = {
    '.pdf', '.doc', '.docx', '.txt', '.rtf',  # Documents
    '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp',  # Images
    '.zip', '.rar', '.7z',  # Archives
    '.xls', '.xlsx', '.csv',  # Spreadsheets
    '.ppt', '.pptx',  # Presentations
    '.mp3', '.wav', '.mp4', '.avi', '.mov'  # Media files
}

def is_allowed_file(filename: str) -> bool:
    """Check if file extension is allowed."""
    return Path(filename).suffix.lower() in ALLOWED_EXTENSIONS

def get_safe_filename(filename: str) -> str:
    """Generate a safe filename with UUID prefix."""
    file_ext = Path(filename).suffix.lower()
    safe_name = f"{uuid.uuid4().hex}_{filename}"
    return safe_name

@router.post("/upload")
async def upload_files(
    files: List[UploadFile] = File(...),
    user_id: str = Depends(get_current_user_id)
):
    """Upload one or more files."""
    
    if len(files) > 10:
        raise HTTPException(status_code=400, detail="Too many files (max 10)")
    
    uploaded_files = []
    
    for file in files:
        # Check file size
        file_content = await file.read()
        if len(file_content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400, 
                detail=f"File {file.filename} is too large (max 10MB)"
            )
        
        # Check file extension
        if not is_allowed_file(file.filename):
            raise HTTPException(
                status_code=400, 
                detail=f"File type not allowed: {file.filename}"
            )
        
        # Generate safe filename
        safe_filename = get_safe_filename(file.filename)
        file_path = UPLOAD_DIR / safe_filename
        
        # Save file
        with open(file_path, "wb") as buffer:
            buffer.write(file_content)
        
        uploaded_files.append({
            "original_name": file.filename,
            "filename": safe_filename,
            "size": len(file_content),
            "content_type": file.content_type
        })
    
    return {
        "message": f"{len(uploaded_files)} file(s) uploaded successfully",
        "files": uploaded_files
    }

@router.get("/download/{filename}")
async def download_file(
    filename: str,
    user_id: str = Depends(get_current_user_id)
):
    """Download a file."""
    
    file_path = UPLOAD_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    # Extract original filename (remove UUID prefix)
    original_name = "_".join(filename.split("_")[1:]) if "_" in filename else filename
    
    return FileResponse(
        path=file_path,
        filename=original_name,
        media_type='application/octet-stream'
    )

@router.delete("/delete/{filename}")
async def delete_file(
    filename: str,
    user_id: str = Depends(get_current_user_id)
):
    """Delete a file."""
    
    file_path = UPLOAD_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        os.remove(file_path)
        return {"message": "File deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to delete file")

@router.get("/info/{filename}")
async def get_file_info(
    filename: str,
    user_id: str = Depends(get_current_user_id)
):
    """Get information about a file."""
    
    file_path = UPLOAD_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    stat = file_path.stat()
    original_name = "_".join(filename.split("_")[1:]) if "_" in filename else filename
    
    return {
        "filename": filename,
        "original_name": original_name,
        "size": stat.st_size,
        "created_at": stat.st_ctime,
        "modified_at": stat.st_mtime
    }