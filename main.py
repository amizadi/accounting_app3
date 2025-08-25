
from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
import uvicorn
from contextlib import asynccontextmanager
from pydantic import BaseModel
from typing import Optional

# Import routers
from routers import auth, database, reports, inventory, sales, purchases, payroll, users, dashboard
from database import (
    create_database_connection, 
    initialize_database, 
    is_database_connected, 
    get_database_config
)

class DatabaseConnectionRequest(BaseModel):
    host: str
    port: int = 5432
    database: str = "postgres"
    username: str
    password: str
    connection_string: Optional[str] = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    try:
        # Try to connect with existing config if available
        config = get_database_config()
        if config.get("password"):  # Only try if password is set
            if create_database_connection():
                initialize_database()
                print("✅ Database initialized successfully")
            else:
                print("❌ Database connection failed - will require manual setup")
        else:
            print("⚠️ Database configuration incomplete - requires setup")
    except Exception as e:
        print(f"❌ Startup error: {e}")
    yield
    # Shutdown
    pass

app = FastAPI(title="Management Software", lifespan=lifespan)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection endpoints
@app.post("/api/database/connect")
async def connect_database(request: DatabaseConnectionRequest):
    """Connect to database with provided credentials"""
    try:
        config = {
            "host": request.host,
            "port": request.port,
            "database": request.database,
            "username": request.username,
            "password": request.password
        }
        
        if request.connection_string:
            config["connection_string"] = request.connection_string
        
        if create_database_connection(config):
            # Initialize database after successful connection
            if initialize_database():
                return {
                    "success": True,
                    "message": "اتصال با موفقیت انجام شد و دیتابیس راه‌اندازی شد"
                }
            else:
                return {
                    "success": True,
                    "message": "اتصال موفق بود ولی در راه‌اندازی دیتابیس مشکلی پیش آمد"
                }
        else:
            raise HTTPException(
                status_code=400,
                detail="اتصال به دیتابیس ناموفق بود. لطفاً اطلاعات را بررسی کنید"
            )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"خطا در اتصال به دیتابیس: {str(e)}"
        )

@app.get("/api/database/connection-status")
async def get_connection_status():
    """Check if database is connected"""
    connected = is_database_connected()
    config = get_database_config()
    
    return {
        "connected": connected,
        "config": {
            "host": config.get("host", ""),
            "port": config.get("port", 5432),
            "database": config.get("database", ""),
            "username": config.get("username", "")
            # Don't return password for security
        } if connected else None
    }

@app.get("/api/system/info")
async def get_system_info():
    """Get system information for UI display"""
    import socket
    from datetime import datetime
    
    config = get_database_config()
    
    return {
        "current_time": datetime.now().isoformat(),
        "database_host": config.get("host", "Not connected") if is_database_connected() else "Not connected",
        "server_host": socket.gethostname(),
        "connected": is_database_connected()
    }

# Include routers only if database is connected
def include_routers_if_connected():
    if is_database_connected():
        app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
        app.include_router(database.router, prefix="/api/database", tags=["database"])
        app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
        app.include_router(reports.router, prefix="/api/reports", tags=["reports"])
        app.include_router(inventory.router, prefix="/api/inventory", tags=["inventory"])
        app.include_router(sales.router, prefix="/api/sales", tags=["sales"])
        app.include_router(purchases.router, prefix="/api/purchases", tags=["purchases"])
        app.include_router(payroll.router, prefix="/api/payroll", tags=["payroll"])
        app.include_router(users.router, prefix="/api/users", tags=["users"])

# Dynamic router inclusion
@app.middleware("http")
async def check_database_connection(request: Request, call_next):
    # Skip database check for connection endpoints
    if request.url.path.startswith("/api/database/connect") or \
       request.url.path.startswith("/api/database/connection-status") or \
       request.url.path.startswith("/api/system/info") or \
       request.url.path.startswith("/static") or \
       request.url.path == "/":
        response = await call_next(request)
        return response
    
    # For API endpoints, check if database is connected
    if request.url.path.startswith("/api/") and not is_database_connected():
        return HTTPException(
            status_code=503,
            detail="Database not connected. Please configure database connection first."
        )
    
    response = await call_next(request)
    return response

# Include routers
include_routers_if_connected()

# Serve static files
app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=5000)
