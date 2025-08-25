
import sqlite3
import os
import json
import logging
from datetime import datetime, date
from typing import Optional, Dict, Any
from passlib.context import CryptContext
import jdatetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class DatabaseManager:
    def __init__(self, config_file: str = "database_config.json"):
        self.config_file = config_file
        self.config = self.load_config()
        self.db_path = self.config.get("db_path", "accounting.db")
        self.connection = None
        
    def load_config(self) -> Dict[str, Any]:
        """Load database configuration from file"""
        default_config = {
            "db_path": "accounting.db",
            "backup_enabled": True,
            "backup_interval_hours": 24,
            "max_connections": 10,
            "timeout": 30
        }
        
        try:
            if os.path.exists(self.config_file):
                with open(self.config_file, 'r', encoding='utf-8') as f:
                    config = json.load(f)
                    # Merge with defaults to ensure all keys exist
                    return {**default_config, **config}
            else:
                # Create default config file
                self.save_config(default_config)
                return default_config
        except Exception as e:
            logger.error(f"خطا در بارگذاری پیکربندی: {e}")
            return default_config
    
    def save_config(self, config: Dict[str, Any] = None):
        """Save database configuration to file"""
        try:
            config_to_save = config or self.config
            with open(self.config_file, 'w', encoding='utf-8') as f:
                json.dump(config_to_save, f, indent=2, ensure_ascii=False)
            logger.info("پیکربندی دیتابیس ذخیره شد")
        except Exception as e:
            logger.error(f"خطا در ذخیره پیکربندی: {e}")
    
    def connect(self) -> bool:
        """اتصال به دیتابیس"""
        try:
            # Create directory if it doesn't exist
            db_dir = os.path.dirname(self.db_path)
            if db_dir and not os.path.exists(db_dir):
                os.makedirs(db_dir)
            
            self.connection = sqlite3.connect(
                self.db_path, 
                check_same_thread=False,
                timeout=self.config.get("timeout", 30)
            )
            self.connection.row_factory = sqlite3.Row
            
            # Enable foreign key constraints
            self.connection.execute("PRAGMA foreign_keys = ON")
            self.connection.execute("PRAGMA journal_mode = WAL")  # Better for concurrent access
            self.connection.commit()
            
            logger.info(f"اتصال به دیتابیس برقرار شد: {self.db_path}")
            return True
        except Exception as e:
            logger.error(f"خطا در اتصال به دیتابیس: {e}")
            return False
    
    def disconnect(self):
        """قطع اتصال از دیتابیس"""
        if self.connection:
            try:
                self.connection.close()
                logger.info("اتصال دیتابیس قطع شد")
            except Exception as e:
                logger.error(f"خطا در قطع اتصال: {e}")
            finally:
                self.connection = None
    
    def database_exists(self) -> bool:
        """بررسی وجود فایل دیتابیس"""
        return os.path.exists(self.db_path) and os.path.getsize(self.db_path) > 0
    
    def is_database_initialized(self) -> bool:
        """بررسی اینکه آیا جداول اصلی ایجاد شده‌اند یا خیر"""
        if not self.database_exists():
            return False
            
        try:
            if not self.connection:
                if not self.connect():
                    return False
                    
            cursor = self.connection.cursor()
            
            # Check for essential tables
            essential_tables = ['users', 'accounts', 'employees', 'monthly_work_standards']
            
            for table_name in essential_tables:
                cursor.execute(
                    "SELECT name FROM sqlite_master WHERE type='table' AND name=?;", 
                    (table_name,)
                )
                if not cursor.fetchone():
                    logger.info(f"جدول {table_name} وجود ندارد")
                    return False
            
            # Check if admin user exists
            cursor.execute("SELECT COUNT(*) FROM users WHERE username = 'admin'")
            admin_count = cursor.fetchone()[0]
            
            if admin_count == 0:
                logger.info("کاربر مدیر وجود ندارد")
                return False
                
            logger.info("دیتابیس به درستی راه‌اندازی شده است")
            return True
            
        except Exception as e:
            logger.error(f"خطا در بررسی وضعیت دیتابیس: {e}")
            return False
    
    def create_database_schema(self) -> bool:
        """ایجاد تمام جداول مورد نیاز"""
        if not self.connection:
            if not self.connect():
                return False
                
        try:
            cursor = self.connection.cursor()
            
            # جدول کاربران - باید اول ایجاد شود چون جداول دیگر به آن ارجاع دارند
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    full_name TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL CHECK (role IN ('staff', 'manager', 'admin')),
                    is_active BOOLEAN DEFAULT TRUE,
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now'))
                );
            """)
            
            # جدول پرسنل
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS employees (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    code TEXT UNIQUE NOT NULL,
                    first_name TEXT NOT NULL,
                    last_name TEXT NOT NULL,
                    position TEXT NOT NULL,
                    hire_date TEXT NOT NULL,
                    base_salary REAL NOT NULL,
                    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'terminated')),
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now'))
                );
            """)
            
            # جدول حساب‌ها - باید قبل از جداولی که به آن ارجاع دارند ایجاد شود
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS accounts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    code TEXT UNIQUE NOT NULL,
                    name TEXT NOT NULL,
                    parent_id INTEGER,
                    account_type TEXT NOT NULL CHECK (account_type IN ('asset', 'liability', 'equity', 'revenue', 'expense')),
                    level INTEGER DEFAULT 1,
                    is_active BOOLEAN DEFAULT TRUE,
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (parent_id) REFERENCES accounts (id) ON DELETE SET NULL
                );
            """)
            
            # جدول استانداردهای کاری ماهانه
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS monthly_work_standards (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    month_number INTEGER UNIQUE NOT NULL CHECK (month_number BETWEEN 1 AND 12),
                    days_in_month INTEGER NOT NULL,
                    holidays INTEGER NOT NULL,
                    standard_minutes INTEGER NOT NULL,
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now'))
                );
            """)
            
            # جدول محاسبات کاری
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS work_calculations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employee_id INTEGER NOT NULL,
                    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
                    year INTEGER NOT NULL,
                    work_days INTEGER DEFAULT 0,
                    work_hours INTEGER DEFAULT 0,
                    work_minutes INTEGER DEFAULT 0,
                    valid_work_minutes INTEGER DEFAULT 0,
                    work_minutes_after_breaks INTEGER DEFAULT 0,
                    total_absence_minutes INTEGER DEFAULT 0,
                    used_leave_minutes INTEGER DEFAULT 0,
                    unused_leave_minutes INTEGER DEFAULT 0,
                    overwork_minutes INTEGER DEFAULT 0,
                    underwork_minutes INTEGER DEFAULT 0,
                    monthly_work_type INTEGER DEFAULT 1 CHECK (monthly_work_type BETWEEN 1 AND 12),
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
                    UNIQUE(employee_id, month, year)
                );
            """)
            
            # جدول موجودی انبار
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS inventory_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    description TEXT,
                    sku TEXT UNIQUE NOT NULL,
                    unit_price REAL NOT NULL CHECK (unit_price > 0),
                    quantity_in_stock INTEGER DEFAULT 0,
                    reorder_level INTEGER DEFAULT 0,
                    category TEXT NOT NULL,
                    inventory_account_id INTEGER,
                    cost_account_id INTEGER,
                    revenue_account_id INTEGER,
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (inventory_account_id) REFERENCES accounts (id) ON DELETE SET NULL,
                    FOREIGN KEY (cost_account_id) REFERENCES accounts (id) ON DELETE SET NULL,
                    FOREIGN KEY (revenue_account_id) REFERENCES accounts (id) ON DELETE SET NULL
                );
            """)
            
            # جدول اسناد حسابداری
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS documents (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    document_number TEXT UNIQUE NOT NULL,
                    document_date TEXT NOT NULL,
                    document_type TEXT NOT NULL CHECK (document_type IN ('note', 'temporary', 'permanent')),
                    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'cancelled')),
                    total_debit REAL DEFAULT 0,
                    total_credit REAL DEFAULT 0,
                    description TEXT,
                    created_by INTEGER NOT NULL,
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
                );
            """)
            
            # جدول آیتم‌های سند
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS document_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    document_id INTEGER NOT NULL,
                    account_id INTEGER NOT NULL,
                    debit REAL DEFAULT 0,
                    credit REAL DEFAULT 0,
                    description TEXT,
                    FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE,
                    FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE RESTRICT
                );
            """)
            
            # جدول فروش
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS sales (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    customer_name TEXT NOT NULL,
                    customer_email TEXT,
                    total_amount REAL NOT NULL,
                    notes TEXT,
                    created_by INTEGER NOT NULL,
                    created_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
                );
            """)
            
            # جدول آیتم‌های فروش
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS sale_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sale_id INTEGER NOT NULL,
                    inventory_item_id INTEGER NOT NULL,
                    quantity INTEGER NOT NULL CHECK (quantity > 0),
                    unit_price REAL NOT NULL,
                    FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE,
                    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items (id) ON DELETE RESTRICT
                );
            """)
            
            # جدول خرید
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS purchases (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    supplier_name TEXT NOT NULL,
                    supplier_email TEXT,
                    total_amount REAL NOT NULL,
                    notes TEXT,
                    created_by INTEGER NOT NULL,
                    created_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
                );
            """)
            
            # جدول آیتم‌های خرید
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS purchase_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    purchase_id INTEGER NOT NULL,
                    inventory_item_id INTEGER NOT NULL,
                    quantity INTEGER NOT NULL CHECK (quantity > 0),
                    unit_cost REAL NOT NULL,
                    FOREIGN KEY (purchase_id) REFERENCES purchases (id) ON DELETE CASCADE,
                    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items (id) ON DELETE RESTRICT
                );
            """)
            
            # جدول حقوق و دستمزد
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS payroll_entries (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employee_id INTEGER NOT NULL,
                    pay_period_start TEXT NOT NULL,
                    pay_period_end TEXT NOT NULL,
                    base_salary REAL NOT NULL,
                    overtime_hours REAL DEFAULT 0,
                    overtime_rate REAL DEFAULT 0,
                    bonus REAL DEFAULT 0,
                    deductions REAL DEFAULT 0,
                    attendance_bonus REAL DEFAULT 0,
                    gross_pay REAL NOT NULL,
                    net_pay REAL NOT NULL,
                    created_by INTEGER NOT NULL,
                    created_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
                    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
                );
            """)
            
            # جدول حضور و غیاب
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS attendance (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employee_id INTEGER NOT NULL,
                    date TEXT NOT NULL,
                    time_in TEXT,
                    time_out TEXT,
                    hours_worked REAL DEFAULT 0,
                    overtime_hours REAL DEFAULT 0,
                    created_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
                    UNIQUE(employee_id, date)
                );
            """)
            
            # جدول احکام پرسنلی
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS employee_decrees (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employee_id INTEGER NOT NULL,
                    decree_type TEXT NOT NULL CHECK (decree_type IN ('salary_change', 'position_change', 'promotion', 'bonus', 'deduction')),
                    effective_date TEXT NOT NULL,
                    previous_data TEXT,
                    new_data TEXT NOT NULL,
                    description TEXT,
                    created_by INTEGER NOT NULL,
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
                    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
                );
            """)
            
            # Create indexes for better performance
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_employees_code ON employees(code);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_accounts_code ON accounts(code);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_work_calculations_employee_date ON work_calculations(employee_id, year, month);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_attendance_employee_date ON attendance(employee_id, date);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_documents_date ON documents(document_date);")
            
            self.connection.commit()
            logger.info("تمام جداول و ایندکس‌ها با موفقیت ایجاد شدند")
            return True
            
        except Exception as e:
            logger.error(f"خطا در ایجاد جداول: {e}")
            if self.connection:
                self.connection.rollback()
            return False
    
    def get_password_hash(self, password: str) -> str:
        """Hash a password using bcrypt"""
        return pwd_context.hash(password)
    
    def insert_default_data(self) -> bool:
        """درج داده‌های پیش‌فرض"""
        try:
            cursor = self.connection.cursor()
            
            # Check if admin user already exists
            cursor.execute("SELECT COUNT(*) FROM users WHERE username = 'admin'")
            if cursor.fetchone()[0] > 0:
                logger.info("کاربر مدیر از قبل موجود است")
            else:
                # درج کاربر مدیر پیش‌فرض
                admin_password = self.get_password_hash("admin123")
                cursor.execute("""
                    INSERT INTO users (username, email, full_name, password_hash, role)
                    VALUES (?, ?, ?, ?, ?)
                """, ("admin", "admin@company.com", "مدیر سیستم", admin_password, "admin"))
                logger.info("کاربر مدیر ایجاد شد")
            
            # درج استانداردهای کاری ماهانه (اگر وجود نداشته باشند)
            cursor.execute("SELECT COUNT(*) FROM monthly_work_standards")
            if cursor.fetchone()[0] == 0:
                monthly_standards = [
                    (1, 31, 11, (31-11)*440),
                    (2, 31, 5, (31-5)*440),
                    (3, 31, 8, (31-8)*440),
                    (4, 31, 6, (31-6)*440),
                    (5, 31, 6, (31-6)*440),
                    (6, 31, 7, (31-7)*440),
                    (7, 30, 4, (30-4)*440),
                    (8, 30, 5, (30-5)*440),
                    (9, 30, 5, (30-5)*440),
                    (10, 30, 6, (30-6)*440),
                    (11, 30, 6, (30-6)*440),
                    (12, 29, 6, (29-6)*440)
                ]
                
                cursor.executemany("""
                    INSERT INTO monthly_work_standards 
                    (month_number, days_in_month, holidays, standard_minutes)
                    VALUES (?, ?, ?, ?)
                """, monthly_standards)
                logger.info("استانداردهای کاری ماهانه ایجاد شدند")
            
            # درج حساب‌های پیش‌فرض (اگر وجود نداشته باشند)
            cursor.execute("SELECT COUNT(*) FROM accounts")
            if cursor.fetchone()[0] == 0:
                # First insert parent accounts (level 1)
                level1_accounts = [
                    ("1", "دارایی‌ها", None, "asset", 1),
                    ("2", "بدهی‌ها", None, "liability", 1),
                    ("3", "حقوق صاحبان سهام", None, "equity", 1),
                    ("4", "درآمدها", None, "revenue", 1),
                    ("5", "هزینه‌ها", None, "expense", 1)
                ]
                
                for account in level1_accounts:
                    cursor.execute("""
                        INSERT INTO accounts (code, name, parent_id, account_type, level)
                        VALUES (?, ?, ?, ?, ?)
                    """, account)
                
                # Get parent IDs for level 2 accounts
                cursor.execute("SELECT id FROM accounts WHERE code = '1'")
                asset_parent = cursor.fetchone()[0]
                cursor.execute("SELECT id FROM accounts WHERE code = '2'")
                liability_parent = cursor.fetchone()[0]
                cursor.execute("SELECT id FROM accounts WHERE code = '3'")
                equity_parent = cursor.fetchone()[0]
                cursor.execute("SELECT id FROM accounts WHERE code = '4'")
                revenue_parent = cursor.fetchone()[0]
                cursor.execute("SELECT id FROM accounts WHERE code = '5'")
                expense_parent = cursor.fetchone()[0]
                
                # Level 2 accounts
                level2_accounts = [
                    ("11", "دارایی‌های جاری", asset_parent, "asset", 2),
                    ("21", "بدهی‌های جاری", liability_parent, "liability", 2),
                    ("31", "سرمایه", equity_parent, "equity", 2),
                    ("41", "درآمد فروش", revenue_parent, "revenue", 2),
                    ("51", "بهای تمام شده کالای فروش رفته", expense_parent, "expense", 2),
                    ("52", "هزینه‌های اداری", expense_parent, "expense", 2)
                ]
                
                for account in level2_accounts:
                    cursor.execute("""
                        INSERT INTO accounts (code, name, parent_id, account_type, level)
                        VALUES (?, ?, ?, ?, ?)
                    """, account)
                
                # Get parent IDs for level 3 accounts
                cursor.execute("SELECT id FROM accounts WHERE code = '11'")
                current_asset_parent = cursor.fetchone()[0]
                cursor.execute("SELECT id FROM accounts WHERE code = '21'")
                current_liability_parent = cursor.fetchone()[0]
                cursor.execute("SELECT id FROM accounts WHERE code = '52'")
                admin_expense_parent = cursor.fetchone()[0]
                
                # Level 3 accounts
                level3_accounts = [
                    ("111", "نقد", current_asset_parent, "asset", 3),
                    ("112", "بانک", current_asset_parent, "asset", 3),
                    ("113", "حساب‌های دریافتنی", current_asset_parent, "asset", 3),
                    ("114", "موجودی کالا", current_asset_parent, "asset", 3),
                    ("211", "حساب‌های پرداختنی", current_liability_parent, "liability", 3),
                    ("212", "حقوق پرداختنی", current_liability_parent, "liability", 3),
                    ("521", "حقوق و دستمزد", admin_expense_parent, "expense", 3)
                ]
                
                for account in level3_accounts:
                    cursor.execute("""
                        INSERT INTO accounts (code, name, parent_id, account_type, level)
                        VALUES (?, ?, ?, ?, ?)
                    """, account)
                
                logger.info("حساب‌های پیش‌فرض ایجاد شدند")
            
            self.connection.commit()
            logger.info("تمام داده‌های پیش‌فرض با موفقیت درج شدند")
            return True
            
        except Exception as e:
            logger.error(f"خطا در درج داده‌های پیش‌فرض: {e}")
            if self.connection:
                self.connection.rollback()
            return False
    
    def gregorian_to_jalali(self, date_str: str) -> str:
        """Convert Gregorian date to Jalali format"""
        try:
            if not date_str:
                return ""
            
            # Handle different date formats
            if 'T' in date_str:
                # ISO format with time
                dt = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
            elif ' ' in date_str:
                # SQL datetime format
                dt = datetime.strptime(date_str, '%Y-%m-%d %H:%M:%S')
            else:
                # Date only format
                dt = datetime.strptime(date_str, '%Y-%m-%d')
            
            jalali_dt = jdatetime.date.fromgregorian(date=dt.date())
            return jalali_dt.strftime('%Y/%m/%d')
            
        except Exception as e:
            logger.error(f"خطا در تبدیل تاریخ: {e}")
            return date_str
    
    def jalali_to_gregorian(self, jalali_date_str: str) -> str:
        """Convert Jalali date to Gregorian format"""
        try:
            if not jalali_date_str:
                return ""
            
            # Parse Jalali date (assuming format: YYYY/MM/DD)
            parts = jalali_date_str.split('/')
            if len(parts) != 3:
                return jalali_date_str
            
            year, month, day = map(int, parts)
            jalali_dt = jdatetime.date(year, month, day)
            gregorian_dt = jalali_dt.togregorian()
            
            return gregorian_dt.strftime('%Y-%m-%d')
            
        except Exception as e:
            logger.error(f"خطا در تبدیل تاریخ جلالی: {e}")
            return jalali_date_str
    
    def format_data_for_display(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Format database data for UI display (convert dates to Jalali)"""
        formatted_data = data.copy()
        
        date_fields = [
            'created_at', 'updated_at', 'hire_date', 'effective_date',
            'document_date', 'pay_period_start', 'pay_period_end', 'date'
        ]
        
        for field in date_fields:
            if field in formatted_data and formatted_data[field]:
                formatted_data[field] = self.gregorian_to_jalali(formatted_data[field])
        
        return formatted_data
    
    def get_database_info(self) -> Dict[str, Any]:
        """دریافت اطلاعات دیتابیس"""
        try:
            if not self.connection:
                if not self.connect():
                    return {
                        "database_path": self.db_path,
                        "database_size": 0,
                        "table_count": 0,
                        "users_count": 0,
                        "employees_count": 0,
                        "accounts_count": 0,
                        "is_initialized": False,
                        "error": "اتصال به دیتابیس برقرار نشد"
                    }
            
            cursor = self.connection.cursor()
            
            # تعداد جداول
            cursor.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
            table_count = cursor.fetchone()[0]
            
            # تعداد کاربران
            cursor.execute("SELECT COUNT(*) FROM users;")
            users_count = cursor.fetchone()[0]
            
            # تعداد پرسنل
            cursor.execute("SELECT COUNT(*) FROM employees;")
            employees_count = cursor.fetchone()[0]
            
            # تعداد حساب‌ها
            cursor.execute("SELECT COUNT(*) FROM accounts;")
            accounts_count = cursor.fetchone()[0]
            
            return {
                "database_path": self.db_path,
                "database_size": os.path.getsize(self.db_path) if os.path.exists(self.db_path) else 0,
                "table_count": table_count,
                "users_count": users_count,
                "employees_count": employees_count,
                "accounts_count": accounts_count,
                "is_initialized": self.is_database_initialized(),
                "config": self.config
            }
            
        except Exception as e:
            logger.error(f"خطا در دریافت اطلاعات دیتابیس: {e}")
            return {
                "database_path": self.db_path,
                "database_size": 0,
                "table_count": 0,
                "users_count": 0,
                "employees_count": 0,
                "accounts_count": 0,
                "is_initialized": False,
                "error": str(e)
            }
    
    def initialize_database_completely(self) -> bool:
        """راه‌اندازی کامل دیتابیس"""
        try:
            # Connect to database
            if not self.connect():
                logger.error("اتصال به دیتابیس برقرار نشد")
                return False
            
            # Create schema
            if not self.create_database_schema():
                logger.error("ایجاد جداول ناموفق بود")
                return False
            
            # Insert default data
            if not self.insert_default_data():
                logger.error("درج داده‌های پیش‌فرض ناموفق بود")
                return False
            
            logger.info("دیتابیس به طور کامل راه‌اندازی شد")
            return True
            
        except Exception as e:
            logger.error(f"خطا در راه‌اندازی کامل دیتابیس: {e}")
            return False
    
    def backup_database(self, backup_path: Optional[str] = None) -> bool:
        """پشتیبان‌گیری از دیتابیس"""
        try:
            if not backup_path:
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                backup_path = f"backup_{timestamp}.db"
            
            if not self.connection:
                if not self.connect():
                    return False
            
            # Create backup
            backup_conn = sqlite3.connect(backup_path)
            self.connection.backup(backup_conn)
            backup_conn.close()
            
            logger.info(f"پشتیبان‌گیری در {backup_path} انجام شد")
            return True
            
        except Exception as e:
            logger.error(f"خطا در پشتیبان‌گیری: {e}")
            return False

# نمونه سراسری
db_manager = DatabaseManager()
