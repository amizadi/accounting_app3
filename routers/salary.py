
from fastapi import APIRouter, HTTPException
from typing import Optional
from datetime import datetime
from models import Employee, WorkCalculation
from database import get_database
import math

router = APIRouter()

# استانداردهای کاری برای هر ماه (مقادیر پیش‌فرض)
MONTHLY_STANDARDS = {
    1: {"days": 31, "holidays": 11, "standard_minutes": (31-11)*440},
    2: {"days": 31, "holidays": 5, "standard_minutes": (31-5)*440},
    3: {"days": 31, "holidays": 8, "standard_minutes": (31-8)*440},
    4: {"days": 31, "holidays": 6, "standard_minutes": (31-6)*440},
    5: {"days": 31, "holidays": 6, "standard_minutes": (31-6)*440},
    6: {"days": 31, "holidays": 7, "standard_minutes": (31-7)*440},
    7: {"days": 30, "holidays": 4, "standard_minutes": (30-4)*440},
    8: {"days": 30, "holidays": 5, "standard_minutes": (30-5)*440},
    9: {"days": 30, "holidays": 5, "standard_minutes": (30-5)*440},
    10: {"days": 30, "holidays": 6, "standard_minutes": (30-6)*440},
    11: {"days": 30, "holidays": 6, "standard_minutes": (30-6)*440},
    12: {"days": 29, "holidays": 6, "standard_minutes": (29-6)*440}
}

@router.post("/calculate")
async def calculate_salary(
    employee_id: int,
    month: int,
    year: int,
    monthly_work_type: int = 1,
    work_hours: int = 0,
    work_minutes: int = 0,
    lunch_breaks: int = 0,
    used_leave_day: int = 0,
    used_leave_hour: int = 0,
    used_leave_min: int = 0,
    kind_of_work: int = 1
):
    try:
        db = get_database()
        
        # بررسی وجود کارمند
        employee = None
        for emp in db.employees.values():
            if emp.id == employee_id:
                employee = emp
                break
                
        if not employee:
            raise HTTPException(status_code=404, detail="کارمند یافت نشد")
        
        # محاسبه دقیقه‌های معتبر کار بر اساس نوع ماه
        valid_work_minutes = MONTHLY_STANDARDS.get(monthly_work_type, {}).get('standard_minutes', 0)
        
        # محاسبه روزها، ساعت‌ها و دقیقه‌های کار
        work_days = valid_work_minutes // 440
        remaining_minutes = valid_work_minutes % 440
        work_hours_calculated = remaining_minutes // 60
        work_minutes_calculated = remaining_minutes % 60
        
        # محاسبه دقیقه کار پس از کسر استراحت و ناهار
        work_minutes_after_breaks = (work_hours * 60) + work_minutes - (lunch_breaks * 60)
        
        # محاسبه مجموع مرخصی بر اساس نوع کار
        if kind_of_work == 1:
            total_absence_minutes = (used_leave_day * 540) + (used_leave_hour * 60) + used_leave_min
        else:
            total_absence_minutes = (used_leave_day * 440) + (used_leave_hour * 60) + used_leave_min
        
        # محاسبات اصلی کار
        result = calculate_work(valid_work_minutes, work_minutes_after_breaks, total_absence_minutes)
        
        # تبدیل اعداد به فرمت خوانا
        result_formatted = convert_to_readable_format(result)
        
        # بررسی وجود محاسبه قبلی برای همین ماه و سال
        calculation_id = None
        for calc_id, calc in db.work_calculations.items():
            if calc.employee_id == employee_id and calc.month == month and calc.year == year:
                calculation_id = calc_id
                break
        
        calculation_data = {
            'employee_id': employee_id,
            'month': month,
            'year': year,
            'work_days': work_days,
            'work_hours': work_hours_calculated,
            'work_minutes': work_minutes_calculated,
            'valid_work_minutes': valid_work_minutes,
            'work_minutes_after_breaks': work_minutes_after_breaks,
            'total_absence_minutes': total_absence_minutes,
            'used_leave_minutes': result['used_leave_minutes'],
            'unused_leave_minutes': result['unused_leave_minutes'],
            'overwork_minutes': result['overwork_minutes'],
            'underwork_minutes': result['underwork_minutes'],
            'monthly_work_type': monthly_work_type,
            'updated_at': datetime.now()
        }
        
        if calculation_id:
            # به‌روزرسانی محاسبه موجود
            calculation_data['id'] = calculation_id
            calculation_data['created_at'] = db.work_calculations[calculation_id].created_at
            db.work_calculations[calculation_id] = WorkCalculation(**calculation_data)
        else:
            # ایجاد محاسبه جدید
            calculation_id = db.get_next_work_calculation_id()
            calculation_data['id'] = calculation_id
            calculation_data['created_at'] = datetime.now()
            db.work_calculations[calculation_id] = WorkCalculation(**calculation_data)
        
        return {
            'success': True,
            'data': result_formatted,
            'calculation_id': calculation_id,
            'employee_name': f"{employee.first_name} {employee.last_name}",
            'month': month,
            'year': year
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def calculate_work(valid_work_minutes, work_minutes_after_breaks, total_absence_minutes):
    result = {
        'used_leave_minutes': 0,
        'unused_leave_minutes': 0,
        'overwork_minutes': 0,
        'underwork_minutes': 0
    }
    
    if total_absence_minutes == 0:
        if work_minutes_after_breaks == valid_work_minutes:
            result['unused_leave_minutes'] = 880
        elif work_minutes_after_breaks > valid_work_minutes:
            result['unused_leave_minutes'] = 880
            result['overwork_minutes'] = work_minutes_after_breaks - valid_work_minutes
        else:
            valid_work_minutes_adjusted = valid_work_minutes - 880
            if work_minutes_after_breaks == valid_work_minutes_adjusted:
                result['used_leave_minutes'] = 880
            elif work_minutes_after_breaks > valid_work_minutes_adjusted:
                result['used_leave_minutes'] = 880 - (work_minutes_after_breaks - valid_work_minutes_adjusted)
                result['unused_leave_minutes'] = work_minutes_after_breaks - valid_work_minutes_adjusted
            else:
                result['used_leave_minutes'] = 880
                result['underwork_minutes'] = valid_work_minutes_adjusted - work_minutes_after_breaks
                
    elif 0 < total_absence_minutes <= 880:
        if work_minutes_after_breaks == valid_work_minutes:
            result['used_leave_minutes'] = total_absence_minutes
            result['unused_leave_minutes'] = 880 - total_absence_minutes
            result['overwork_minutes'] = 880
        elif work_minutes_after_breaks > valid_work_minutes:
            result['used_leave_minutes'] = total_absence_minutes
            result['unused_leave_minutes'] = 880 - total_absence_minutes
            result['overwork_minutes'] = 880 + (work_minutes_after_breaks - valid_work_minutes)
        else:
            valid_work_minutes_adjusted = valid_work_minutes - 880
            if work_minutes_after_breaks == valid_work_minutes_adjusted:
                result['used_leave_minutes'] = total_absence_minutes
                result['unused_leave_minutes'] = 880 - total_absence_minutes
                result['overwork_minutes'] = valid_work_minutes_adjusted - work_minutes_after_breaks
            elif work_minutes_after_breaks > valid_work_minutes_adjusted:
                result['used_leave_minutes'] = total_absence_minutes
                result['unused_leave_minutes'] = 880 - total_absence_minutes
                result['overwork_minutes'] = work_minutes_after_breaks - valid_work_minutes_adjusted
            else:
                result['used_leave_minutes'] = total_absence_minutes
                result['unused_leave_minutes'] = 880 - total_absence_minutes
                result['underwork_minutes'] = valid_work_minutes_adjusted - work_minutes_after_breaks
                
    else:  # total_absence_minutes > 880
        valid_work_minutes_adjusted = valid_work_minutes - 880
        if work_minutes_after_breaks == valid_work_minutes_adjusted:
            result['used_leave_minutes'] = 880
        elif work_minutes_after_breaks < valid_work_minutes_adjusted:
            result['used_leave_minutes'] = 880
            result['underwork_minutes'] = valid_work_minutes_adjusted - work_minutes_after_breaks
        else:
            result['used_leave_minutes'] = 880
            result['overwork_minutes'] = work_minutes_after_breaks - valid_work_minutes_adjusted
    
    return result

def convert_to_readable_format(result):
    formatted = {}
    
    for key, value in result.items():
        if isinstance(value, (int, float)):
            hours = value // 60
            minutes = value % 60
            formatted[key] = f"{int(hours)} ساعت و {int(minutes)} دقیقه"
        else:
            formatted[key] = value
    
    return formatted

@router.get("/history/{employee_id}")
async def get_salary_history(employee_id: int):
    db = get_database()
    
    employee = None
    for emp in db.employees.values():
        if emp.id == employee_id:
            employee = emp
            break
            
    if not employee:
        raise HTTPException(status_code=404, detail="کارمند یافت نشد")
    
    calculations = []
    for calc in db.work_calculations.values():
        if calc.employee_id == employee_id:
            calculations.append({
                'id': calc.id,
                'month': calc.month,
                'year': calc.year,
                'work_days': calc.work_days,
                'work_hours': calc.work_hours,
                'work_minutes': calc.work_minutes,
                'valid_work_minutes': calc.valid_work_minutes,
                'work_minutes_after_breaks': calc.work_minutes_after_breaks,
                'total_absence_minutes': calc.total_absence_minutes,
                'used_leave_minutes': calc.used_leave_minutes,
                'unused_leave_minutes': calc.unused_leave_minutes,
                'overwork_minutes': calc.overwork_minutes,
                'underwork_minutes': calc.underwork_minutes,
                'monthly_work_type': calc.monthly_work_type,
                'created_at': calc.created_at,
                'updated_at': calc.updated_at
            })
    
    # مرتب‌سازی بر اساس سال و ماه
    calculations.sort(key=lambda x: (x['year'], x['month']), reverse=True)
    return calculations

@router.get("/calculations")
async def get_all_calculations():
    db = get_database()
    
    result = []
    for calc in db.work_calculations.values():
        employee = None
        for emp in db.employees.values():
            if emp.id == calc.employee_id:
                employee = emp
                break
        
        calc_dict = {
            'id': calc.id,
            'employee_id': calc.employee_id,
            'employee_name': f"{employee.first_name} {employee.last_name}" if employee else "نامشخص",
            'month': calc.month,
            'year': calc.year,
            'work_days': calc.work_days,
            'work_hours': calc.work_hours,
            'work_minutes': calc.work_minutes,
            'valid_work_minutes': calc.valid_work_minutes,
            'work_minutes_after_breaks': calc.work_minutes_after_breaks,
            'total_absence_minutes': calc.total_absence_minutes,
            'used_leave_minutes': calc.used_leave_minutes,
            'unused_leave_minutes': calc.unused_leave_minutes,
            'overwork_minutes': calc.overwork_minutes,
            'underwork_minutes': calc.underwork_minutes,
            'monthly_work_type': calc.monthly_work_type,
            'created_at': calc.created_at,
            'updated_at': calc.updated_at
        }
        result.append(calc_dict)
    
    # مرتب‌سازی بر اساس سال و ماه
    result.sort(key=lambda x: (x['year'], x['month']), reverse=True)
    return result

@router.delete("/calculation/{calculation_id}")
async def delete_calculation(calculation_id: int):
    db = get_database()
    
    if calculation_id not in db.work_calculations:
        raise HTTPException(status_code=404, detail="محاسبه یافت نشد")
    
    del db.work_calculations[calculation_id]
    
    return {"success": True, "message": "محاسبه با موفقیت حذف شد"}

@router.get("/standards")
async def get_monthly_standards():
    return MONTHLY_STANDARDS
