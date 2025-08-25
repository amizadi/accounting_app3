// Database Connection Manager Module
window.DatabaseConnectionManager = {
    connectionConfig: null,
    isConnected: false,

    // Initialize the connection manager
    async init() {
        await this.loadStoredConfig();
        const isConnected = await this.testConnection();

        if (!isConnected) {
            this.showConnectionSetupModal();
        } else {
            this.isConnected = true;
            this.hideConnectionSetupModal();
        }

        return isConnected;
    },

    // Load stored connection configuration
    async loadStoredConfig() {
        try {
            const stored = localStorage.getItem('database_connection_config');
            if (stored) {
                this.connectionConfig = JSON.parse(stored);
            }
        } catch (error) {
            console.error('Error loading stored config:', error);
            this.connectionConfig = null;
        }
    },

    // Save connection configuration
    saveConfig(config) {
        try {
            this.connectionConfig = config;
            localStorage.setItem('database_connection_config', JSON.stringify(config));
        } catch (error) {
            console.error('Error saving config:', error);
        }
    },

    // Test database connection with detailed error handling
    async testConnection(config = null) {
        const testConfig = config || this.connectionConfig;

        if (!testConfig) {
            return { success: false, error: 'تنظیمات اتصال وجود ندارد' };
        }

        try {
            const response = await axios.post('/api/database/test-connection', testConfig);
            return { 
                success: response.data.success, 
                message: response.data.message,
                error: response.data.success ? null : response.data.message
            };
        } catch (error) {
            console.error('Database connection test failed:', error);
            
            // Parse error details
            let errorMessage = 'خطای ناشناخته در اتصال';
            
            if (error.response) {
                const status = error.response.status;
                const data = error.response.data;
                
                switch (status) {
                    case 400:
                        errorMessage = data.detail || 'اطلاعات ارسالی نامعتبر است';
                        break;
                    case 500:
                        errorMessage = data.detail || 'خطای داخلی سرور';
                        break;
                    case 503:
                        errorMessage = 'سرور دیتابیس در دسترس نیست';
                        break;
                    default:
                        errorMessage = data.detail || `خطای HTTP ${status}`;
                }
            } else if (error.request) {
                errorMessage = 'عدم دسترسی به سرور - لطفاً اتصال اینترنت را بررسی کنید';
            }
            
            return { success: false, error: errorMessage };
        }
    },

    // Create the connection setup modal
    createConnectionSetupModal() {
        return `
            <div id="databaseConnectionModal" class="fixed inset-0 bg-gray-900 bg-opacity-75 overflow-y-auto h-full w-full z-50">
                <div class="relative top-20 mx-auto p-6 border w-11/12 max-w-lg shadow-xl rounded-lg bg-white">
                    <div class="text-center">
                        <div class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4">
                            <i data-feather="database" class="w-8 h-8 text-red-600"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">تنظیمات اتصال دیتابیس</h3>
                        <p class="text-sm text-gray-600 mb-6">
                            برای ادامه کار، لطفاً اطلاعات اتصال دیتابیس را وارد کنید.
                        </p>

                        <!-- Connection Form -->
                        <form id="databaseConnectionForm" class="text-left space-y-4">
                            <div>
                                <label for="dbHost" class="block text-sm font-medium text-gray-700 mb-1">میزبان (Host)</label>
                                <input type="text" id="dbHost" name="host" required
                                    class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="localhost یا آدرس IP سرور">
                            </div>

                            <div>
                                <label for="dbPort" class="block text-sm font-medium text-gray-700 mb-1">پورت (Port)</label>
                                <input type="number" id="dbPort" name="port" required
                                    class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="5432" value="5432">
                            </div>

                            <div>
                                <label for="dbUsername" class="block text-sm font-medium text-gray-700 mb-1">نام کاربری</label>
                                <input type="text" id="dbUsername" name="username" required
                                    class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="نام کاربری دیتابیس">
                            </div>

                            <div>
                                <label for="dbPassword" class="block text-sm font-medium text-gray-700 mb-1">رمز عبور</label>
                                <input type="password" id="dbPassword" name="password" required
                                    class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="رمز عبور دیتابیس">
                            </div>

                            <div>
                                <label for="dbName" class="block text-sm font-medium text-gray-700 mb-1">نام دیتابیس</label>
                                <input type="text" id="dbName" name="database" required
                                    class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="نام دیتابیس">
                            </div>

                            <!-- Status Message -->
                            <div id="connectionStatusMessage" class="mt-4 p-3 rounded-md hidden">
                                <!-- پیغام وضعیت اینجا نمایش داده می‌شود -->
                            </div>

                            <!-- Action Buttons -->
                            <div class="flex space-x-4 rtl:space-x-reverse mt-6">
                                <button type="submit" id="testConnectionBtn" 
                                    class="flex-1 px-6 py-3 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors">
                                    <i data-feather="zap" class="w-5 h-5 inline-block ml-2"></i>
                                    تست و ذخیره اتصال
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;
    },

    // Show the connection setup modal
    showConnectionSetupModal() {
        // Remove existing modal if any
        this.hideConnectionSetupModal();

        const modalHtml = this.createConnectionSetupModal();
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Populate form with existing config if available
        if (this.connectionConfig) {
            document.getElementById('dbHost').value = this.connectionConfig.host || '';
            document.getElementById('dbPort').value = this.connectionConfig.port || '5432';
            document.getElementById('dbUsername').value = this.connectionConfig.username || '';
            document.getElementById('dbName').value = this.connectionConfig.database || '';
        }

        // Add event listeners
        this.setupModalEventListeners();
        feather.replace();
    },

    // Hide the connection setup modal
    hideConnectionSetupModal() {
        const modal = document.getElementById('databaseConnectionModal');
        if (modal) {
            modal.remove();
        }
    },

    // Setup modal event listeners
    setupModalEventListeners() {
        const form = document.getElementById('databaseConnectionForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleConnectionSubmit();
        });
    },

    // Handle connection form submission
    async handleConnectionSubmit() {
        const submitBtn = document.getElementById('testConnectionBtn');
        const statusMessage = document.getElementById('connectionStatusMessage');

        // Validate form data
        const formData = new FormData(document.getElementById('databaseConnectionForm'));
        const config = {
            host: formData.get('host')?.trim(),
            port: parseInt(formData.get('port')),
            username: formData.get('username')?.trim(),
            password: formData.get('password'),
            database: formData.get('database')?.trim()
        };

        // Basic validation
        if (!config.host || !config.username || !config.password || !config.database) {
            this.showStatusMessage('لطفاً تمام فیلدهای الزامی را پر کنید.', 'error');
            return;
        }

        if (isNaN(config.port) || config.port <= 0 || config.port > 65535) {
            this.showStatusMessage('پورت باید عددی بین 1 تا 65535 باشد.', 'error');
            return;
        }

        // Disable submit button
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i data-feather="loader" class="w-5 h-5 inline-block ml-2 animate-spin"></i>در حال تست اتصال...';

        try {
            // Test the connection
            const result = await this.testConnection(config);

            if (result.success) {
                // Save configuration
                this.saveConfig(config);
                this.isConnected = true;

                // Show success message
                this.showStatusMessage('✅ ' + result.message || 'اتصال با موفقیت برقرار شد!', 'success');

                // Start database initialization
                await this.initializeDatabase();

            } else {
                this.showStatusMessage('❌ ' + result.error, 'error');
            }

        } catch (error) {
            console.error('Connection test error:', error);
            this.showStatusMessage('❌ خطای غیرمنتظره: ' + error.message, 'error');
        } finally {
            // Re-enable submit button
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i data-feather="zap" class="w-5 h-5 inline-block ml-2"></i>تست و ذخیره اتصال';
            feather.replace();
        }
    },

    // Show status message
    showStatusMessage(message, type) {
        const statusDiv = document.getElementById('connectionStatusMessage');
        statusDiv.className = `mt-4 p-3 rounded-md ${
            type === 'success' ? 'bg-green-50 border border-green-200 text-green-800' :
            type === 'error' ? 'bg-red-50 border border-red-200 text-red-800' :
            'bg-blue-50 border border-blue-200 text-blue-800'
        }`;
        statusDiv.innerHTML = `
            <div class="flex items-center">
                <i data-feather="${type === 'success' ? 'check-circle' : type === 'error' ? 'x-circle' : 'info'}" 
                   class="w-5 h-5 mr-2"></i>
                <span>${message}</span>
            </div>
        `;
        statusDiv.classList.remove('hidden');
        feather.replace();
    },

    // Initialize database tables after successful connection
    async initializeDatabase() {
        const statusMessage = document.getElementById('connectionStatusMessage');
        
        try {
            this.showStatusMessage('🔄 در حال ایجاد جداول دیتابیس...', 'info');
            
            const response = await axios.post('/api/database/initialize');
            
            if (response.data.success) {
                this.showStatusMessage('✅ دیتابیس با موفقیت آماده شد!', 'success');
                
                // Hide modal and reload app after a short delay
                setTimeout(() => {
                    this.hideConnectionSetupModal();
                    window.location.reload();
                }, 2000);
                
            } else {
                this.showStatusMessage('❌ خطا در ایجاد جداول: ' + response.data.message, 'error');
            }
            
        } catch (error) {
            console.error('Database initialization error:', error);
            let errorMsg = 'خطا در ایجاد جداول دیتابیس';
            
            if (error.response?.data?.detail) {
                errorMsg = error.response.data.detail;
            }
            
            this.showStatusMessage('❌ ' + errorMsg, 'error');
        }
    },

    // Check if user should access main app
    canAccessMainApp() {
        return this.isConnected;
    }
};