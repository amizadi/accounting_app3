
from fastapi import APIRouter
from database import get_database

router = APIRouter()

@router.get("/stats")
async def get_dashboard_stats():
    """Get dashboard statistics"""
    try:
        db = get_database()
        
        stats = {
            "total_users": len(db.users),
            "total_inventory": len(db.inventory),
            "total_sales": len(db.sales),
            "total_purchases": len(db.purchases),
            "total_employees": len(db.employees),
            "total_accounts": len(db.accounts)
        }
        
        return {"stats": stats, "success": True}
    except Exception as e:
        return {"stats": {}, "success": False, "error": str(e)}

@router.get("/recent-activity")
async def get_recent_activity():
    """Get recent activity"""
    try:
        # Return sample activity data
        activities = [
            {"type": "sale", "description": "فروش جدید ثبت شد", "time": "2 دقیقه پیش"},
            {"type": "inventory", "description": "موجودی کالا به‌روزرسانی شد", "time": "5 دقیقه پیش"},
            {"type": "user", "description": "کاربر جدید اضافه شد", "time": "10 دقیقه پیش"}
        ]
        
        return {"activities": activities, "success": True}
    except Exception as e:
        return {"activities": [], "success": False, "error": str(e)}
