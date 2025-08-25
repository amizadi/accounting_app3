from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.exc import SQLAlchemyError
from passlib.context import CryptContext
import jdatetime
from datetime import datetime
from typing import Optional
import os
import json
from models import Base, User, Account, AccountType, UserRole

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Database configuration
DATABASE_CONFIG_FILE = "database_config.json"

def load_database_config():
    """Load database configuration from file"""
    if os.path.exists(DATABASE_CONFIG_FILE):
        with open(DATABASE_CONFIG_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {
        "type": "postgresql",
        "host": "db.bgupcpjylsdaxiahxznb.supabase.co",
        "port": 5432,
        "database": "postgres",
        "username": "postgres",
        "password": "",  # Will be set by user
        "connection_string": ""
    }

def save_database_config(config):
    """Save database configuration to file"""
    with open(DATABASE_CONFIG_FILE, 'w', encoding='utf-8') as f:
        json.dump(config, f, indent=2, ensure_ascii=False)

# Global variables
engine = None
SessionLocal = None
_database_config = load_database_config()

def get_password_hash(password: str) -> str:
    """Hash a password using bcrypt"""
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash"""
    return pwd_context.verify(plain_password, hashed_password)

def gregorian_to_jalali(date_obj: datetime) -> str:
    """Convert Gregorian datetime to Jalali string format for UI display"""
    try:
        if isinstance(date_obj, datetime):
            jalali_date = jdatetime.datetime.fromgregorian(datetime=date_obj)
            return jalali_date.strftime('%Y/%m/%d %H:%M:%S')
        return str(date_obj)
    except Exception as e:
        print(f"Date conversion error: {e}")
        return str(date_obj)

def jalali_to_gregorian(jalali_str: str) -> datetime:
    """Convert Jalali date string to Gregorian datetime for database storage"""
    try:
        jalali_date = jdatetime.datetime.strptime(jalali_str, '%Y/%m/%d %H:%M:%S')
        return jalali_date.togregorian()
    except Exception as e:
        print(f"Jalali date parsing error: {e}")
        return datetime.now()

def create_database_connection(config: dict = None) -> bool:
    """Create database connection using provided config"""
    global engine, SessionLocal

    if config:
        _database_config.update(config)
        save_database_config(_database_config)

    try:
        if _database_config.get("connection_string"):
            database_url = _database_config["connection_string"]
        else:
            database_url = f"postgresql+psycopg2://{_database_config['username']}:{_database_config['password']}@{_database_config['host']}:{_database_config['port']}/{_database_config['database']}"

        engine = create_engine(database_url, echo=False)
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

        # Test connection
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))

        print(f"✅ Database connection established: {_database_config['host']}")
        return True
    except Exception as e:
        print(f"❌ Database connection failed: {e}")
        engine = None
        SessionLocal = None
        return False

def get_database() -> Session:
    """Get database session"""
    if SessionLocal is None:
        raise Exception("Database connection not established")
    return SessionLocal()

def is_database_connected() -> bool:
    """Check if database is connected"""
    return engine is not None and SessionLocal is not None

def get_database_config():
    """Get current database configuration"""
    return _database_config.copy()

def create_tables():
    """Create all tables in the database"""
    if engine is None:
        return False
    try:
        Base.metadata.create_all(bind=engine)
        print("✅ All tables created successfully")
        return True
    except Exception as e:
        print(f"❌ Error creating tables: {e}")
        return False

def initialize_database():
    """Initialize database with default data"""
    if not is_database_connected():
        return False

    try:
        # Create tables first
        create_tables()

        db = get_database()

        # Create default admin user if not exists
        admin_user = db.query(User).filter(User.username == "admin").first()

        if not admin_user:
            admin_user = User(
                username="admin",
                email="admin@company.com",
                full_name="مدیر سیستم",
                password_hash=get_password_hash("admin123"),
                role=UserRole.ADMIN,
                is_active=True
            )
            db.add(admin_user)
            db.commit()
            print(f"✅ Created admin user: admin")

        # Create default chart of accounts if not exists
        existing_accounts = db.query(Account).count()

        if existing_accounts == 0:
            default_accounts = [
                # دارایی‌ها
                {"code": "1", "name": "دارایی‌ها", "type": AccountType.ASSET, "parent": None},
                {"code": "11", "name": "دارایی‌های جاری", "type": AccountType.ASSET, "parent": "1"},
                {"code": "111", "name": "نقد", "type": AccountType.ASSET, "parent": "11"},
                {"code": "112", "name": "بانک", "type": AccountType.ASSET, "parent": "11"},
                {"code": "113", "name": "حساب‌های دریافتنی", "type": AccountType.ASSET, "parent": "11"},
                {"code": "114", "name": "موجودی کالا", "type": AccountType.ASSET, "parent": "11"},

                # بدهی‌ها
                {"code": "2", "name": "بدهی‌ها", "type": AccountType.LIABILITY, "parent": None},
                {"code": "21", "name": "بدهی‌های جاری", "type": AccountType.LIABILITY, "parent": "2"},
                {"code": "211", "name": "حساب‌های پرداختنی", "type": AccountType.LIABILITY, "parent": "21"},
                {"code": "212", "name": "حقوق پرداختنی", "type": AccountType.LIABILITY, "parent": "21"},

                # حقوق صاحبان سهام
                {"code": "3", "name": "حقوق صاحبان سهام", "type": AccountType.EQUITY, "parent": None},
                {"code": "31", "name": "سرمایه", "type": AccountType.EQUITY, "parent": "3"},

                # درآمدها
                {"code": "4", "name": "درآمدها", "type": AccountType.REVENUE, "parent": None},
                {"code": "41", "name": "درآمد فروش", "type": AccountType.REVENUE, "parent": "4"},

                # هزینه‌ها
                {"code": "5", "name": "هزینه‌ها", "type": AccountType.EXPENSE, "parent": None},
                {"code": "51", "name": "بهای تمام شده کالای فروش رفته", "type": AccountType.EXPENSE, "parent": "5"},
                {"code": "52", "name": "هزینه‌های اداری", "type": AccountType.EXPENSE, "parent": "5"},
                {"code": "521", "name": "حقوق و دستمزد", "type": AccountType.EXPENSE, "parent": "52"},
            ]

            # Create accounts
            accounts_map = {}

            for acc_data in default_accounts:
                parent_id = None
                if acc_data["parent"]:
                    parent_account = db.query(Account).filter(Account.code == acc_data["parent"]).first()
                    if parent_account:
                        parent_id = parent_account.id

                level = len(acc_data["code"])

                account = Account(
                    code=acc_data["code"],
                    name=acc_data["name"],
                    parent_id=parent_id,
                    account_type=acc_data["type"],
                    level=level,
                    is_active=True
                )

                db.add(account)
                accounts_map[acc_data["code"]] = account

            db.commit()
            print(f"✅ Created {len(default_accounts)} default accounts")

        db.close()
        return True

    except Exception as e:
        print(f"❌ Database initialization error: {e}")
        if 'db' in locals():
            db.rollback()
            db.close()
        return False

# User database functions with SQLAlchemy
def get_user_by_username(username: str) -> Optional[User]:
    """Get user by username"""
    try:
        db = get_database()
        user = db.query(User).filter(User.username == username).first()
        db.close()
        return user
    except Exception as e:
        print(f"Error getting user by username: {e}")
        return None

def get_user_by_id(user_id: int) -> Optional[User]:
    """Get user by ID"""
    try:
        db = get_database()
        user = db.query(User).filter(User.id == user_id).first()
        db.close()
        return user
    except Exception as e:
        print(f"Error getting user by ID: {e}")
        return None

def create_user(user_data: dict) -> Optional[User]:
    """Create a new user"""
    try:
        db = get_database()
        user = User(
            username=user_data["username"],
            email=user_data["email"],
            full_name=user_data["full_name"],
            password_hash=get_password_hash(user_data["password"]),
            role=user_data["role"],
            is_active=True
        )

        db.add(user)
        db.commit()
        db.refresh(user)
        db.close()
        return user
    except Exception as e:
        print(f"Error creating user: {e}")
        if 'db' in locals():
            db.rollback()
            db.close()
        return None

def verify_user_password(username: str, password: str) -> bool:
    """Verify user password"""
    try:
        user = get_user_by_username(username)
        if not user:
            return False
        return verify_password(password, user.password_hash)
    except Exception as e:
        print(f"Error verifying password: {e}")
        return False