
// Documents Management Module
window.DocumentsModule = {
    data: [],

    async load() {
        await this.fetchDocuments();
        this.render();
        this.initializeEventListeners();
    },

    async fetchDocuments() {
        try {
            const response = await axios.get('/documents');
            this.data = response.data;
        } catch (error) {
            console.error('Error fetching documents:', error);
            Components.showAlert('Failed to load documents data', 'error');
            this.data = [];
        }
    },

    initializeEventListeners() {
        const addBtn = document.getElementById('addDocumentBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.showAddModal());
        }

        // Listen for language changes
        window.addEventListener('languageChanged', () => {
            this.render();
        });
    },

    render() {
        const tableBody = document.getElementById('documentsTableBody');
        if (!tableBody) return;

        if (this.data.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="px-6 py-4 text-center text-sm text-gray-500">
                        ${Translations.get('no_data')}
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = this.data.map(doc => `
            <tr>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${doc.document_number}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${new Date(doc.document_date).toLocaleDateString()}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${doc.document_type}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${doc.status === 'permanent' ? 'bg-green-100 text-green-800' : doc.status === 'temporary' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}">
                        ${doc.status}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${doc.total_debit.toFixed(2)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${doc.total_credit.toFixed(2)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onclick="DocumentsModule.viewDocument(${doc.id})" class="text-blue-600 hover:text-blue-900 mr-3">
                        ${Translations.get('view')}
                    </button>
                    ${doc.status !== 'permanent' ? `
                        <button onclick="DocumentsModule.editDocument(${doc.id})" class="text-indigo-600 hover:text-indigo-900 mr-3">
                            ${Translations.get('edit')}
                        </button>
                        <button onclick="DocumentsModule.deleteDocument(${doc.id})" class="text-red-600 hover:text-red-900">
                            ${Translations.get('delete')}
                        </button>
                    ` : ''}
                </td>
            </tr>
        `).join('');

        feather.replace();
    },

    showAddModal() {
        const fields = [
            { name: 'document_number', label: Translations.get('document_number'), type: 'text', required: true },
            { name: 'document_date', label: Translations.get('document_date'), type: 'date', required: true },
            { name: 'document_type', label: Translations.get('document_type'), type: 'select', required: true, 
              options: [
                { value: 'note', text: 'Note' },
                { value: 'temporary', text: 'Temporary' },
                { value: 'permanent', text: 'Permanent' }
              ]
            },
            { name: 'description', label: 'Description', type: 'textarea', required: false }
        ];

        const content = Components.createForm(fields, this.handleAdd.bind(this), Translations.get('save'));
        Components.createModal(Translations.get('new_document'), content);
    },

    async handleAdd(formData) {
        try {
            await axios.post('/documents', formData);
            Components.showAlert('Document added successfully', 'success');
            await this.fetchDocuments();
            this.render();
            
            // Close modal
            const modal = document.querySelector('.fixed.inset-0');
            if (modal) Components.closeModal(modal);
        } catch (error) {
            console.error('Error adding document:', error);
            Components.showAlert(error.response?.data?.detail || 'Failed to add document', 'error');
        }
    },

    viewDocument(id) {
        const doc = this.data.find(d => d.id === id);
        if (!doc) return;

        const content = `
            <div class="space-y-4">
                <div><strong>${Translations.get('document_number')}:</strong> ${doc.document_number}</div>
                <div><strong>${Translations.get('document_date')}:</strong> ${new Date(doc.document_date).toLocaleDateString()}</div>
                <div><strong>${Translations.get('document_type')}:</strong> ${doc.document_type}</div>
                <div><strong>${Translations.get('status')}:</strong> ${doc.status}</div>
                <div><strong>${Translations.get('total_debit')}:</strong> ${doc.total_debit.toFixed(2)}</div>
                <div><strong>${Translations.get('total_credit')}:</strong> ${doc.total_credit.toFixed(2)}</div>
                ${doc.description ? `<div><strong>Description:</strong> ${doc.description}</div>` : ''}
            </div>
        `;

        Components.createModal(`${Translations.get('document_number')} #${doc.document_number}`, content, 'max-w-2xl');
    },

    async editDocument(id) {
        const doc = this.data.find(d => d.id === id);
        if (!doc) return;

        const fields = [
            { name: 'document_number', label: Translations.get('document_number'), type: 'text', required: true, value: doc.document_number },
            { name: 'document_date', label: Translations.get('document_date'), type: 'date', required: true, value: doc.document_date },
            { name: 'document_type', label: Translations.get('document_type'), type: 'select', required: true, value: doc.document_type,
              options: [
                { value: 'note', text: 'Note' },
                { value: 'temporary', text: 'Temporary' },
                { value: 'permanent', text: 'Permanent' }
              ]
            },
            { name: 'description', label: 'Description', type: 'textarea', required: false, value: doc.description || '' }
        ];

        const content = Components.createForm(fields, (formData) => this.handleEdit(id, formData), Translations.get('save'));
        Components.createModal(`${Translations.get('edit')} ${Translations.get('document_number')} #${doc.document_number}`, content);
    },

    async handleEdit(id, formData) {
        try {
            await axios.put(`/documents/${id}`, formData);
            Components.showAlert('Document updated successfully', 'success');
            await this.fetchDocuments();
            this.render();
            
            // Close modal
            const modal = document.querySelector('.fixed.inset-0');
            if (modal) Components.closeModal(modal);
        } catch (error) {
            console.error('Error updating document:', error);
            Components.showAlert(error.response?.data?.detail || 'Failed to update document', 'error');
        }
    },

    async deleteDocument(id) {
        const doc = this.data.find(d => d.id === id);
        if (!doc) return;

        if (!confirm(`Are you sure you want to delete document #${doc.document_number}?`)) {
            return;
        }

        try {
            await axios.delete(`/documents/${id}`);
            Components.showAlert('Document deleted successfully', 'success');
            await this.fetchDocuments();
            this.render();
        } catch (error) {
            console.error('Error deleting document:', error);
            Components.showAlert(error.response?.data?.detail || 'Failed to delete document', 'error');
        }
    }
};
