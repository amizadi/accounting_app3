
// ماژول مدیریت پرسنل
window.EmployeesModule = {
    data: [],
    selectedEmployee: null,

    async load() {
        await this.fetchEmployees();
        this.render();
    },

    async fetchEmployees() {
        try {
            const response = await axios.get('/api/employees');
            this.data = response.data;
        } catch (error) {
            console.error('خطا در دریافت پرسنل:', error);
            Components.showAlert('خطا در بارگذاری اطلاعات پرسنل', 'error');
        }
    },

    render() {
        const content = document.getElementById('employeesContent');
        content.innerHTML = `
            <div class="px-4 py-6 sm:px-0" style="direction: rtl;">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-bold text-gray-900">مدیریت پرسنل</h2>
                    ${AuthUtils.hasManagerRole() ? `
                        <button id="addEmployeeBtn" class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
                            <i data-feather="plus" class="w-4 h-4 ml-2"></i>افزودن پرسنل جدید
                        </button>
                    ` : ''}
                </div>

                <div class="bg-white shadow overflow-hidden sm:rounded-md">
                    <div class="px-4 py-3 bg-gray-50 border-b border-gray-200">
                        <div class="flex justify-between items-center">
                            <div class="flex-1 max-w-lg">
                                <input type="text" id="searchEmployees" placeholder="جستجو در پرسنل..." 
                                       class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md">
                            </div>
                        </div>
                    </div>
                    
                    <ul id="employeesList" class="divide-y divide-gray-200">
                        ${this.renderEmployeesList()}
                    </ul>
                </div>
            </div>
        `;

        this.attachEventListeners();
        feather.replace();
    },

    renderEmployeesList() {
        if (this.data.length === 0) {
            return '<li class="px-4 py-4 text-center text-gray-500">پرسنلی یافت نشد</li>';
        }

        return this.data.map(employee => `
            <li class="px-4 py-4 hover:bg-gray-50">
                <div class="flex items-center justify-between">
                    <div class="flex-1">
                        <div class="flex items-center">
                            <div class="text-sm font-medium text-gray-900">
                                ${employee.first_name} ${employee.last_name}
                            </div>
                            <span class="mr-2 text-sm text-gray-500">
                                (کد: ${employee.code})
                            </span>
                        </div>
                        <div class="text-sm text-gray-500">
                            ${employee.position} | استخدام: ${new Date(employee.hire_date).toLocaleDateString('fa-IR')}
                        </div>
                        <div class="text-sm text-gray-500">
                            حقوق پایه: ${employee.base_salary.toLocaleString('fa-IR')} تومان
                        </div>
                    </div>
                    <div class="flex items-center space-x-2">
                        ${employee.status === 'active' ? 
                            '<span class="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">فعال</span>' :
                            '<span class="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">غیرفعال</span>'
                        }
                        <button onclick="EmployeesModule.viewAttendance(${employee.id})" 
                                class="text-blue-600 hover:text-blue-900 text-sm mr-2">
                            <i data-feather="clock" class="w-4 h-4"></i>
                        </button>
                        <button onclick="EmployeesModule.viewDecrees(${employee.id})" 
                                class="text-purple-600 hover:text-purple-900 text-sm mr-2">
                            <i data-feather="file" class="w-4 h-4"></i>
                        </button>
                        ${AuthUtils.hasManagerRole() ? `
                            <button onclick="EmployeesModule.editEmployee(${employee.id})" 
                                    class="text-indigo-600 hover:text-indigo-900 text-sm mr-2">
                                <i data-feather="edit" class="w-4 h-4"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            </li>
        `).join('');
    },

    attachEventListeners() {
        // دکمه افزودن پرسنل جدید
        const addBtn = document.getElementById('addEmployeeBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.showEmployeeModal());
        }

        // جستجو
        const searchInput = document.getElementById('searchEmployees');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.searchEmployees(e.target.value));
        }
    },

    searchEmployees(searchTerm) {
        const filteredData = this.data.filter(employee => 
            `${employee.first_name} ${employee.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.code.includes(searchTerm) ||
            employee.position.toLowerCase().includes(searchTerm.toLowerCase())
        );
        
        const listContainer = document.getElementById('employeesList');
        listContainer.innerHTML = this.renderFilteredEmployees(filteredData);
        feather.replace();
    },

    renderFilteredEmployees(employees) {
        if (employees.length === 0) {
            return '<li class="px-4 py-4 text-center text-gray-500">پرسنلی یافت نشد</li>';
        }

        return employees.map(employee => `
            <li class="px-4 py-4 hover:bg-gray-50">
                <div class="flex items-center justify-between">
                    <div class="flex-1">
                        <div class="text-sm font-medium text-gray-900">
                            ${employee.first_name} ${employee.last_name} (کد: ${employee.code})
                        </div>
                        <div class="text-sm text-gray-500">
                            ${employee.position}
                        </div>
                    </div>
                </div>
            </li>
        `).join('');
    },

    showEmployeeModal(employee = null) {
        const isEdit = employee !== null;
        const modalTitle = isEdit ? 'ویرایش پرسنل' : 'افزودن پرسنل جدید';
        
        const modalHTML = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="employeeModal">
                <div class="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white" style="direction: rtl;">
                    <div class="mt-3">
                        <h3 class="text-lg font-medium text-gray-900 text-center mb-4">${modalTitle}</h3>
                        <form id="employeeForm" class="space-y-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700">کد پرسنلی</label>
                                <input type="text" id="employeeCode" name="code" required
                                       value="${isEdit ? employee.code : ''}"
                                       class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                            </div>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700">نام</label>
                                    <input type="text" id="firstName" name="first_name" required
                                           value="${isEdit ? employee.first_name : ''}"
                                           class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                                </div>
                                <div>
                                    <label class="block text-sm font-medium text-gray-700">نام خانوادگی</label>
                                    <input type="text" id="lastName" name="last_name" required
                                           value="${isEdit ? employee.last_name : ''}"
                                           class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                                </div>
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">سمت</label>
                                <input type="text" id="position" name="position" required
                                       value="${isEdit ? employee.position : ''}"
                                       class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">تاریخ استخدام</label>
                                <input type="date" id="hireDate" name="hire_date" required
                                       value="${isEdit ? employee.hire_date : ''}"
                                       class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">حقوق پایه (تومان)</label>
                                <input type="number" id="baseSalary" name="base_salary" required min="0"
                                       value="${isEdit ? employee.base_salary : ''}"
                                       class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">وضعیت</label>
                                <select id="status" name="status" required
                                        class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                                    <option value="active" ${isEdit && employee.status === 'active' ? 'selected' : ''}>فعال</option>
                                    <option value="inactive" ${isEdit && employee.status === 'inactive' ? 'selected' : ''}>غیرفعال</option>
                                    <option value="terminated" ${isEdit && employee.status === 'terminated' ? 'selected' : ''}>اخراج شده</option>
                                </select>
                            </div>
                            <div class="flex justify-end space-x-2 pt-4">
                                <button type="button" onclick="EmployeesModule.closeModal()" 
                                        class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 ml-2">
                                    انصراف
                                </button>
                                <button type="submit" 
                                        class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                                    ${isEdit ? 'ویرایش' : 'افزودن'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modalContainer').innerHTML = modalHTML;
        
        document.getElementById('employeeForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEmployeeSubmit(isEdit, employee?.id);
        });
    },

    async handleEmployeeSubmit(isEdit, employeeId) {
        const formData = new FormData(document.getElementById('employeeForm'));
        const employeeData = {
            code: formData.get('code'),
            first_name: formData.get('first_name'),
            last_name: formData.get('last_name'),
            position: formData.get('position'),
            hire_date: formData.get('hire_date'),
            base_salary: parseFloat(formData.get('base_salary')),
            status: formData.get('status')
        };

        try {
            let response;
            if (isEdit) {
                response = await axios.put(`/api/employees/${employeeId}`, employeeData);
            } else {
                response = await axios.post('/api/employees', employeeData);
            }

            Components.showAlert(
                isEdit ? 'اطلاعات پرسنل با موفقیت ویرایش شد' : 'پرسنل جدید با موفقیت افزوده شد', 
                'success'
            );
            
            this.closeModal();
            await this.fetchEmployees();
            this.render();
        } catch (error) {
            console.error('خطا در ذخیره اطلاعات پرسنل:', error);
            Components.showAlert(
                error.response?.data?.detail || 'خطا در ذخیره اطلاعات', 
                'error'
            );
        }
    },

    async viewAttendance(employeeId) {
        try {
            const response = await axios.get(`/api/employees/${employeeId}/attendance`);
            const attendance = response.data;
            const employee = this.data.find(emp => emp.id === employeeId);
            
            this.showAttendanceModal(employee, attendance);
        } catch (error) {
            console.error('خطا در دریافت حضور و غیاب:', error);
            Components.showAlert('خطا در بارگذاری اطلاعات حضور و غیاب', 'error');
        }
    },

    showAttendanceModal(employee, attendance) {
        const attendanceRows = attendance.map(record => `
            <tr>
                <td class="px-4 py-2 border">${new Date(record.date).toLocaleDateString('fa-IR')}</td>
                <td class="px-4 py-2 border">${record.time_in || '-'}</td>
                <td class="px-4 py-2 border">${record.time_out || '-'}</td>
                <td class="px-4 py-2 border">${record.hours_worked}</td>
                <td class="px-4 py-2 border">${record.overtime_hours}</td>
            </tr>
        `).join('');

        const modalHTML = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="attendanceModal">
                <div class="relative top-10 mx-auto p-5 border w-3/4 max-w-4xl shadow-lg rounded-md bg-white" style="direction: rtl;">
                    <div class="mt-3">
                        <h3 class="text-lg font-medium text-gray-900 text-center mb-4">
                            حضور و غیاب - ${employee.first_name} ${employee.last_name}
                        </h3>
                        <div class="overflow-x-auto">
                            <table class="min-w-full border-collapse border border-gray-300">
                                <thead>
                                    <tr class="bg-gray-50">
                                        <th class="px-4 py-2 border text-right">تاریخ</th>
                                        <th class="px-4 py-2 border text-right">ساعت ورود</th>
                                        <th class="px-4 py-2 border text-right">ساعت خروج</th>
                                        <th class="px-4 py-2 border text-right">ساعات کار</th>
                                        <th class="px-4 py-2 border text-right">اضافه کاری</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${attendanceRows || '<tr><td colspan="5" class="px-4 py-2 text-center text-gray-500">رکوردی یافت نشد</td></tr>'}
                                </tbody>
                            </table>
                        </div>
                        <div class="flex justify-center mt-4">
                            <button onclick="EmployeesModule.closeModal()" 
                                    class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400">
                                بستن
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modalContainer').innerHTML = modalHTML;
    },

    async viewDecrees(employeeId) {
        try {
            const response = await axios.get(`/api/employees/${employeeId}/decrees`);
            const decrees = response.data;
            const employee = this.data.find(emp => emp.id === employeeId);
            
            this.showDecreesModal(employee, decrees);
        } catch (error) {
            console.error('خطا در دریافت احکام:', error);
            Components.showAlert('خطا در بارگذاری اطلاعات احکام', 'error');
        }
    },

    showDecreesModal(employee, decrees) {
        const decreeRows = decrees.map(decree => `
            <tr>
                <td class="px-4 py-2 border">${new Date(decree.effective_date).toLocaleDateString('fa-IR')}</td>
                <td class="px-4 py-2 border">${this.getDecreeTypeLabel(decree.decree_type)}</td>
                <td class="px-4 py-2 border">${decree.new_data}</td>
                <td class="px-4 py-2 border">${decree.description || '-'}</td>
            </tr>
        `).join('');

        const modalHTML = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="decreesModal">
                <div class="relative top-10 mx-auto p-5 border w-3/4 max-w-4xl shadow-lg rounded-md bg-white" style="direction: rtl;">
                    <div class="mt-3">
                        <h3 class="text-lg font-medium text-gray-900 text-center mb-4">
                            احکام پرسنلی - ${employee.first_name} ${employee.last_name}
                        </h3>
                        <div class="overflow-x-auto">
                            <table class="min-w-full border-collapse border border-gray-300">
                                <thead>
                                    <tr class="bg-gray-50">
                                        <th class="px-4 py-2 border text-right">تاریخ اجرا</th>
                                        <th class="px-4 py-2 border text-right">نوع حکم</th>
                                        <th class="px-4 py-2 border text-right">اطلاعات جدید</th>
                                        <th class="px-4 py-2 border text-right">توضیحات</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${decreeRows || '<tr><td colspan="4" class="px-4 py-2 text-center text-gray-500">حکمی یافت نشد</td></tr>'}
                                </tbody>
                            </table>
                        </div>
                        <div class="flex justify-center mt-4">
                            <button onclick="EmployeesModule.closeModal()" 
                                    class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400">
                                بستن
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modalContainer').innerHTML = modalHTML;
    },

    getDecreeTypeLabel(type) {
        const labels = {
            'salary_change': 'تغییر حقوق',
            'position_change': 'تغییر سمت',
            'promotion': 'ارتقاء',
            'bonus': 'پاداش',
            'deduction': 'کسورات'
        };
        return labels[type] || type;
    },

    editEmployee(employeeId) {
        const employee = this.data.find(emp => emp.id === employeeId);
        if (employee) {
            this.showEmployeeModal(employee);
        }
    },

    closeModal() {
        document.getElementById('modalContainer').innerHTML = '';
    }
};
