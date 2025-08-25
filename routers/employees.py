
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from datetime import datetime, date
from models import (Employee, EmployeeCreate, Attendance, AttendanceCreate, 
                   EmployeeDecree, EmployeeDecreeCreate, User)
from database import get_database
from routers.auth import get_current_active_user

router = APIRouter()

@router.get("/", response_model=List[Employee])
async def get_employees(current_user: User = Depends(get_current_active_user)):
    """دریافت لیست تمام پرسنل"""
    db = get_database()
    return list(db.employees.values())

@router.post("/", response_model=Employee)
async def create_employee(
    employee: EmployeeCreate,
    current_user: User = Depends(get_current_active_user)
):
    """ایجاد پرسنل جدید"""
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط مدیران می‌توانند پرسنل جدید ایجاد کنند"
        )
    
    db = get_database()
    
    # بررسی تکراری نبودن کد پرسنلی
    for existing_employee in db.employees.values():
        if existing_employee.code == employee.code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="کد پرسنلی تکراری است"
            )
    
    employee_id = db.get_next_employee_id()
    now = datetime.now()
    
    new_employee = Employee(
        id=employee_id,
        code=employee.code,
        first_name=employee.first_name,
        last_name=employee.last_name,
        position=employee.position,
        hire_date=employee.hire_date,
        base_salary=employee.base_salary,
        status=employee.status,
        created_at=now,
        updated_at=now
    )
    
    db.employees[employee_id] = new_employee
    return new_employee

@router.get("/{employee_id}", response_model=Employee)
async def get_employee(
    employee_id: int,
    current_user: User = Depends(get_current_active_user)
):
    """دریافت اطلاعات یک پرسنل"""
    db = get_database()
    employee = db.employees.get(employee_id)
    
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="پرسنل یافت نشد"
        )
    
    return employee

@router.put("/{employee_id}", response_model=Employee)
async def update_employee(
    employee_id: int,
    employee_update: EmployeeCreate,
    current_user: User = Depends(get_current_active_user)
):
    """به‌روزرسانی اطلاعات پرسنل"""
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط مدیران می‌توانند اطلاعات پرسنل را ویرایش کنند"
        )
    
    db = get_database()
    existing_employee = db.employees.get(employee_id)
    
    if not existing_employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="پرسنل یافت نشد"
        )
    
    updated_employee = Employee(
        id=employee_id,
        code=employee_update.code,
        first_name=employee_update.first_name,
        last_name=employee_update.last_name,
        position=employee_update.position,
        hire_date=employee_update.hire_date,
        base_salary=employee_update.base_salary,
        status=employee_update.status,
        created_at=existing_employee.created_at,
        updated_at=datetime.now()
    )
    
    db.employees[employee_id] = updated_employee
    return updated_employee

# مدیریت حضور و غیاب
@router.get("/{employee_id}/attendance", response_model=List[Attendance])
async def get_employee_attendance(
    employee_id: int,
    current_user: User = Depends(get_current_active_user)
):
    """دریافت سوابق حضور و غیاب پرسنل"""
    db = get_database()
    attendance_records = []
    
    for attendance in db.attendance.values():
        if attendance.employee_id == employee_id:
            attendance_records.append(attendance)
    
    return attendance_records

@router.post("/{employee_id}/attendance", response_model=Attendance)
async def create_attendance_record(
    employee_id: int,
    attendance: AttendanceCreate,
    current_user: User = Depends(get_current_active_user)
):
    """ثبت حضور و غیاب"""
    db = get_database()
    
    # بررسی وجود پرسنل
    if employee_id not in db.employees:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="پرسنل یافت نشد"
        )
    
    attendance_id = db.get_next_attendance_id()
    
    new_attendance = Attendance(
        id=attendance_id,
        employee_id=employee_id,
        date=attendance.date,
        time_in=attendance.time_in,
        time_out=attendance.time_out,
        hours_worked=attendance.hours_worked,
        overtime_hours=attendance.overtime_hours,
        created_at=datetime.now()
    )
    
    db.attendance[attendance_id] = new_attendance
    return new_attendance

# مدیریت احکام پرسنلی
@router.get("/{employee_id}/decrees", response_model=List[EmployeeDecree])
async def get_employee_decrees(
    employee_id: int,
    current_user: User = Depends(get_current_active_user)
):
    """دریافت احکام پرسنلی"""
    db = get_database()
    decrees = []
    
    for decree in db.employee_decrees.values():
        if decree.employee_id == employee_id:
            decrees.append(decree)
    
    return decrees

@router.post("/{employee_id}/decrees", response_model=EmployeeDecree)
async def create_employee_decree(
    employee_id: int,
    decree: EmployeeDecreeCreate,
    current_user: User = Depends(get_current_active_user)
):
    """ایجاد حکم پرسنلی جدید"""
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="فقط مدیران می‌توانند حکم پرسنلی صادر کنند"
        )
    
    db = get_database()
    
    # بررسی وجود پرسنل
    if employee_id not in db.employees:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="پرسنل یافت نشد"
        )
    
    decree_id = db.get_next_decree_id()
    
    new_decree = EmployeeDecree(
        id=decree_id,
        employee_id=employee_id,
        decree_type=decree.decree_type,
        effective_date=decree.effective_date,
        previous_data=decree.previous_data,
        new_data=decree.new_data,
        description=decree.description,
        created_by=current_user.id,
        created_at=datetime.now()
    )
    
    db.employee_decrees[decree_id] = new_decree
    return new_decree
