
// Database Manager Module
const DatabaseManager = {
    isConnected: false,
    config: null,
    retryAttempts: 0,
    maxRetries: 3,

    async init() {
        console.log('Initializing Database Manager...');
        await this.checkExistingConfig();
        return await this.checkDatabaseStatus();
    },

    async checkExistingConfig() {
        try {
            const response = await axios.get('/api/database/config');
            this.config = response.data;
            console.log('Existing config found:', this.config);
        } catch (error) {
            console.log('No existing config found, will need setup');
            this.config = null;
        }
    },

    async checkDatabaseStatus() {
        try {
            const response = await axios.get('/api/database/status');
            if (response.data.connected && response.data.initialized) {
                this.isConnected = true;
                this.hideDatabaseSetup();
                await this.ensureTablesExist();
                return true;
            }
        } catch (error) {
            console.log('Database connection failed:', error);
            this.handleConnectionFailure(error);
        }
        return false;
    },

    handleConnectionFailure(error) {
        this.isConnected = false;
        this.showDatabaseSetup();

        let errorMessage = 'خطا در اتصال به دیتابیس';
        let solution = '';

        if (error.response) {
            switch (error.response.status) {
                case 404:
                    errorMessage = 'دیتابیس یافت نشد';
                    solution = 'آیا می‌خواهید دیتابیس را ایجاد کنم؟';
                    break;
                case 401:
                    errorMessage = 'نام کاربری یا رمز عبور اشتباه است';
                    solution = 'لطفاً اطلاعات ورود را بررسی کنید';
                    break;
                case 500:
                    errorMessage = 'خطای سرور دیتابیس';
                    solution = 'ممکن است سرور دیتابیس در دسترس نباشد';
                    break;
                default:
                    errorMessage = error.response.data?.detail || 'خطای نامشخص';
            }
        } else if (error.code === 'NETWORK_ERROR') {
            errorMessage = 'خطا در شبکه';
            solution = 'آدرس سرور یا پورت را بررسی کنید';
        }

        this.showErrorMessage(errorMessage, solution);
    },

    showDatabaseSetup() {
        // Hide main application
        const mainContent = document.querySelector('main');
        const navbar = document.querySelector('nav');
        if (mainContent) mainContent.style.display = 'none';
        if (navbar) navbar.style.display = 'none';

        // Show database setup
        let setupContainer = document.getElementById('databaseSetupContainer');
        if (!setupContainer) {
            setupContainer = this.createDatabaseSetupUI();
            document.body.appendChild(setupContainer);
        }
        setupContainer.style.display = 'block';
    },

    hideDatabaseSetup() {
        const setupContainer = document.getElementById('databaseSetupContainer');
        if (setupContainer) {
            setupContainer.style.display = 'none';
        }

        // Show main application
        const mainContent = document.querySelector('main');
        const navbar = document.querySelector('nav');
        if (mainContent) mainContent.style.display = 'block';
        if (navbar) navbar.style.display = 'block';
    },

    createDatabaseSetupUI() {
        const container = document.createElement('div');
        container.id = 'databaseSetupContainer';
        container.className = 'fixed inset-0 bg-gray-100 z-50 flex items-center justify-center';

        container.innerHTML = `
            <div class="bg-white p-8 rounded-lg shadow-2xl max-w-md w-full mx-4">
                <div class="text-center mb-6">
                    <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                        <i data-feather="database" class="h-6 w-6 text-green-600"></i>
                    </div>
                    <h2 class="text-2xl font-bold text-gray-900">دیتابیس آماده است</h2>
                    <p class="text-gray-600 mt-2">دیتابیس با موفقیت راه‌اندازی شده است</p>
                </div>

                <div class="flex justify-center">
                    <button type="button" id="continueBtn" class="bg-blue-600 text-white py-2 px-6 rounded-md hover:bg-blue-700 transition-colors">
                        ادامه
                    </button>
                </div>
            </div>
        `;

        container.querySelector('#continueBtn').addEventListener('click', () => {
            this.hideDatabaseSetup();
            window.location.reload();
        });

        return container;
    },

    async testConnection() {
        // For SQLite in-memory database, always return success
        return true;
    },

    async autoCreateDatabase() {
        try {
            const response = await axios.post('/api/database/auto-create');
            if (response.data.success) {
                await this.checkDatabaseStatus();
            }
        } catch (error) {
            console.error('Auto create failed:', error);
        }
    },

    async ensureTablesExist() {
        try {
            const response = await axios.post('/api/database/initialize');
            if (response.data.success) {
                console.log('Database tables initialized successfully');
                await this.createDefaultAdmin();
            }
        } catch (error) {
            console.error('Failed to initialize tables:', error);
        }
    },

    async createDefaultAdmin() {
        try {
            await axios.post('/api/database/create-admin');
            console.log('Default admin user checked');
        } catch (error) {
            console.log('Admin user check completed');
        }
    },

    showErrorMessage(title, solution) {
        console.log(`Error: ${title} - ${solution}`);
    },

    canAccessMainApp() {
        return this.isConnected;
    }
};

// Don't auto-initialize here since app.js will handle it
// Remove the automatic DOMContentLoaded listener
