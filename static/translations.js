// Translation system for Persian/English support
window.Translations = {
    current: 'fa', // Default to Persian

    strings: {
        fa: {
            // Navigation
            'dashboard': 'داشبورد',
            'accounts': 'حساب‌ها',
            'documents': 'اسناد حسابداری',
            'inventory': 'انبار',
            'sales': 'فروش',
            'purchases': 'خرید',
            'payroll': 'حقوق و دستمزد',
            'reports': 'گزارش‌ها',
            'users': 'کاربران',

            // Login
            'login_title': 'سیستم مدیریت حسابداری',
            'login_subtitle': 'وارد حساب کاربری خود شوید',
            'username': 'نام کاربری',
            'password': 'رمز عبور',
            'signin': 'ورود',
            'enter_username': 'نام کاربری را وارد کنید',
            'enter_password': 'رمز عبور را وارد کنید',

            // Dashboard
            'dashboard_title': 'داشبورد',
            'monthly_sales': 'فروش ماهانه',
            'monthly_revenue': 'درآمد ماهانه',
            'inventory_items': 'اقلام انبار',
            'monthly_profit': 'سود ماهانه',
            'quick_actions': 'اقدامات سریع',
            'add_item': 'افزودن کالا',
            'new_sale': 'فروش جدید',
            'new_purchase': 'خرید جدید',
            'view_reports': 'مشاهده گزارش‌ها',
            'recent_activity': 'فعالیت‌های اخیر',
            'no_recent_activity': 'فعالیت اخیری وجود ندارد',

            // Accounts
            'accounts_management': 'مدیریت حساب‌ها',
            'accounts_list': 'لیست حساب‌ها',
            'add_account': 'افزودن حساب',
            'account_code': 'کد حساب',
            'account_name': 'نام حساب',
            'level': 'سطح',
            'status': 'وضعیت',
            'actions': 'عملیات',

            // Documents
            'documents_management': 'مدیریت اسناد حسابداری',
            'documents_list': 'لیست اسناد',
            'new_document': 'ثبت سند جدید',
            'document_number': 'شماره سند',
            'document_date': 'تاریخ سند',
            'document_type': 'نوع سند',
            'total_debit': 'مبلغ کل بدهکار',
            'total_credit': 'مبلغ کل بستانکار',

            // Inventory
            'inventory_management': 'مدیریت انبار',
            'inventory_list': 'لیست کالاها',
            'add_item_btn': 'افزودن کالا',
            'item_code': 'کد کالا',
            'item_name': 'نام کالا',
            'unit': 'واحد',
            'stock': 'موجودی',

            // Sales
            'sales_management': 'مدیریت فروش',
            'sales_list': 'لیست فروش‌ها',
            'create_sale': 'ایجاد فروش جدید',
            'invoice_number': 'شماره فاکتور',
            'date': 'تاریخ',
            'customer': 'مشتری',
            'total_amount': 'مبلغ کل',

            // Purchases
            'purchases_management': 'مدیریت خرید',
            'purchases_list': 'لیست خریدها',
            'create_purchase': 'ایجاد خرید جدید',
            'supplier': 'تامین کننده',

            // Payroll
            'payroll_management': 'مدیریت حقوق و دستمزد',
            'employees_list': 'لیست پرسنل',
            'add_employee': 'افزودن پرسنل',
            'employee_code': 'کد پرسنلی',
            'name': 'نام',
            'position': 'سمت',
            'hire_date': 'تاریخ استخدام',

            // Reports
            'reports_title': 'گزارش‌ها',
            'report_types': 'انواع گزارش‌ها',
            'financial_report': 'گزارش مالی',
            'financial_report_desc': 'مشاهده صورت‌های مالی مانند سود و زیان و ترازنامه.',
            'inventory_report': 'گزارش انبار',
            'inventory_report_desc': 'بررسی موجودی کالاها و گردش انبار.',
            'payroll_report': 'گزارش حقوق و دستمزد',
            'payroll_report_desc': 'مشاهده جزئیات فیش حقوقی پرسنل.',

            // Users
            'users_management': 'مدیریت کاربران',
            'users_list': 'لیست کاربران',
            'add_user': 'افزودن کاربر',
            'username_field': 'نام کاربری',
            'full_name': 'نام کامل',
            'role': 'نقش',

            // Form fields
            'description': 'توضیحات',
            'search': 'جستجو',
            'price': 'قیمت',
            'quantity': 'تعداد',
            'unit_price': 'قیمت واحد',
            'discount': 'تخفیف',
            'tax': 'مالیات',
            'address': 'آدرس',
            'phone': 'تلفن',
            'email': 'ایمیل',
            'salary': 'حقوق',
            'department': 'بخش',
            'overtime_hours': 'ساعات اضافه‌کاری',
            'bonus': 'پاداش',
            'deductions': 'کسورات',
            'gross_salary': 'حقوق ناخالص',
            'net_salary': 'حقوق خالص',
            'attendance_date': 'تاریخ حضور',
            'hours_worked': 'ساعات کار',
            'overtime': 'اضافه‌کاری',
            'salary_calculation': 'محاسبه حقوق',
            'work_calculation': 'محاسبه کار',
            'monthly_period': 'دوره ماهانه',
            'work_hours_total': 'مجموع ساعات کار',
            'leave_used': 'مرخصی استفاده شده',
            'leave_unused': 'مرخصی استفاده نشده',
            'overwork': 'اضافه‌کاری',
            'underwork': 'کسر کار',
            'lunch_break': 'استراحت ناهار',
            'work_type': 'نوع کار',
            'monthly_work_type': 'نوع ماه کاری',
            'calculation_result': 'نتیجه محاسبه',
            'payroll_calculations': 'محاسبات حقوق',

            // Database
            'database': 'پایگاه داده',
            'database_setup_required': 'راه‌اندازی دیتابیس مورد نیاز',
            'database_setup_message': 'دیتابیس سیستم حسابداری هنوز ایجاد نشده است. برای ادامه، دیتابیس را راه‌اندازی کنید.',
            'initialize_database': 'ایجاد دیتابیس',
            'skip_for_now': 'انصراف',
            'database_status': 'وضعیت دیتابیس',
            'refresh': 'بروزرسانی',
            'recreate_database': 'ایجاد مجدد دیتابیس',

            // Messages
            'confirm_delete': 'آیا مطمئن هستید که می‌خواهید این مورد را حذف کنید؟',
            'success_add': 'با موفقیت اضافه شد',
            'success_update': 'با موفقیت به‌روزرسانی شد',
            'success_delete': 'با موفقیت حذف شد',
            'error_occurred': 'خطایی رخ داد',
            'failed_to_load': 'بارگذاری ناموفق',
            'failed_to_save': 'ذخیره ناموفق',
            'failed_to_delete': 'حذف ناموفق',

            // Document types
            'note': 'یادداشت',
            'temporary': 'موقت',
            'permanent': 'دائم',

            // Account types
            'asset': 'دارایی',
            'liability': 'بدهی',
            'equity': 'حقوق صاحبان سهام',
            'revenue': 'درآمد',
            'expense': 'هزینه',

            // User roles
            'manager': 'مدیر',
            'staff': 'کارمند',

            // Common
            'cancel': 'انصراف',
            'save': 'ذخیره',
            'edit': 'ویرایش',
            'delete': 'حذف',
            'view': 'مشاهده',
            'active': 'فعال',
            'inactive': 'غیرفعال',
            'no_data': 'داده‌ای موجود نیست',
            'loading': 'در حال بارگذاری...',
            'language': 'زبان',
            'persian': 'فارسی',
            'english': 'English'
        },

        en: {
            // Navigation
            'dashboard': 'Dashboard',
            'accounts': 'Accounts',
            'documents': 'Accounting Documents',
            'inventory': 'Inventory',
            'sales': 'Sales',
            'purchases': 'Purchases',
            'payroll': 'Payroll',
            'reports': 'Reports',
            'users': 'Users',

            // Login
            'login_title': 'Accounting Management System',
            'login_subtitle': 'Sign in to your account',
            'username': 'Username',
            'password': 'Password',
            'signin': 'Sign in',
            'enter_username': 'Enter username',
            'enter_password': 'Enter password',

            // Dashboard
            'dashboard_title': 'Dashboard',
            'monthly_sales': 'Monthly Sales',
            'monthly_revenue': 'Monthly Revenue',
            'inventory_items': 'Inventory Items',
            'monthly_profit': 'Monthly Profit',
            'quick_actions': 'Quick Actions',
            'add_item': 'Add Item',
            'new_sale': 'New Sale',
            'new_purchase': 'New Purchase',
            'view_reports': 'View Reports',
            'recent_activity': 'Recent Activity',
            'no_recent_activity': 'No recent activity',

            // Accounts
            'accounts_management': 'Accounts Management',
            'accounts_list': 'Accounts List',
            'add_account': 'Add Account',
            'account_code': 'Account Code',
            'account_name': 'Account Name',
            'level': 'Level',
            'status': 'Status',
            'actions': 'Actions',

            // Documents
            'documents_management': 'Accounting Documents Management',
            'documents_list': 'Documents List',
            'new_document': 'New Document',
            'document_number': 'Document Number',
            'document_date': 'Document Date',
            'document_type': 'Document Type',
            'total_debit': 'Total Debit',
            'total_credit': 'Total Credit',

            // Inventory
            'inventory_management': 'Inventory Management',
            'inventory_list': 'Inventory List',
            'add_item_btn': 'Add Item',
            'item_code': 'Item Code',
            'item_name': 'Item Name',
            'unit': 'Unit',
            'stock': 'Stock',

            // Sales
            'sales_management': 'Sales Management',
            'sales_list': 'Sales List',
            'create_sale': 'Create New Sale',
            'invoice_number': 'Invoice Number',
            'date': 'Date',
            'customer': 'Customer',
            'total_amount': 'Total Amount',

            // Purchases
            'purchases_management': 'Purchases Management',
            'purchases_list': 'Purchases List',
            'create_purchase': 'Create New Purchase',
            'supplier': 'Supplier',

            // Payroll
            'payroll_management': 'Payroll Management',
            'employees_list': 'Employees List',
            'add_employee': 'Add Employee',
            'employee_code': 'Employee Code',
            'name': 'Name',
            'position': 'Position',
            'hire_date': 'Hire Date',

            // Reports
            'reports_title': 'Reports',
            'report_types': 'Report Types',
            'financial_report': 'Financial Report',
            'financial_report_desc': 'View financial statements like profit & loss and balance sheet.',
            'inventory_report': 'Inventory Report',
            'inventory_report_desc': 'Review inventory levels and stock movement.',
            'payroll_report': 'Payroll Report',
            'payroll_report_desc': 'View employee payroll details.',

            // Users
            'users_management': 'Users Management',
            'users_list': 'Users List',
            'add_user': 'Add User',
            'username_field': 'Username',
            'full_name': 'Full Name',
            'role': 'Role',

            // Form fields
            'description': 'Description',
            'search': 'Search',
            'price': 'Price',
            'quantity': 'Quantity',
            'unit_price': 'Unit Price',
            'discount': 'Discount',
            'tax': 'Tax',
            'address': 'Address',
            'phone': 'Phone',
            'email': 'Email',
            'salary': 'Salary',
            'department': 'Department',
            'overtime_hours': 'Overtime Hours',
            'bonus': 'Bonus',
            'deductions': 'Deductions',
            'gross_salary': 'Gross Salary',
            'net_salary': 'Net Salary',
            'attendance_date': 'Attendance Date',
            'hours_worked': 'Hours Worked',
            'overtime': 'Overtime',
            'salary_calculation': 'Salary Calculation',
            'work_calculation': 'Work Calculation',
            'monthly_period': 'Monthly Period',
            'work_hours_total': 'Total Work Hours',
            'leave_used': 'Leave Used',
            'leave_unused': 'Leave Unused',
            'overwork': 'Overwork',
            'underwork': 'Underwork',
            'lunch_break': 'Lunch Break',
            'work_type': 'Work Type',
            'monthly_work_type': 'Monthly Work Type',
            'calculation_result': 'Calculation Result',
            'payroll_calculations': 'Payroll Calculations',

            // Database
            'database': 'Database',
            'database_setup_required': 'Database Setup Required',
            'database_setup_message': 'The accounting system database has not been created yet. Please set up the database to continue.',
            'initialize_database': 'Initialize Database',
            'skip_for_now': 'Skip for Now',
            'database_status': 'Database Status',
            'refresh': 'Refresh',
            'recreate_database': 'Recreate Database',

            // Messages
            'confirm_delete': 'Are you sure you want to delete this item?',
            'success_add': 'Successfully added',
            'success_update': 'Successfully updated',
            'success_delete': 'Successfully deleted',
            'error_occurred': 'An error occurred',
            'failed_to_load': 'Failed to load',
            'failed_to_save': 'Failed to save',
            'failed_to_delete': 'Failed to delete',

            // Document types
            'note': 'Note',
            'temporary': 'Temporary',
            'permanent': 'Permanent',

            // Account types
            'asset': 'Asset',
            'liability': 'Liability',
            'equity': 'Equity',
            'revenue': 'Revenue',
            'expense': 'Expense',

            // User roles
            'manager': 'Manager',
            'staff': 'Staff',

            // Common
            'cancel': 'Cancel',
            'save': 'Save',
            'edit': 'Edit',
            'delete': 'Delete',
            'view': 'View',
            'active': 'Active',
            'inactive': 'Inactive',
            'no_data': 'No data available',
            'loading': 'Loading...',
            'language': 'Language',
            'persian': 'فارسی',
            'english': 'English'
        }
    },

    get(key) {
        return this.strings[this.current][key] || key;
    },

    setLanguage(lang) {
        this.current = lang;
        localStorage.setItem('language', lang);
        this.updateUI();
        this.updateDirection();
    },

    getLanguage() {
        return localStorage.getItem('language') || 'fa';
    },

    init() {
        this.current = this.getLanguage();
        this.updateUI();
        this.updateDirection();
    },

    updateDirection() {
        document.dir = this.current === 'fa' ? 'rtl' : 'ltr';
        document.documentElement.setAttribute('dir', this.current === 'fa' ? 'rtl' : 'ltr');
    },

    updateUI() {
        // Update all elements with data-translate attribute
        document.querySelectorAll('[data-translate]').forEach(element => {
            const key = element.getAttribute('data-translate');
            element.textContent = this.get(key);
        });

        // Update placeholders
        document.querySelectorAll('[data-translate-placeholder]').forEach(element => {
            const key = element.getAttribute('data-translate-placeholder');
            element.placeholder = this.get(key);
        });

        // Update titles
        document.querySelectorAll('[data-translate-title]').forEach(element => {
            const key = element.getAttribute('data-translate-title');
            element.title = this.get(key);
        });

        // Trigger custom event for modules to update their content
        window.dispatchEvent(new CustomEvent('languageChanged', { detail: this.current }));
    }
};