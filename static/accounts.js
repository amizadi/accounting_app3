// ماژول مدیریت حساب‌ها
window.AccountsModule = {
    data: [],

    async load() {
        await this.fetchAccounts();
        this.render();
        this.initializeEventListeners();
    },

    async fetchAccounts() {
        try {
            const response = await axios.get('/api/accounts');
            this.data = response.data;
        } catch (error) {
            console.error('خطا در دریافت حساب‌ها:', error);
            Components.showAlert(Translations.get('error_loading_accounts'), 'error');
        }
    },

    render() {
        const content = document.getElementById('accountsContent');
        content.innerHTML = `
            <div class="px-4 py-6 sm:px-0" style="direction: ${Translations.get('direction_rtl')}">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-bold text-gray-900">${Translations.get('manage_accounts')}</h2>
                    ${AuthUtils.hasManagerRole() ? `
                        <button id="addAccountBtn" class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
                            <i data-feather="plus" class="w-4 h-4 ml-2"></i>${Translations.get('add_account_new')}
                        </button>
                    ` : ''}
                </div>

                <div class="bg-white shadow overflow-hidden sm:rounded-md">
                    <div class="px-4 py-3 bg-gray-50 border-b border-gray-200">
                        <div class="flex justify-between items-center">
                            <div class="flex-1 max-w-lg">
                                <input type="text" id="searchAccounts" placeholder="${Translations.get('search_accounts')}" 
                                       class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md">
                            </div>
                        </div>
                    </div>

                    <ul id="accountsList" class="divide-y divide-gray-200">
                        ${this.renderAccountsList()}
                    </ul>
                </div>
            </div>
        `;

        this.attachEventListeners();
        feather.replace();
    },

    renderAccountsList() {
        if (this.data.length === 0) {
            return `<li class="px-4 py-4 text-center text-sm text-gray-500">${Translations.get('no_data')}</li>`;
        }

        // مرتب‌سازی بر اساس کد حساب
        const sortedAccounts = [...this.data].sort((a, b) => a.code.localeCompare(b.code));

        return sortedAccounts.map(account => `
            <li class="px-4 py-4 hover:bg-gray-50">
                <div class="flex items-center justify-between">
                    <div class="flex-1">
                        <div class="flex items-center">
                            <div class="text-sm font-medium text-gray-900">
                                ${account.code} - ${account.name}
                            </div>
                            <span class="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium 
                                         ${account.account_type === 'asset' ? 'bg-green-100 text-green-800' :
                                           account.account_type === 'liability' ? 'bg-red-100 text-red-800' :
                                           account.account_type === 'equity' ? 'bg-blue-100 text-blue-800' :
                                           account.account_type === 'revenue' ? 'bg-purple-100 text-purple-800' :
                                           'bg-yellow-100 text-yellow-800'}">
                                ${this.getAccountTypeLabel(account.account_type)}
                            </span>
                        </div>
                        <div class="text-sm text-gray-500">
                            سطح ${account.level}
                            ${account.parent_id ? ` | حساب والد: ${this.getParentAccountName(account.parent_id)}` : ''}
                        </div>
                    </div>
                    <div class="flex items-center space-x-2">
                        ${account.is_active ? 
                            `<span class="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">${Translations.get('active')}</span>` :
                            `<span class="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">${Translations.get('inactive')}</span>`
                        }
                        ${AuthUtils.hasManagerRole() ? `
                            <button onclick="AccountsModule.editAccount(${account.id})" 
                                    class="text-indigo-600 hover:text-indigo-900 text-sm">
                                <i data-feather="edit" class="w-4 h-4"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            </li>
        `).join('');
    },

    getAccountTypeLabel(type) {
        const labels = {
            'asset': Translations.get('asset'),
            'liability': Translations.get('liability'),
            'equity': Translations.get('equity'),
            'revenue': Translations.get('revenue'),
            'expense': Translations.get('expense')
        };
        return labels[type] || type;
    },

    getParentAccountName(parentId) {
        const parent = this.data.find(acc => acc.id === parentId);
        return parent ? parent.name : Translations.get('unknown');
    },

    attachEventListeners() {
        // دکمه افزودن حساب جدید
        const addBtn = document.getElementById('addAccountBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.showAccountModal());
        }

        // جستجو
        const searchInput = document.getElementById('searchAccounts');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.searchAccounts(e.target.value));
        }
    },

    searchAccounts(searchTerm) {
        const filteredData = this.data.filter(account => 
            account.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            account.code.includes(searchTerm)
        );

        const listContainer = document.getElementById('accountsList');
        listContainer.innerHTML = this.renderFilteredAccounts(filteredData);
        feather.replace();
    },

    renderFilteredAccounts(accounts) {
        if (accounts.length === 0) {
            return `<li class="px-4 py-4 text-center text-sm text-gray-500">${Translations.get('no_data')}</li>`;
        }

        return accounts.map(account => `
            <li class="px-4 py-4 hover:bg-gray-50">
                <div class="flex items-center justify-between">
                    <div class="flex-1">
                        <div class="flex items-center">
                            <div class="text-sm font-medium text-gray-900">
                                ${account.code} - ${account.name}
                            </div>
                            <span class="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium 
                                         ${account.account_type === 'asset' ? 'bg-green-100 text-green-800' :
                                           account.account_type === 'liability' ? 'bg-red-100 text-red-800' :
                                           account.account_type === 'equity' ? 'bg-blue-100 text-blue-800' :
                                           account.account_type === 'revenue' ? 'bg-purple-100 text-purple-800' :
                                           'bg-yellow-100 text-yellow-800'}">
                                ${this.getAccountTypeLabel(account.account_type)}
                            </span>
                        </div>
                    </div>
                </div>
            </li>
        `).join('');
    },

    showAccountModal(account = null) {
        const isEdit = account !== null;
        const modalTitle = isEdit ? Translations.get('edit_account') : Translations.get('add_account_new');

        const parentOptions = this.data
            .filter(acc => !isEdit || acc.id !== account.id)
            .map(acc => `<option value="${acc.id}" ${isEdit && account.parent_id === acc.id ? 'selected' : ''}>
                ${acc.code} - ${acc.name}
            </option>`).join('');

        const modalHTML = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="accountModal">
                <div class="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white" style="direction: ${Translations.get('direction_rtl')}">
                    <div class="mt-3">
                        <h3 class="text-lg font-medium text-gray-900 text-center mb-4">${modalTitle}</h3>
                        <form id="accountForm" class="space-y-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700">${Translations.get('account_code')}</label>
                                <input type="text" id="accountCode" name="code" required
                                       value="${isEdit ? account.code : ''}"
                                       class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">${Translations.get('account_name')}</label>
                                <input type="text" id="accountName" name="name" required
                                       value="${isEdit ? account.name : ''}"
                                       class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">${Translations.get('document_type')}</label>
                                <select id="accountType" name="account_type" required
                                        class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                                    <option value="">${Translations.get('select_option')}</option>
                                    <option value="asset" ${isEdit && account.account_type === 'asset' ? 'selected' : ''}>${Translations.get('asset')}</option>
                                    <option value="liability" ${isEdit && account.account_type === 'liability' ? 'selected' : ''}>${Translations.get('liability')}</option>
                                    <option value="equity" ${isEdit && account.account_type === 'equity' ? 'selected' : ''}>${Translations.get('equity')}</option>
                                    <option value="revenue" ${isEdit && account.account_type === 'revenue' ? 'selected' : ''}>${Translations.get('revenue')}</option>
                                    <option value="expense" ${isEdit && account.account_type === 'expense' ? 'selected' : ''}>${Translations.get('expense')}</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">${Translations.get('parent_account')}</label>
                                <select id="parentAccount" name="parent_id"
                                        class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2">
                                    <option value="">${Translations.get('no_parent')}</option>
                                    ${parentOptions}
                                </select>
                            </div>
                            <div class="flex items-center">
                                <input type="checkbox" id="isActive" name="is_active" 
                                       ${!isEdit || account.is_active ? 'checked' : ''}
                                       class="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded">
                                <label for="isActive" class="mr-2 block text-sm text-gray-900">${Translations.get('active')}</label>
                            </div>
                            <div class="flex justify-end space-x-2 pt-4">
                                <button type="button" onclick="AccountsModule.closeModal()" 
                                        class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 ml-2">
                                    ${Translations.get('cancel')}
                                </button>
                                <button type="submit" 
                                        class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                                    ${isEdit ? Translations.get('edit') : Translations.get('save')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modalContainer').innerHTML = modalHTML;

        document.getElementById('accountForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAccountSubmit(isEdit, account?.id);
        });
    },

    async handleAccountSubmit(isEdit, accountId) {
        const formData = new FormData(document.getElementById('accountForm'));
        const accountData = {
            code: formData.get('code'),
            name: formData.get('name'),
            account_type: formData.get('account_type'),
            parent_id: formData.get('parent_id') || null,
            is_active: formData.has('is_active')
        };

        try {
            let response;
            if (isEdit) {
                response = await axios.put(`/api/accounts/${accountId}`, accountData);
            } else {
                response = await axios.post('/api/accounts', accountData);
            }

            Components.showAlert(
                isEdit ? Translations.get('success_edit') : Translations.get('success_add'), 
                'success'
            );

            this.closeModal();
            await this.fetchAccounts();
            this.render();
        } catch (error) {
            console.error('خطا در ذخیره حساب:', error);
            Components.showAlert(
                error.response?.data?.detail || Translations.get('failed_to_save'), 
                'error'
            );
        }
    },

    editAccount(accountId) {
        const account = this.data.find(acc => acc.id === accountId);
        if (account) {
            this.showAccountModal(account);
        }
    },

    closeModal() {
        document.getElementById('modalContainer').innerHTML = '';
    },

    getParentAccountOptions() {
         if (this.data.length === 0) {
            return '';
        }
        return this.data.map(acc => `<option value="${acc.id}">${acc.code} - ${acc.name}</option>`).join('');
    },

    // Function to show the add account modal
    showAddModal() {
        const fields = [
            { name: 'code', label: Translations.get('account_code'), type: 'text', required: true },
            { name: 'name', label: Translations.get('account_name'), type: 'text', required: true },
            { name: 'account_type', label: Translations.get('document_type'), type: 'select', required: true, 
              options: [
                { value: 'asset', text: Translations.get('asset') },
                { value: 'liability', text: Translations.get('liability') },
                { value: 'equity', text: Translations.get('equity') },
                { value: 'revenue', text: Translations.get('revenue') },
                { value: 'expense', text: Translations.get('expense') }
              ]
            },
            { name: 'parent_id', label: Translations.get('parent_account'), type: 'select', required: false,
              options: this.getParentAccountOptions()
            }
        ];

        const content = Components.createForm(fields, this.handleAdd.bind(this), Translations.get('save'));
        Components.createModal(Translations.get('add_account'), content);
    },

    // Function to handle the add account form submission
    async handleAdd(formData) {
        const accountData = {
            code: formData.get('code'),
            name: formData.get('name'),
            account_type: formData.get('account_type'),
            parent_id: formData.get('parent_id') || null,
            is_active: formData.has('is_active') // Assuming is_active is a checkbox
        };

        try {
            await axios.post('/api/accounts', accountData);
            Components.showAlert(Translations.get('success_add'), 'success');
            await this.fetchAccounts();
            this.render();

            // Close modal
            const modal = document.querySelector('.fixed.inset-0');
            if (modal) Components.closeModal(modal);
        } catch (error) {
            console.error('Error adding account:', error);
            Components.showAlert(Translations.get('failed_to_save'), 'error');
        }
    },

    initializeEventListeners() {
        const addBtn = document.getElementById('addAccountBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.showAccountModal());
        }

        // Listen for language changes
        window.addEventListener('languageChanged', () => {
            this.render();
        });
    }
};