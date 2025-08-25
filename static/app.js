// Global application state
window.AppState = {
    user: null,
    token: null,
    currentTab: 'dashboard',
    databaseReady: false
};

// API configuration
axios.defaults.baseURL = '';

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing app...');
    initializeApp();
});

async function initializeApp() {
    try {
        console.log('App initialization started');

        // Initialize components
        Translations.init();

        // Check if DatabaseManager is available, if not wait for it
        let dbManager = null;
        if (typeof DatabaseManager !== 'undefined') {
            dbManager = DatabaseManager;
        } else {
            console.log('DatabaseManager not found, using fallback');
            // Fallback database check
            try {
                const response = await axios.get('/api/database/status');
                if (response.data.connected && response.data.initialized) {
                    window.AppState.databaseReady = true;
                }
            } catch (error) {
                console.log('Database status check failed:', error);
                window.AppState.databaseReady = false;
            }
        }

        // If we have DatabaseManager, use it
        if (dbManager) {
            const dbConnected = await dbManager.checkDatabaseStatus();
            window.AppState.databaseReady = dbConnected;

            if (!dbConnected) {
                console.log('Database not ready, showing setup');
                dbManager.showDatabaseSetup();
                return;
            }
        }

        // Database is ready, proceed with authentication
        const token = localStorage.getItem('token');
        if (token) {
            AppState.token = token;
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            await verifyToken();
        } else {
            showLoginScreen();
        }

        // Initialize event listeners
        initializeEventListeners();

    } catch (error) {
        console.error('Failed to initialize app:', error);
        showLoginScreen();
    }
}

function initializeEventListeners() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', handleTabClick);
    });
}

async function verifyToken() {
    try {
        const response = await axios.get('/api/auth/me');
        AppState.user = response.data;
        await showMainApp();
    } catch (error) {
        console.log('Token verification failed:', error);
        localStorage.removeItem('token');
        delete axios.defaults.headers.common['Authorization'];
        showLoginScreen();
    }
}

function showLoginScreen() {
    document.getElementById('loginScreen').style.display = 'block';
    document.querySelector('nav').style.display = 'none';
    document.querySelector('main').style.display = 'none';
}

async function showMainApp() {
    document.getElementById('loginScreen').style.display = 'none';
    document.querySelector('nav').style.display = 'block';
    document.querySelector('main').style.display = 'block';

    // Update UI
    updateUIForUserRole();

    // Check database status
    try {
        const response = await axios.get('/api/database/status');
        const isDatabaseReady = response.data.connected && response.data.initialized;
        window.AppState.databaseReady = isDatabaseReady;
    } catch (error) {
        console.error('Database check failed:', error);
        window.AppState.databaseReady = false;
    }

    // Update database status indicator
    updateNavigationState();

    if (window.AppState.databaseReady) {
        // Load dashboard data
        loadDashboard();
    }
}

function updateUIForUserRole() {
    const userRole = AppState.user?.role || 'staff';
    const userManagementTabs = document.querySelectorAll('.manager-only');

    if (userRole === 'manager' || userRole === 'admin') {
        userManagementTabs.forEach(tab => tab.classList.remove('hidden'));
    } else {
        userManagementTabs.forEach(tab => tab.classList.add('hidden'));
    }
}

function updateNavigationState() {
    const allTabs = document.querySelectorAll('.nav-tab');
    const dashboardTab = document.getElementById('dashboardTab');

    allTabs.forEach(tab => {
        if (!window.AppState.databaseReady && tab !== dashboardTab) {
            tab.classList.add('opacity-50', 'cursor-not-allowed');
            tab.setAttribute('title', 'ابتدا دیتابیس را راه‌اندازی کنید');
        } else {
            tab.classList.remove('opacity-50', 'cursor-not-allowed');
            tab.removeAttribute('title');
        }
    });

    // Add database status indicator
    const statusIndicator = document.getElementById('databaseStatusIndicator');
    if (statusIndicator) {
        statusIndicator.remove();
    }

    if (!window.AppState.databaseReady) {
        const indicator = document.createElement('div');
        indicator.id = 'databaseStatusIndicator';
        indicator.className = 'fixed top-16 left-4 bg-yellow-500 text-white px-3 py-2 rounded-md text-sm font-medium z-40';
        indicator.innerHTML = '<i data-feather="alert-triangle" class="w-4 h-4 inline mr-1"></i>دیتابیس راه‌اندازی نشده';
        document.body.appendChild(indicator);
        feather.replace();
    }
}

async function handleLogin(event) {
    event.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    if (!username || !password) {
        showNotification('لطفاً نام کاربری و رمز عبور را وارد کنید', 'error');
        return;
    }

    try {
        const response = await axios.post('/api/auth/login', {
            username: username,
            password: password
        });

        const { access_token, user } = response.data;

        AppState.token = access_token;
        AppState.user = user;

        localStorage.setItem('token', access_token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

        await showMainApp();
        showNotification('ورود موفقیت‌آمیز', 'success');

    } catch (error) {
        console.error('Login failed:', error);
        let errorMessage = 'خطا در ورود';

        if (error.response) {
            errorMessage = error.response.data.detail || 'نام کاربری یا رمز عبور اشتباه است';
        }

        showNotification(errorMessage, 'error');
    }
}

function logout() {
    AppState.user = null;
    AppState.token = null;
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    showLoginScreen();
}

function hideMainApplication() {
    const mainApp = document.getElementById('app');
    const loginScreen = document.getElementById('loginScreen');

    if (mainApp) mainApp.style.display = 'none';
    if (loginScreen) loginScreen.style.display = 'none';

    // Show a basic message until connection is established
    if (!document.getElementById('connectionRequiredMessage')) {
        document.body.insertAdjacentHTML('beforeend', `
            <div id="connectionRequiredMessage" class="fixed inset-0 bg-gray-100 flex items-center justify-center">
                <div class="text-center">
                    <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <h2 class="text-xl font-semibold text-gray-800">در حال بررسی اتصال دیتابیس...</h2>
                    <p class="text-gray-600 mt-2">لطفاً منتظر بمانید</p>
                </div>
            </div>
        `);
    }
}

function handleTabClick(event) {
    event.preventDefault();

    // Check if database is ready
    if (!window.AppState.databaseReady) {
        showNotification('لطفا ابتدا دیتابیس را راه‌اندازی کنید', 'warning');
        return;
    }

    const tabId = event.currentTarget.id.replace('Tab', '');
    switchTab(tabId);
}

function switchTab(tabName) {
    // Update active tab
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('bg-blue-700');
        tab.classList.add('hover:bg-blue-600');
    });

    const activeTab = document.getElementById(tabName + 'Tab');
    if (activeTab) {
        activeTab.classList.add('bg-blue-700');
        activeTab.classList.remove('hover:bg-blue-600');
    }

    // Hide all content sections
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });

    // Show selected content
    const contentSection = document.getElementById(tabName + 'Content');
    if (contentSection) {
        contentSection.classList.remove('hidden');
    }

    // Load data for specific tabs
    AppState.currentTab = tabName;
    loadTabData(tabName);
}

async function loadTabData(tabName) {
    try {
        switch (tabName) {
            case 'dashboard':
                await loadDashboard();
                break;
            case 'inventory':
                if (typeof window.InventoryModule !== 'undefined') {
                    await window.InventoryModule.load();
                }
                break;
            case 'sales':
                if (typeof window.SalesModule !== 'undefined') {
                    await window.SalesModule.load();
                }
                break;
            case 'purchases':
                if (typeof window.PurchasesModule !== 'undefined') {
                    await window.PurchasesModule.load();
                }
                break;
            case 'payroll':
                if (typeof window.PayrollModule !== 'undefined') {
                    await window.PayrollModule.load();
                }
                break;
            case 'reports':
                if (typeof window.ReportsModule !== 'undefined') {
                    await window.ReportsModule.load();
                }
                break;
            case 'users':
                if (typeof window.UsersModule !== 'undefined') {
                    await window.UsersModule.load();
                }
                break;
        }
    } catch (error) {
        console.error(`Error loading ${tabName} data:`, error);
    }
}

async function loadDashboard() {
    try {
        const [statsResponse, activityResponse] = await Promise.all([
            axios.get('/api/dashboard/stats'),
            axios.get('/api/dashboard/recent-activity')
        ]);

        updateDashboardStats(statsResponse.data);
        updateRecentActivity(activityResponse.data);

    } catch (error) {
        console.error('Error loading dashboard:', error);
        showNotification('خطا در بارگذاری داشبورد', 'error');
    }
}

function updateDashboardStats(stats) {
    const elements = {
        'totalSales': stats.total_sales || 0,
        'totalRevenue': stats.total_revenue || 0,
        'inventoryItems': stats.inventory_count || 0,
        'activeEmployees': stats.active_employees || 0
    };

    Object.entries(elements).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            if (id.includes('Revenue') || id.includes('Sales')) {
                element.textContent = formatCurrency(value);
            } else {
                element.textContent = value.toLocaleString();
            }
        }
    });
}

function updateRecentActivity(activities) {
    const container = document.getElementById('recentActivityList');
    if (!container) return;

    if (!activities || activities.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-4">فعالیت اخیری وجود ندارد</p>';
        return;
    }

    container.innerHTML = activities.map(activity => `
        <div class="flex items-center justify-between py-2 border-b border-gray-200 last:border-b-0">
            <div>
                <p class="text-sm font-medium">${activity.description}</p>
                <p class="text-xs text-gray-500">${formatDateTime(activity.created_at)}</p>
            </div>
            <span class="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                ${activity.type}
            </span>
        </div>
    `).join('');
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 p-4 rounded-md shadow-lg z-50 ${
        type === 'success' ? 'bg-green-500 text-white' :
        type === 'error' ? 'bg-red-500 text-white' :
        type === 'warning' ? 'bg-yellow-500 text-white' :
        'bg-blue-500 text-white'
    }`;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Utility functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('fa-IR', {
        style: 'currency',
        currency: 'IRR'
    }).format(amount);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('fa-IR');
}

function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('fa-IR');
}

// Translations module
const Translations = {
    current: 'fa',
    init: () => { 
        console.log('Translations initialized.'); 
    },
    setLanguage: (lang) => { 
        console.log(`Language set to: ${lang}`); 
        Translations.current = lang;
    },
    get: (key) => {
        const translations = {
            'monthly_sales': 'فروش ماهانه',
            'monthly_revenue': 'درآمد ماهانه',
            'inventory_items': 'اقلام انبار',
            'active_employees': 'پرسنل فعال',
            'no_recent_activity': 'فعالیت اخیری وجود ندارد',
            'database_setup_required': 'نیاز به تنظیمات دیتابیس',
        };
        return translations[key] || key;
    },
    translatePage: () => {
        document.querySelectorAll('[data-translate]').forEach(el => {
            const key = el.getAttribute('data-translate');
            el.textContent = Translations.get(key);
        });
    }
};

// Mock for modules if they don't exist
if (typeof window.InventoryModule === 'undefined') window.InventoryModule = { load: async () => {}, showAddModal: () => {} };
if (typeof window.SalesModule === 'undefined') window.SalesModule = { load: async () => {}, showAddModal: () => {} };
if (typeof window.PurchasesModule === 'undefined') window.PurchasesModule = { load: async () => {}, showAddModal: () => {} };
if (typeof window.PayrollModule === 'undefined') window.PayrollModule = { load: async () => {} };
if (typeof window.ReportsModule === 'undefined') window.ReportsModule = { load: async () => {} };
if (typeof window.UsersModule === 'undefined') window.UsersModule = { load: async () => {} };

// Placeholder for feather icons
if (typeof feather === 'undefined') {
    window.feather = {
        replace: () => { console.log('Feather icons replaced.'); }
    };
}

// Removed original showDatabaseManagementPanel and integrated its logic into initializeApp if DatabaseManager is not available
// Removed original updateDashboard and integrated its logic into updateDashboardStats
// Removed original loadRecentActivity and integrated its logic into updateRecentActivity
// Removed original showError, showSuccess, formatCurrency, formatDate, formatDateTime and kept updated versions
// Removed original showNotification and kept updated version
// Removed original Translations module and kept updated version
// Removed original module mocks and kept updated versions
// Removed original feather icons placeholder and kept updated version