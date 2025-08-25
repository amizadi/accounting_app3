// Payroll Management Module
window.PayrollModule = {
    data: [],

    async load() {
        await this.fetchPayroll();
        this.render();
    },

    async fetchPayroll() {
        try {
            const response = await axios.get('/payroll');
            this.data = response.data;
        } catch (error) {
            console.error('Error fetching payroll:', error);
            Components.showAlert('Failed to load payroll data', 'error');
        }
    },

    render() {
        const content = document.getElementById('payrollContent');
        content.innerHTML = `
            <div class="px-4 py-6 sm:px-0">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-bold text-gray-900">Payroll Management</h2>
                    ${AuthUtils.hasManagerRole() ? `
                        <button id="addPayrollBtn" class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
                            <i data-feather="plus" class="w-4 h-4 mr-2"></i>Add Payroll Entry
                        </button>
                    ` : ''}
                </div>

                ${!AuthUtils.hasManagerRole() ? `
                    <div class="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
                        <div class="flex">
                            <div class="flex-shrink-0">
                                <i data-feather="info" class="h-5 w-5 text-yellow-400"></i>
                            </div>
                            <div class="ml-3">
                                <p class="text-sm text-yellow-700">
                                    Only managers can create, edit, or delete payroll entries.
                                </p>
                            </div>
                        </div>
                    </div>
                ` : ''}

                <!-- Payroll Summary -->
                <div class="grid grid-cols-1 gap-5 sm:grid-cols-4 mb-6">
                    <div class="bg-white overflow-hidden shadow rounded-lg">
                        <div class="p-5">
                            <div class="flex items-center">
                                <div class="flex-shrink-0">
                                    <i data-feather="users" class="h-6 w-6 text-gray-400"></i>
                                </div>
                                <div class="ml-5 w-0 flex-1">
                                    <dl>
                                        <dt class="text-sm font-medium text-gray-500 truncate">Total Entries</dt>
                                        <dd class="text-lg font-medium text-gray-900">${this.data.length}</dd>
                                    </dl>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white overflow-hidden shadow rounded-lg">
                        <div class="p-5">
                            <div class="flex items-center">
                                <div class="flex-shrink-0">
                                    <i data-feather="dollar-sign" class="h-6 w-6 text-gray-400"></i>
                                </div>
                                <div class="ml-5 w-0 flex-1">
                                    <dl>
                                        <dt class="text-sm font-medium text-gray-500 truncate">Total Gross Pay</dt>
                                        <dd class="text-lg font-medium text-gray-900">$${this.getTotalGrossPay().toFixed(2)}</dd>
                                    </dl>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white overflow-hidden shadow rounded-lg">
                        <div class="p-5">
                            <div class="flex items-center">
                                <div class="flex-shrink-0">
                                    <i data-feather="credit-card" class="h-6 w-6 text-gray-400"></i>
                                </div>
                                <div class="ml-5 w-0 flex-1">
                                    <dl>
                                        <dt class="text-sm font-medium text-gray-500 truncate">Total Net Pay</dt>
                                        <dd class="text-lg font-medium text-gray-900">$${this.getTotalNetPay().toFixed(2)}</dd>
                                    </dl>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white overflow-hidden shadow rounded-lg">
                        <div class="p-5">
                            <div class="flex items-center">
                                <div class="flex-shrink-0">
                                    <i data-feather="user-check" class="h-6 w-6 text-gray-400"></i>
                                </div>
                                <div class="ml-5 w-0 flex-1">
                                    <dl>
                                        <dt class="text-sm font-medium text-gray-500 truncate">Unique Employees</dt>
                                        <dd class="text-lg font-medium text-gray-900">${this.getUniqueEmployees()}</dd>
                                    </dl>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Filters -->
                <div class="bg-white shadow rounded-lg p-4 mb-6">
                    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label class="block text-sm font-medium text-gray-700">Search Employee</label>
                            <input type="text" id="searchInput" placeholder="Search by employee name or ID..." 
                                   class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700">Pay Period From</label>
                            <input type="date" id="dateFromFilter" 
                                   class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700">Pay Period To</label>
                            <input type="date" id="dateToFilter" 
                                   class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                        </div>
                    </div>
                </div>

                <!-- Payroll Table -->
                <div class="bg-white shadow rounded-lg">
                    <div id="payrollTable">
                        ${this.createPayrollTable()}
                    </div>
                </div>
            </div>
        `;

        // Add event listeners
        if (AuthUtils.hasManagerRole()) {
            document.getElementById('addPayrollBtn').addEventListener('click', () => this.showAddModal());
        }
        
        document.getElementById('searchInput').addEventListener('input', () => this.applyFilters());
        document.getElementById('dateFromFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('dateToFilter').addEventListener('change', () => this.applyFilters());
        
        feather.replace();
    },

    createPayrollTable() {
        const headers = ['Employee', 'Employee ID', 'Pay Period', 'Base Salary', 'Overtime', 'Gross Pay', 'Net Pay'];
        const actions = [
            { text: 'View', color: 'blue', onClick: 'PayrollModule.showViewModal' }
        ];

        if (AuthUtils.hasManagerRole()) {
            actions.push(
                { text: 'Edit', color: 'green', onClick: 'PayrollModule.showEditModal' },
                { text: 'Delete', color: 'red', onClick: 'PayrollModule.deletePayrollEntry' }
            );
        }

        const tableData = this.data.map(entry => ({
            id: entry.id,
            employee_name: entry.employee_name,
            employee_id: entry.employee_id,
            pay_period: `${formatDate(entry.pay_period_start)} - ${formatDate(entry.pay_period_end)}`,
            base_salary: `$${entry.base_salary.toFixed(2)}`,
            overtime: entry.overtime_hours > 0 ? `${entry.overtime_hours}h @ $${entry.overtime_rate.toFixed(2)}` : 'None',
            gross_pay: `$${entry.gross_pay.toFixed(2)}`,
            net_pay: `$${entry.net_pay.toFixed(2)}`
        }));

        return Components.createTable(headers, tableData, actions);
    },

    getTotalGrossPay() {
        return this.data.reduce((total, entry) => total + entry.gross_pay, 0);
    },

    getTotalNetPay() {
        return this.data.reduce((total, entry) => total + entry.net_pay, 0);
    },

    getUniqueEmployees() {
        const uniqueEmployees = new Set(this.data.map(entry => entry.employee_id));
        return uniqueEmployees.size;
    },

    applyFilters() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const dateFrom = document.getElementById('dateFromFilter').value;
        const dateTo = document.getElementById('dateToFilter').value;

        let filteredData = this.data;

        // Apply search filter
        if (searchTerm) {
            filteredData = filteredData.filter(entry => 
                entry.employee_name.toLowerCase().includes(searchTerm) ||
                entry.employee_id.toLowerCase().includes(searchTerm)
            );
        }

        // Apply date filters
        if (dateFrom) {
            const fromDate = new Date(dateFrom);
            filteredData = filteredData.filter(entry => 
                new Date(entry.pay_period_start) >= fromDate
            );
        }

        if (dateTo) {
            const toDate = new Date(dateTo);
            filteredData = filteredData.filter(entry => 
                new Date(entry.pay_period_end) <= toDate
            );
        }

        // Update table with filtered data
        const originalData = this.data;
        this.data = filteredData;
        document.getElementById('payrollTable').innerHTML = this.createPayrollTable();
        this.data = originalData;
        
        feather.replace();
    },

    showAddModal() {
        const fields = [
            { name: 'employee_name', type: 'text', label: 'Employee Name', required: true, placeholder: 'Enter employee name' },
            { name: 'employee_id', type: 'text', label: 'Employee ID', required: true, placeholder: 'Enter employee ID' },
            { name: 'base_salary', type: 'number', label: 'Base Salary', required: true, step: '0.01', min: '0', placeholder: '0.00' },
            { name: 'overtime_hours', type: 'number', label: 'Overtime Hours', step: '0.5', min: '0', placeholder: '0' },
            { name: 'overtime_rate', type: 'number', label: 'Overtime Rate per Hour', step: '0.01', min: '0', placeholder: '0.00' },
            { name: 'bonus', type: 'number', label: 'Bonus', step: '0.01', min: '0', placeholder: '0.00' },
            { name: 'deductions', type: 'number', label: 'Deductions', step: '0.01', min: '0', placeholder: '0.00' },
            { name: 'pay_period_start', type: 'date', label: 'Pay Period Start', required: true },
            { name: 'pay_period_end', type: 'date', label: 'Pay Period End', required: true }
        ];

        const modal = Components.createModal(
            'Add Payroll Entry',
            Components.createForm(fields, (data) => this.createPayrollEntry(data, modal), 'Add Entry'),
            'max-w-lg'
        );
    },

    showEditModal(entry) {
        const payrollEntry = this.data.find(p => p.id === entry.id);
        if (!payrollEntry) return;

        const fields = [
            { name: 'employee_name', type: 'text', label: 'Employee Name', required: true, placeholder: 'Enter employee name' },
            { name: 'employee_id', type: 'text', label: 'Employee ID', required: true, placeholder: 'Enter employee ID' },
            { name: 'base_salary', type: 'number', label: 'Base Salary', required: true, step: '0.01', min: '0', placeholder: '0.00' },
            { name: 'overtime_hours', type: 'number', label: 'Overtime Hours', step: '0.5', min: '0', placeholder: '0' },
            { name: 'overtime_rate', type: 'number', label: 'Overtime Rate per Hour', step: '0.01', min: '0', placeholder: '0.00' },
            { name: 'bonus', type: 'number', label: 'Bonus', step: '0.01', min: '0', placeholder: '0.00' },
            { name: 'deductions', type: 'number', label: 'Deductions', step: '0.01', min: '0', placeholder: '0.00' },
            { name: 'pay_period_start', type: 'date', label: 'Pay Period Start', required: true },
            { name: 'pay_period_end', type: 'date', label: 'Pay Period End', required: true }
        ];

        const modal = Components.createModal(
            'Edit Payroll Entry',
            Components.createForm(fields, (data) => this.updatePayrollEntry(payrollEntry.id, data, modal), 'Update Entry'),
            'max-w-lg'
        );

        // Pre-populate form fields
        setTimeout(() => {
            const form = modal.querySelector('form');
            form.employee_name.value = payrollEntry.employee_name || '';
            form.employee_id.value = payrollEntry.employee_id || '';
            form.base_salary.value = payrollEntry.base_salary || '';
            form.overtime_hours.value = payrollEntry.overtime_hours || '';
            form.overtime_rate.value = payrollEntry.overtime_rate || '';
            form.bonus.value = payrollEntry.bonus || '';
            form.deductions.value = payrollEntry.deductions || '';
            form.pay_period_start.value = payrollEntry.pay_period_start ? payrollEntry.pay_period_start.split('T')[0] : '';
            form.pay_period_end.value = payrollEntry.pay_period_end ? payrollEntry.pay_period_end.split('T')[0] : '';
        }, 10);
    },

    showViewModal(entry) {
        const payrollEntry = this.data.find(p => p.id === entry.id);
        if (!payrollEntry) return;

        const content = `
            <div class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <h4 class="font-medium text-gray-900">Employee Information</h4>
                        <p class="text-sm text-gray-600">Name: ${payrollEntry.employee_name}</p>
                        <p class="text-sm text-gray-600">Employee ID: ${payrollEntry.employee_id}</p>
                    </div>
                    <div>
                        <h4 class="font-medium text-gray-900">Pay Period</h4>
                        <p class="text-sm text-gray-600">From: ${formatDate(payrollEntry.pay_period_start)}</p>
                        <p class="text-sm text-gray-600">To: ${formatDate(payrollEntry.pay_period_end)}</p>
                    </div>
                </div>

                <div>
                    <h4 class="font-medium text-gray-900 mb-2">Pay Breakdown</h4>
                    <table class="w-full">
                        <tbody class="divide-y divide-gray-200">
                            <tr>
                                <td class="py-2 text-sm text-gray-600">Base Salary</td>
                                <td class="py-2 text-sm text-gray-900 text-right">$${payrollEntry.base_salary.toFixed(2)}</td>
                            </tr>
                            ${payrollEntry.overtime_hours > 0 ? `
                                <tr>
                                    <td class="py-2 text-sm text-gray-600">Overtime (${payrollEntry.overtime_hours} hrs @ $${payrollEntry.overtime_rate.toFixed(2)}/hr)</td>
                                    <td class="py-2 text-sm text-gray-900 text-right">$${(payrollEntry.overtime_hours * payrollEntry.overtime_rate).toFixed(2)}</td>
                                </tr>
                            ` : ''}
                            ${payrollEntry.bonus > 0 ? `
                                <tr>
                                    <td class="py-2 text-sm text-gray-600">Bonus</td>
                                    <td class="py-2 text-sm text-gray-900 text-right">$${payrollEntry.bonus.toFixed(2)}</td>
                                </tr>
                            ` : ''}
                            <tr class="border-t-2 border-gray-300">
                                <td class="py-2 text-sm font-medium text-gray-900">Gross Pay</td>
                                <td class="py-2 text-sm font-medium text-gray-900 text-right">$${payrollEntry.gross_pay.toFixed(2)}</td>
                            </tr>
                            ${payrollEntry.deductions > 0 ? `
                                <tr>
                                    <td class="py-2 text-sm text-red-600">Deductions</td>
                                    <td class="py-2 text-sm text-red-600 text-right">-$${payrollEntry.deductions.toFixed(2)}</td>
                                </tr>
                            ` : ''}
                            <tr class="border-t-2 border-gray-300 bg-gray-50">
                                <td class="py-2 text-base font-bold text-gray-900">Net Pay</td>
                                <td class="py-2 text-base font-bold text-gray-900 text-right">$${payrollEntry.net_pay.toFixed(2)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="bg-gray-50 p-3 rounded">
                    <p class="text-xs text-gray-500">
                        Created: ${formatDateTime(payrollEntry.created_at)}
                    </p>
                </div>
            </div>
        `;

        Components.createModal(`Payroll Entry - ${payrollEntry.employee_name}`, content, 'max-w-2xl');
    },

    async createPayrollEntry(data, modal) {
        try {
            await axios.post('/payroll', {
                ...data,
                base_salary: parseFloat(data.base_salary),
                overtime_hours: parseFloat(data.overtime_hours) || 0,
                overtime_rate: parseFloat(data.overtime_rate) || 0,
                bonus: parseFloat(data.bonus) || 0,
                deductions: parseFloat(data.deductions) || 0,
                pay_period_start: new Date(data.pay_period_start).toISOString(),
                pay_period_end: new Date(data.pay_period_end).toISOString()
            });
            
            Components.closeModal(modal);
            Components.showAlert('Payroll entry created successfully', 'success');
            await this.fetchPayroll();
            this.render();
        } catch (error) {
            console.error('Error creating payroll entry:', error);
            Components.showAlert(error.response?.data?.detail || 'Failed to create payroll entry', 'error');
        }
    },

    async updatePayrollEntry(entryId, data, modal) {
        try {
            await axios.put(`/payroll/${entryId}`, {
                ...data,
                base_salary: parseFloat(data.base_salary),
                overtime_hours: parseFloat(data.overtime_hours) || 0,
                overtime_rate: parseFloat(data.overtime_rate) || 0,
                bonus: parseFloat(data.bonus) || 0,
                deductions: parseFloat(data.deductions) || 0,
                pay_period_start: new Date(data.pay_period_start).toISOString(),
                pay_period_end: new Date(data.pay_period_end).toISOString()
            });
            
            Components.closeModal(modal);
            Components.showAlert('Payroll entry updated successfully', 'success');
            await this.fetchPayroll();
            this.render();
        } catch (error) {
            console.error('Error updating payroll entry:', error);
            Components.showAlert(error.response?.data?.detail || 'Failed to update payroll entry', 'error');
        }
    },

    async deletePayrollEntry(entry) {
        if (!confirm(`Are you sure you want to delete the payroll entry for ${entry.employee_name}?`)) {
            return;
        }

        try {
            await axios.delete(`/payroll/${entry.id}`);
            Components.showAlert('Payroll entry deleted successfully', 'success');
            await this.fetchPayroll();
            this.render();
        } catch (error) {
            console.error('Error deleting payroll entry:', error);
            Components.showAlert(error.response?.data?.detail || 'Failed to delete payroll entry', 'error');
        }
    }
};
// Payroll Management Module
window.PayrollModule = {
    data: [],
    employees: [],
    salaryCalculations: [],

    async load() {
        await Promise.all([
            this.fetchPayroll(),
            this.fetchEmployees(),
            this.fetchSalaryCalculations()
        ]);
        this.render();
        this.initializeEventListeners();
    },

    async fetchPayroll() {
        try {
            const response = await axios.get('/api/payroll');
            this.data = response.data;
        } catch (error) {
            console.error('Error fetching payroll:', error);
            Components.showAlert(Translations.get('failed_to_load'), 'error');
            this.data = [];
        }
    },

    async fetchEmployees() {
        try {
            const response = await axios.get('/api/payroll');
            this.employees = response.data;
        } catch (error) {
            console.error('Error fetching employees:', error);
            this.employees = [];
        }
    },

    async fetchSalaryCalculations() {
        try {
            const response = await axios.get('/api/salary/calculations');
            this.salaryCalculations = response.data;
        } catch (error) {
            console.error('Error fetching salary calculations:', error);
            this.salaryCalculations = [];
        }
    },

    initializeEventListeners() {
        const addBtn = document.getElementById('addEmployeeBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.showAddModal());
        }

        // Listen for language changes
        window.addEventListener('languageChanged', () => {
            this.render();
        });
    },

    render() {
        const employeesTableBody = document.getElementById('employeesTableBody');
        const calculationsTableBody = document.getElementById('calculationsTableBody');
        
        // Render employees table
        if (employeesTableBody) {
            if (this.data.length === 0) {
                employeesTableBody.innerHTML = `
                    <tr>
                        <td colspan="7" class="px-6 py-4 text-center text-sm text-gray-500">
                            ${Translations.get('no_data')}
                        </td>
                    </tr>
                `;
            } else {
                employeesTableBody.innerHTML = this.data.map(employee => `
                    <tr>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${employee.code}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${employee.first_name} ${employee.last_name}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${employee.position}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${new Date(employee.hire_date).toLocaleDateString()}</td>
                        <td class="px-6 py-4 whitespace-nowrap">
                            <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${employee.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                                ${employee.status === 'active' ? Translations.get('active') : Translations.get('inactive')}
                            </span>
                        </td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button onclick="PayrollModule.calculateSalary(${employee.id})" class="text-green-600 hover:text-green-900 mr-3">
                                محاسبه حقوق
                            </button>
                            <button onclick="PayrollModule.viewEmployee(${employee.id})" class="text-blue-600 hover:text-blue-900 mr-3">
                                ${Translations.get('view')}
                            </button>
                            <button onclick="PayrollModule.editEmployee(${employee.id})" class="text-indigo-600 hover:text-indigo-900 mr-3">
                                ${Translations.get('edit')}
                            </button>
                            <button onclick="PayrollModule.deleteEmployee(${employee.id})" class="text-red-600 hover:text-red-900">
                                ${Translations.get('delete')}
                            </button>
                        </td>
                    </tr>
                `).join('');
            }
        }

        // Render salary calculations table
        if (calculationsTableBody) {
            if (this.salaryCalculations.length === 0) {
                calculationsTableBody.innerHTML = `
                    <tr>
                        <td colspan="6" class="px-6 py-4 text-center text-sm text-gray-500">
                            هیچ محاسبه‌ای موجود نیست
                        </td>
                    </tr>
                `;
            } else {
                calculationsTableBody.innerHTML = this.salaryCalculations.map(calc => `
                    <tr>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${calc.employee_name}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${calc.month}/${calc.year}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${this.formatMinutes(calc.overwork_minutes)}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${this.formatMinutes(calc.underwork_minutes)}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${this.formatMinutes(calc.used_leave_minutes)}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button onclick="PayrollModule.viewCalculation(${calc.id})" class="text-blue-600 hover:text-blue-900 mr-3">
                                ${Translations.get('view')}
                            </button>
                            <button onclick="PayrollModule.deleteCalculation(${calc.id})" class="text-red-600 hover:text-red-900">
                                ${Translations.get('delete')}
                            </button>
                        </td>
                    </tr>
                `).join('');
            }
        }

        feather.replace();
    },

    formatMinutes(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}:${mins.toString().padStart(2, '0')}`;
    },

    showAddModal() {
        const fields = [
            { name: 'code', label: Translations.get('employee_code'), type: 'text', required: true },
            { name: 'first_name', label: Translations.get('name'), type: 'text', required: true },
            { name: 'last_name', label: 'Last Name', type: 'text', required: true },
            { name: 'position', label: Translations.get('position'), type: 'text', required: true },
            { name: 'hire_date', label: Translations.get('hire_date'), type: 'date', required: true },
            { name: 'base_salary', label: Translations.get('salary'), type: 'number', required: true, min: 0, step: 0.01 },
            { name: 'department', label: Translations.get('department'), type: 'text', required: false }
        ];

        const content = Components.createForm(fields, this.handleAdd.bind(this), Translations.get('save'));
        Components.createModal(Translations.get('add_employee'), content);
    },

    async handleAdd(formData) {
        try {
            await axios.post('/api/payroll', formData);
            Components.showAlert(Translations.get('success_add'), 'success');
            await this.fetchPayroll();
            this.render();
            
            // Close modal
            const modal = document.querySelector('.fixed.inset-0');
            if (modal) Components.closeModal(modal);
        } catch (error) {
            console.error('Error adding employee:', error);
            Components.showAlert(Translations.get('failed_to_save'), 'error');
        }
    },

    viewEmployee(id) {
        const employee = this.data.find(e => e.id === id);
        if (!employee) return;

        const content = `
            <div class="space-y-4">
                <div><strong>${Translations.get('employee_code')}:</strong> ${employee.code}</div>
                <div><strong>${Translations.get('name')}:</strong> ${employee.first_name} ${employee.last_name}</div>
                <div><strong>${Translations.get('position')}:</strong> ${employee.position}</div>
                <div><strong>${Translations.get('hire_date')}:</strong> ${new Date(employee.hire_date).toLocaleDateString()}</div>
                <div><strong>${Translations.get('salary')}:</strong> $${employee.base_salary.toFixed(2)}</div>
                <div><strong>${Translations.get('status')}:</strong> ${employee.status === 'active' ? Translations.get('active') : Translations.get('inactive')}</div>
                ${employee.department ? `<div><strong>${Translations.get('department')}:</strong> ${employee.department}</div>` : ''}
            </div>
        `;

        Components.createModal(`${employee.first_name} ${employee.last_name}`, content, 'max-w-2xl');
    },

    async editEmployee(id) {
        const employee = this.data.find(e => e.id === id);
        if (!employee) return;

        const fields = [
            { name: 'code', label: Translations.get('employee_code'), type: 'text', required: true, value: employee.code },
            { name: 'first_name', label: Translations.get('name'), type: 'text', required: true, value: employee.first_name },
            { name: 'last_name', label: 'Last Name', type: 'text', required: true, value: employee.last_name },
            { name: 'position', label: Translations.get('position'), type: 'text', required: true, value: employee.position },
            { name: 'hire_date', label: Translations.get('hire_date'), type: 'date', required: true, value: employee.hire_date },
            { name: 'base_salary', label: Translations.get('salary'), type: 'number', required: true, min: 0, step: 0.01, value: employee.base_salary },
            { name: 'department', label: Translations.get('department'), type: 'text', required: false, value: employee.department || '' }
        ];

        const content = Components.createForm(fields, (formData) => this.handleEdit(id, formData), Translations.get('save'));
        Components.createModal(`${Translations.get('edit')} ${employee.first_name} ${employee.last_name}`, content);
    },

    async handleEdit(id, formData) {
        try {
            await axios.put(`/api/payroll/${id}`, formData);
            Components.showAlert(Translations.get('success_update'), 'success');
            await this.fetchPayroll();
            this.render();
            
            // Close modal
            const modal = document.querySelector('.fixed.inset-0');
            if (modal) Components.closeModal(modal);
        } catch (error) {
            console.error('Error updating employee:', error);
            Components.showAlert(Translations.get('failed_to_save'), 'error');
        }
    },

    async deleteEmployee(id) {
        const employee = this.data.find(e => e.id === id);
        if (!employee) return;

        if (!confirm(Translations.get('confirm_delete'))) {
            return;
        }

        try {
            await axios.delete(`/api/payroll/${id}`);
            Components.showAlert(Translations.get('success_delete'), 'success');
            await this.fetchPayroll();
            this.render();
        } catch (error) {
            console.error('Error deleting employee:', error);
            Components.showAlert(Translations.get('failed_to_delete'), 'error');
        }
    },

    calculateSalary(employeeId) {
        const employee = this.data.find(e => e.id === employeeId);
        if (!employee) return;

        const content = `
            <form id="salaryCalculationForm" class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700">ماه</label>
                        <select name="month" required class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                            <option value="1">فروردین</option>
                            <option value="2">اردیبهشت</option>
                            <option value="3">خرداد</option>
                            <option value="4">تیر</option>
                            <option value="5">مرداد</option>
                            <option value="6">شهریور</option>
                            <option value="7">مهر</option>
                            <option value="8">آبان</option>
                            <option value="9">آذر</option>
                            <option value="10">دی</option>
                            <option value="11">بهمن</option>
                            <option value="12">اسفند</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700">سال</label>
                        <input type="number" name="year" value="${new Date().getFullYear()}" required class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700">ساعت کار</label>
                        <input type="number" name="work_hours" min="0" value="0" required class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700">دقیقه کار</label>
                        <input type="number" name="work_minutes" min="0" max="59" value="0" required class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                </div>
                
                <div class="grid grid-cols-3 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700">روزهای مرخصی</label>
                        <input type="number" name="used_leave_day" min="0" value="0" class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700">ساعات مرخصی</label>
                        <input type="number" name="used_leave_hour" min="0" value="0" class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700">دقایق مرخصی</label>
                        <input type="number" name="used_leave_min" min="0" max="59" value="0" class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700">ساعات استراحت ناهار</label>
                        <input type="number" name="lunch_breaks" min="0" value="1" class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700">نوع کار</label>
                        <select name="kind_of_work" class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                            <option value="1">نوع ۱ (۹ ساعته)</option>
                            <option value="2">نوع ۲ (۷:۲۰ ساعته)</option>
                        </select>
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700">نوع ماه کاری</label>
                    <select name="monthly_work_type" class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                        <option value="1">فروردین</option>
                        <option value="2">اردیبهشت</option>
                        <option value="3">خرداد</option>
                        <option value="4">تیر</option>
                        <option value="5">مرداد</option>
                        <option value="6">شهریور</option>
                        <option value="7">مهر</option>
                        <option value="8">آبان</option>
                        <option value="9">آذر</option>
                        <option value="10">دی</option>
                        <option value="11">بهمن</option>
                        <option value="12">اسفند</option>
                    </select>
                </div>
                
                <div class="flex justify-end space-x-3">
                    <button type="button" onclick="Components.closeModal()" class="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 ml-2">
                        ${Translations.get('cancel')}
                    </button>
                    <button type="submit" class="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-green-600 hover:bg-green-700">
                        محاسبه
                    </button>
                </div>
            </form>
        `;

        const modal = Components.createModal(`محاسبه حقوق - ${employee.first_name} ${employee.last_name}`, content, 'max-w-2xl');
        
        document.getElementById('salaryCalculationForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleSalaryCalculation(employeeId, e.target, modal);
        });
    },

    async handleSalaryCalculation(employeeId, form, modal) {
        try {
            const formData = new FormData(form);
            const data = {
                employee_id: employeeId,
                month: parseInt(formData.get('month')),
                year: parseInt(formData.get('year')),
                work_hours: parseInt(formData.get('work_hours')),
                work_minutes: parseInt(formData.get('work_minutes')),
                used_leave_day: parseInt(formData.get('used_leave_day')),
                used_leave_hour: parseInt(formData.get('used_leave_hour')),
                used_leave_min: parseInt(formData.get('used_leave_min')),
                lunch_breaks: parseInt(formData.get('lunch_breaks')),
                kind_of_work: parseInt(formData.get('kind_of_work')),
                monthly_work_type: parseInt(formData.get('monthly_work_type'))
            };

            const response = await axios.post('/api/salary/calculate', null, { params: data });
            
            Components.closeModal(modal);
            Components.showAlert('محاسبه حقوق با موفقیت انجام شد', 'success');
            
            // نمایش نتایج محاسبه
            this.showCalculationResult(response.data);
            
            // به‌روزرسانی لیست محاسبات
            await this.fetchSalaryCalculations();
            this.render();
            
        } catch (error) {
            console.error('Error calculating salary:', error);
            Components.showAlert('خطا در محاسبه حقوق', 'error');
        }
    },

    showCalculationResult(result) {
        const content = `
            <div class="space-y-4">
                <h4 class="text-lg font-medium text-gray-900">نتایج محاسبه حقوق</h4>
                
                <div class="bg-gray-50 p-4 rounded-lg">
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <strong>کارمند:</strong> ${result.employee_name}
                        </div>
                        <div>
                            <strong>ماه/سال:</strong> ${result.month}/${result.year}
                        </div>
                    </div>
                </div>
                
                <div class="space-y-3">
                    <div class="flex justify-between">
                        <span>مرخصی استفاده شده:</span>
                        <span class="font-medium">${result.data.used_leave_minutes}</span>
                    </div>
                    <div class="flex justify-between">
                        <span>مرخصی استفاده نشده:</span>
                        <span class="font-medium">${result.data.unused_leave_minutes}</span>
                    </div>
                    <div class="flex justify-between">
                        <span>اضافه کاری:</span>
                        <span class="font-medium text-green-600">${result.data.overwork_minutes}</span>
                    </div>
                    <div class="flex justify-between">
                        <span>کسر کار:</span>
                        <span class="font-medium text-red-600">${result.data.underwork_minutes}</span>
                    </div>
                </div>
            </div>
        `;

        Components.createModal('نتایج محاسبه', content, 'max-w-lg');
    },

    async viewCalculation(calculationId) {
        const calculation = this.salaryCalculations.find(c => c.id === calculationId);
        if (!calculation) return;

        const content = `
            <div class="space-y-4">
                <h4 class="text-lg font-medium text-gray-900">جزئیات محاسبه</h4>
                
                <div class="bg-gray-50 p-4 rounded-lg">
                    <div class="grid grid-cols-2 gap-4">
                        <div><strong>کارمند:</strong> ${calculation.employee_name}</div>
                        <div><strong>ماه/سال:</strong> ${calculation.month}/${calculation.year}</div>
                        <div><strong>روزهای کار:</strong> ${calculation.work_days}</div>
                        <div><strong>ساعات کار:</strong> ${calculation.work_hours}:${calculation.work_minutes}</div>
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div class="bg-blue-50 p-3 rounded">
                        <div class="text-sm text-blue-600">دقایق کار معتبر</div>
                        <div class="text-lg font-bold">${this.formatMinutes(calculation.valid_work_minutes)}</div>
                    </div>
                    <div class="bg-green-50 p-3 rounded">
                        <div class="text-sm text-green-600">اضافه کاری</div>
                        <div class="text-lg font-bold">${this.formatMinutes(calculation.overwork_minutes)}</div>
                    </div>
                    <div class="bg-red-50 p-3 rounded">
                        <div class="text-sm text-red-600">کسر کار</div>
                        <div class="text-lg font-bold">${this.formatMinutes(calculation.underwork_minutes)}</div>
                    </div>
                    <div class="bg-yellow-50 p-3 rounded">
                        <div class="text-sm text-yellow-600">مرخصی استفاده شده</div>
                        <div class="text-lg font-bold">${this.formatMinutes(calculation.used_leave_minutes)}</div>
                    </div>
                </div>
            </div>
        `;

        Components.createModal(`محاسبه ${calculation.employee_name}`, content, 'max-w-2xl');
    },

    async deleteCalculation(calculationId) {
        if (!confirm('آیا مطمئن هستید که می‌خواهید این محاسبه را حذف کنید؟')) {
            return;
        }

        try {
            await axios.delete(`/api/salary/calculation/${calculationId}`);
            Components.showAlert('محاسبه با موفقیت حذف شد', 'success');
            await this.fetchSalaryCalculations();
            this.render();
        } catch (error) {
            console.error('Error deleting calculation:', error);
            Components.showAlert('خطا در حذف محاسبه', 'error');
        }
    }
};
