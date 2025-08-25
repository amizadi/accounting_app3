
from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from datetime import datetime
from models import Account, AccountCreate, User
from database import get_database
from routers.auth import get_current_active_user

router = APIRouter()

@router.get("/", response_model=List[Account])
async def get_accounts(
    search: Optional[str] = Query(None, description="جستجو در نام یا کد حساب"),
    parent_id: Optional[int] = Query(None, description="فیلتر بر اساس حساب والد"),
    current_user: User = Depends(get_current_active_user)
):
    """دریافت لیست حساب‌ها با امکان جستجو"""
    db = get_database()
    accounts = list(db.accounts.values())
    
    # فیلتر بر اساس حساب والد
    if parent_id is not None:
        accounts = [acc for acc in accounts if acc.parent_id == parent_id]
    
    # جستجوی هوشمند
    if search:
        search_lower = search.lower()
        accounts = [
            acc for acc in accounts 
            if search_lower in acc.name.lower() or search_lower in acc.code.lower()
        ]
    
    return accounts

@router.post("/", response_model=Account)
async def create_account(
    account: AccountCreate,
    current_user: User = Depends(get_current_active_user)
):
    """ایجاد حساب جدید"""
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط مدیران می‌توانند حساب جدید ایجاد کنند"
        )
    
    db = get_database()
    
    # بررسی تکراری نبودن کد حساب
    for existing_account in db.accounts.values():
        if existing_account.code == account.code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="کد حساب تکراری است"
            )
    
    # محاسبه سطح حساب
    level = 1
    if account.parent_id:
        parent_account = db.accounts.get(account.parent_id)
        if parent_account:
            level = parent_account.level + 1
    
    account_id = db.get_next_account_id()
    now = datetime.now()
    
    new_account = Account(
        id=account_id,
        code=account.code,
        name=account.name,
        parent_id=account.parent_id,
        account_type=account.account_type,
        level=level,
        is_active=account.is_active,
        created_at=now,
        updated_at=now
    )
    
    db.accounts[account_id] = new_account
    return new_account

@router.get("/search", response_model=List[Account])
async def search_accounts_autocomplete(
    q: str = Query(..., description="عبارت جستجو"),
    limit: int = Query(10, description="تعداد نتایج"),
    current_user: User = Depends(get_current_active_user)
):
    """جستجوی هوشمند برای Auto-complete"""
    db = get_database()
    accounts = list(db.accounts.values())
    
    search_lower = q.lower()
    matching_accounts = []
    
    for account in accounts:
        if account.is_active and (
            search_lower in account.name.lower() or 
            search_lower in account.code.lower()
        ):
            matching_accounts.append(account)
    
    return matching_accounts[:limit]

@router.get("/{account_id}", response_model=Account)
async def get_account(
    account_id: int,
    current_user: User = Depends(get_current_active_user)
):
    """دریافت اطلاعات یک حساب"""
    db = get_database()
    account = db.accounts.get(account_id)
    
    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="حساب یافت نشد"
        )
    
    return account

@router.put("/{account_id}", response_model=Account)
async def update_account(
    account_id: int,
    account_update: AccountCreate,
    current_user: User = Depends(get_current_active_user)
):
    """به‌روزرسانی حساب"""
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط مدیران می‌توانند حساب‌ها را ویرایش کنند"
        )
    
    db = get_database()
    existing_account = db.accounts.get(account_id)
    
    if not existing_account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="حساب یافت نشد"
        )
    
    # بررسی تکراری نبودن کد حساب
    for other_account in db.accounts.values():
        if other_account.id != account_id and other_account.code == account_update.code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="کد حساب تکراری است"
            )
    
    # محاسبه سطح حساب
    level = 1
    if account_update.parent_id:
        parent_account = db.accounts.get(account_update.parent_id)
        if parent_account:
            level = parent_account.level + 1
    
    updated_account = Account(
        id=account_id,
        code=account_update.code,
        name=account_update.name,
        parent_id=account_update.parent_id,
        account_type=account_update.account_type,
        level=level,
        is_active=account_update.is_active,
        created_at=existing_account.created_at,
        updated_at=datetime.now()
    )
    
    db.accounts[account_id] = updated_account
    return updated_account

@router.delete("/{account_id}")
async def delete_account(
    account_id: int,
    current_user: User = Depends(get_current_active_user)
):
    """حذف حساب"""
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط مدیران می‌توانند حساب‌ها را حذف کنند"
        )
    
    db = get_database()
    if account_id not in db.accounts:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="حساب یافت نشد"
        )
    
    del db.accounts[account_id]
    return {"message": "حساب با موفقیت حذف شد"}
