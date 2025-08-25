
from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from datetime import datetime, date
from models import Document, DocumentCreate, DocumentType, User
from database import get_database
from routers.auth import get_current_active_user

router = APIRouter()

@router.get("/", response_model=List[Document])
async def get_documents(
    document_type: Optional[DocumentType] = Query(None, description="نوع سند"),
    date_from: Optional[date] = Query(None, description="از تاریخ"),
    date_to: Optional[date] = Query(None, description="تا تاریخ"),
    include_notes: bool = Query(False, description="شامل اسناد یادداشت"),
    current_user: User = Depends(get_current_active_user)
):
    """دریافت لیست اسناد با فیلترهای مختلف"""
    db = get_database()
    documents = list(db.documents.values())
    
    # فیلتر بر اساس نوع سند
    if document_type:
        documents = [doc for doc in documents if doc.document_type == document_type]
    
    # فیلتر تاریخ
    if date_from:
        documents = [doc for doc in documents if doc.document_date >= date_from]
    
    if date_to:
        documents = [doc for doc in documents if doc.document_date <= date_to]
    
    # حذف اسناد یادداشت اگر درخواست نشده
    if not include_notes:
        documents = [doc for doc in documents if doc.document_type != DocumentType.NOTE]
    
    return documents

@router.post("/", response_model=Document)
async def create_document(
    document: DocumentCreate,
    current_user: User = Depends(get_current_active_user)
):
    """ایجاد سند حسابداری جدید"""
    db = get_database()
    
    # بررسی تعادل بدهکار و بستانکار
    total_debit = sum(item.debit for item in document.items)
    total_credit = sum(item.credit for item in document.items)
    
    if abs(total_debit - total_credit) > 0.01:  # اختلاف کمتر از 1 ریال قابل قبول
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="مجموع بدهکار و بستانکار برابر نیست"
        )
    
    # بررسی وجود حساب‌ها
    for item in document.items:
        if item.account_id not in db.accounts:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"حساب با شناسه {item.account_id} یافت نشد"
            )
    
    document_id = db.get_next_document_id()
    
    # ایجاد آیتم‌های سند با نام حساب‌ها
    document_items = []
    for idx, item in enumerate(document.items):
        account = db.accounts[item.account_id]
        document_items.append({
            "id": idx + 1,
            "document_id": document_id,
            "account_id": item.account_id,
            "account_name": account.name,
            "debit": item.debit,
            "credit": item.credit,
            "description": item.description
        })
    
    new_document = Document(
        id=document_id,
        document_number=document.document_number,
        document_date=document.document_date,
        document_type=document.document_type,
        status="draft",
        total_debit=total_debit,
        total_credit=total_credit,
        description=document.description,
        items=document_items,
        created_by=current_user.id,
        created_at=datetime.now()
    )
    
    db.documents[document_id] = new_document
    return new_document

@router.get("/{document_id}", response_model=Document)
async def get_document(
    document_id: int,
    current_user: User = Depends(get_current_active_user)
):
    """دریافت اطلاعات یک سند"""
    db = get_database()
    document = db.documents.get(document_id)
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="سند یافت نشد"
        )
    
    return document

@router.put("/{document_id}/status")
async def update_document_status(
    document_id: int,
    status: str = Query(..., description="وضعیت جدید سند"),
    current_user: User = Depends(get_current_active_user)
):
    """تغییر وضعیت سند"""
    db = get_database()
    document = db.documents.get(document_id)
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="سند یافت نشد"
        )
    
    # بررسی مجوز تغییر وضعیت
    if status == "permanent" and current_user.role not in ["manager", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط مدیران می‌توانند سند را دائم کنند"
        )
    
    if document.document_type == DocumentType.PERMANENT and current_user.role not in ["admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط کاربر ارشد می‌تواند سند دائم را ویرایش کند"
        )
    
    document.status = status
    return {"message": f"وضعیت سند به {status} تغییر یافت"}

@router.delete("/{document_id}")
async def delete_document(
    document_id: int,
    current_user: User = Depends(get_current_active_user)
):
    """حذف سند"""
    db = get_database()
    document = db.documents.get(document_id)
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="سند یافت نشد"
        )
    
    # بررسی مجوز حذف
    if document.document_type == DocumentType.PERMANENT and current_user.role not in ["admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط کاربر ارشد می‌تواند سند دائم را حذف کند"
        )
    
    del db.documents[document_id]
    return {"message": "سند با موفقیت حذف شد"}

@router.get("/suggest/number")
async def suggest_document_number(
    document_type: DocumentType = Query(..., description="نوع سند"),
    current_user: User = Depends(get_current_active_user)
):
    """پیشنهاد شماره سند بعدی"""
    db = get_database()
    
    # پیدا کردن آخرین شماره سند از همین نوع
    same_type_docs = [
        doc for doc in db.documents.values() 
        if doc.document_type == document_type
    ]
    
    if not same_type_docs:
        next_number = 1
    else:
        # استخراج شماره از آخرین سند
        last_doc = max(same_type_docs, key=lambda x: x.id)
        try:
            last_number = int(last_doc.document_number.split('-')[-1])
            next_number = last_number + 1
        except (ValueError, IndexError):
            next_number = len(same_type_docs) + 1
    
    # تولید شماره پیشنهادی
    prefix_map = {
        DocumentType.NOTE: "یادداشت",
        DocumentType.TEMPORARY: "موقت", 
        DocumentType.PERMANENT: "دائم"
    }
    
    suggested_number = f"{prefix_map[document_type]}-{next_number:04d}"
    
    return {"suggested_number": suggested_number}
