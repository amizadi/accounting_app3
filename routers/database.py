from fastapi import APIRouter, HTTPException
from database import get_database, initialize_database
from database_manager import db_manager
import os
import sqlite3
import json
import hashlib
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class DatabaseConfig(BaseModel):
    type: str
    host: Optional[str] = None
    port: Optional[int] = None
    database: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    path: Optional[str] = None

@router.get("/status")
async def get_database_status():
    """Check database status"""
    try:
        # Check both in-memory and SQLite database status
        db = get_database()
        
        # SQLite database status
        sqlite_exists = db_manager.database_exists()
        sqlite_initialized = db_manager.is_database_initialized()
        sqlite_connected = db_manager.connection is not None
        
        # In-memory database status
        memory_initialized = len(db.users) > 0
        
        # Overall status
        fully_initialized = sqlite_initialized and memory_initialized
        
        return {
            "connected": sqlite_connected or True,  # In-memory is always "connected"
            "exists": sqlite_exists,
            "initialized": fully_initialized,
            "status": "ready" if fully_initialized else "needs_setup",
            "sqlite_info": {
                "exists": sqlite_exists,
                "initialized": sqlite_initialized,
                "connected": sqlite_connected
            },
            "memory_info": {
                "initialized": memory_initialized,
                "users_count": len(db.users)
            }
        }
    except Exception as e:
        return {
            "connected": False,
            "exists": False,
            "initialized": False,
            "status": "error",
            "error": str(e)
        }

@router.post("/create")
async def create_database():
    """Create database file"""
    try:
        db_file = "accounting.db"
        if not os.path.exists(db_file):
            conn = sqlite3.connect(db_file)
            conn.close()

        return {"message": "Database created successfully", "success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create database: {str(e)}")

@router.post("/initialize")
async def initialize_db():
    """Initialize database with default data"""
    try:
        # Initialize in-memory database
        initialize_database()
        
        # Initialize SQLite database
        sqlite_success = db_manager.initialize_database_completely()
        
        if sqlite_success:
            return {"message": "Database initialized successfully", "success": True}
        else:
            return {"message": "In-memory database initialized, SQLite initialization had issues", "success": True}
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to initialize database: {str(e)}")

@router.post("/create-admin")
async def create_default_admin():
    """Create default admin user if not exists"""
    try:
        db = get_database()
        # Check if admin already exists
        admin_exists = any(user.username == "admin" for user in db.users.values())
        
        if not admin_exists:
            # This would be handled by initialize_database
            initialize_database()
            return {"message": "Admin user created", "success": True}
        else:
            return {"message": "Admin user already exists", "success": True}
    except Exception as e:
        print(f"Error in create-admin: {str(e)}")
        return {"message": f"Error: {str(e)}", "success": False}

@router.get("/info")
async def get_database_info():
    """Get detailed database information"""
    try:
        info = db_manager.get_database_info()
        return info
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get database info: {str(e)}")

@router.post("/backup")
async def backup_database(backup_name: Optional[str] = None):
    """Create database backup"""
    try:
        success = db_manager.backup_database(backup_name)
        if success:
            return {"message": "Database backup created successfully", "success": True}
        else:
            return {"message": "Database backup failed", "success": False}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to backup database: {str(e)}")

@router.get("/config")
async def get_database_config():
    """Get database configuration"""
    try:
        return db_manager.config
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get database config: {str(e)}")

@router.post("/config")
async def update_database_config(config: dict):
    """Update database configuration"""
    try:
        db_manager.config.update(config)
        db_manager.save_config()
        return {"message": "Database configuration updated successfully", "success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update database config: {str(e)}")

        # Check if admin already exists
        admin_exists = any(user.username == "admin" for user in db.users.values())
        
        if not admin_exists:
            # This would be handled by initialize_database
            initialize_database()
            return {"message": "Admin user created", "success": True}
        else:
            return {"message": "Admin user already exists", "success": True}
    except Exception as e:
        print(f"Error in create-admin: {str(e)}")
        return {"message": f"Error: {str(e)}", "success": False}

@router.get("/tables")
async def get_database_tables():
    """Get list of database tables"""
    try:
        db = get_database()
        tables = {
            "users": len(db.users),
            "inventory": len(db.inventory),
            "sales": len(db.sales),
            "purchases": len(db.purchases),
            "payroll": len(db.payroll),
            "employees": len(db.employees),
            "accounts": len(db.accounts)
        }
        return {"tables": tables, "success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get tables: {str(e)}")