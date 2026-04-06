// Mock data and categories
const CATEGORIES = [
    'Food', 'Transportation', 'Shopping', 'Entertainment', 
    'Salary', 'Freelance', 'Investment', 'Bills', 'Healthcare'
];

const MOCK_TRANSACTIONS = [
    { id: 1, date: '2024-01-15', amount: 75.50, category: 'Food', description: 'Dinner at restaurant', type: 'expense' },
    { id: 2, date: '2024-01-16', amount: 1200, category: 'Salary', description: 'Monthly salary', type: 'income' },
    { id: 3, date: '2024-01-17', amount: 45.99, category: 'Transportation', description: 'Uber ride', type: 'expense' },
    { id: 4, date: '2024-01-18', amount: 299.99, category: 'Shopping', description: 'New shoes', type: 'expense' },
    { id: 5, date: '2024-01-19', amount: 89.50, category: 'Food', description: 'Grocery shopping', type: 'expense' },
    { id: 6, date: '2024-01-20', amount: 250, category: 'Freelance', description: 'Web design project', type: 'income' },
    { id: 7, date: '2024-01-22', amount: 15.75, category: 'Food', description: 'Coffee', type: 'expense' },
    { id: 8, date: '2024-01-23', amount: 89.99, category: 'Entertainment', description: 'Movie tickets', type: 'expense' },
    { id: 9, date: '2024-01-25', amount: 600, category: 'Investment', description: 'Stock purchase', type: 'expense' },
    { id: 10, date: '2024-01-28', amount: 42.30, category: 'Transportation', description: 'Gas station', type: 'expense' },
    { id: 11, date: '2024-02-01', amount: 82.25, category: 'Food', description: 'Lunch meeting', type: 'expense' },
    { id: 12, date: '2024-02-03', amount: 1500, category: 'Salary', description: 'Bonus payment', type: 'income' },
    { id: 13, date: '2024-02-05', amount: 120, category: 'Bills', description: 'Electricity bill', type: 'expense' },
    { id: 14, date: '2024-02-07', amount: 350, category: 'Freelance', description: 'Logo design', type: 'income' }
];

// Utility functions
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
};

const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};

const generateId = () => Date.now();

// LocalStorage wrapper with fallback
class StorageManager {
    constructor(storageKey = 'financeTransactions') {
        this.storageKey = storageKey;
    }

    save(key, data) {
        try {
            localStorage.setItem(`${this.storageKey}_${key}`, JSON.stringify(data));
            return true;
        } catch (error) {
            console.warn('LocalStorage save failed:', error);
            return false;
        }
    }

    load(key, defaultValue = []) {
        try {
            const item = localStorage.getItem(`${this.storageKey}_${key}`);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.warn('LocalStorage load failed:', error);
            return defaultValue;
        }
    }

    clear(key) {
        try {
            localStorage.removeItem(`${this.storageKey}_${key}`);
        } catch (error) {
            console.warn('LocalStorage clear failed:', error);
        }
    }

    clearAll() {
        try {
            Object.keys(localStorage).forEach(key => {
                if (key.startsWith(this.storageKey + '_')) {
                    localStorage.removeItem(key);
                }
            });
        } catch (error) {
            console.warn('LocalStorage clearAll failed:', error);
        }
    }
}

const storage = new StorageManager();

// Role-Based Access Control
class RBAC {
    constructor() {
        this.currentRole = 'viewer';
        this.roles = {
            viewer: {
                canView: true,
                canAdd: false,
                canEdit: false,
                canDelete: false,
                uiElements: {
                    addButton: false,
                    editButtons: false,
                    deleteButtons: false
                }
            },
            admin: {
                canView: true,
                canAdd: true,
                canEdit: true,
                canDelete: true,
                uiElements: {
                    addButton: true,
                    editButtons: true,
                    deleteButtons: true
                }
            }
        };
    }

    setRole(role) {
        if (this.roles[role]) {
            this.currentRole = role;
            this.updateUI();
            this.updateRoleInfo();
            return true;
        }
        return false;
    }

    getRole() {
        return this.currentRole;
    }

    can(action) {
        return this.roles[this.currentRole][action];
    }

    updateUI() {
        const roleConfig = this.roles[this.currentRole].uiElements;
        
        // Toggle Add Button
        const addBtn = document.getElementById('addBtn');
        if (addBtn) {
            addBtn.style.display = roleConfig.addButton ? 'inline-flex' : 'none';
        }

        // Toggle Action Buttons in table (handled in table render)
        this.toggleActionButtons(roleConfig);
    }

    toggleActionButtons(config) {
        const actionBtns = document.querySelectorAll('.action-btn');
        actionBtns.forEach(btn => {
            const action = btn.dataset.action;
            btn.style.display = config[action] ? 'inline-block' : 'none';
        });
    }

    updateRoleInfo() {
        const roleInfo = document.getElementById('roleInfo');
        const roleData = this.roles[this.currentRole];
        const roleNames = {
            viewer: '👁️ Viewer Mode',
            admin: '⚙️ Admin Mode'
        };

        roleInfo.innerHTML = `
            <strong>${roleNames[this.currentRole]}</strong> - 
            ${roleData.canAdd ? 'Full access' : 'Read-only access'}
        `;
        
        roleInfo.className = `role-info ${this.currentRole}`;
    }
}

const rbac = new RBAC();

// UI Management and DOM manipulation
class UIManager {
    constructor() {
        this.initEventListeners();
        this.isModalOpen = false;
    }

    initEventListeners() {
        // Role toggle
        document.querySelectorAll('.toggle-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchRole(e.target.dataset.role);
            });
        });

        // Dark mode toggle
        document.getElementById('darkToggle').addEventListener('click', () => {
            this.toggleDarkMode();
        });

        // Filter events
        document.getElementById('clearFilters').addEventListener('click', () => {
            this.clearFilters();
        });

        document.getElementById('applyFilters').addEventListener('click', () => {
            appManager.applyFilters();
        });

        // Modal events
        document.getElementById('addBtn').addEventListener('click', () => {
            this.openModal('add');
        });

        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('modalOverlay').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.closeModal();
            }
        });

        // Form submit
        document.getElementById('transactionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            appManager.handleFormSubmit();
        });

        // Export
        document.getElementById('exportBtn').addEventListener('click', () => {
            appManager.exportToCSV();
        });

        // Filter inputs
        ['categoryFilter', 'typeFilter', 'dateFrom', 'dateTo'].forEach(id => {
            document.getElementById(id).addEventListener('change', () => {
                appManager.applyFilters();
            });
        });
    }

    switchRole(role) {
        rbac.setRole(role);
        
        // Update toggle buttons
        document.querySelectorAll('.toggle-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.role === role);
        });
    }

    toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        const icon = document.getElementById('darkToggle').querySelector('i');
        icon.className = document.body.classList.contains('dark-mode') 
            ? 'fas fa-sun' 
            : 'fas fa-moon';
        
        storage.save('darkMode', document.body.classList.contains('dark-mode'));
    }

    openModal(mode, transaction = null) {
        if (rbac.can('canAdd')) {
            const modalOverlay = document.getElementById('modalOverlay');
            const modalTitle = document.getElementById('modalTitle');
            
            modalTitle.textContent = mode === 'edit' ? 'Edit Transaction' : 'Add New Transaction';
            modalOverlay.classList.add('active');
            this.isModalOpen = true;
            
            if (mode === 'edit' && transaction) {
                this.populateForm(transaction);
            } else {
                this.resetForm();
            }
        }
    }

    closeModal() {
        document.getElementById('modalOverlay').classList.remove('active');
        this.isModalOpen = false;
        this.resetForm();
    }

    populateForm(transaction) {
        document.getElementById('formDate').value = transaction.date;
        document.getElementById('formAmount').value = transaction.amount;
        document.getElementById('formCategory').value = transaction.category;
        document.getElementById('formType').value = transaction.type;
        document.getElementById('formDescription').value = transaction.description;
    }

    resetForm() {
        document.getElementById('formDate').value = new Date().toISOString().split('T')[0];
        document.getElementById('formAmount').value = '';
        document.getElementById('formCategory').value = '';
        document.getElementById('formType').value = 'expense';
        document.getElementById('formDescription').value = '';
    }

    clearFilters() {
        ['categoryFilter', 'typeFilter', 'dateFrom', 'dateTo'].forEach(id => {
            document.getElementById(id).value = '';
        });
        appManager.applyFilters();
    }

    showEmptyState(show = true) {
        const tableWrapper = document.getElementById('tableWrapper');
        const emptyState = tableWrapper.querySelector('.empty-state');
        
        if (show) {
            tableWrapper.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-receipt empty-icon"></i>
                    <h3>No transactions found</h3>
                    <p>Try adjusting your filters or add new transactions (Admin only)</p>
                </div>
            `;
        }
    }

    updateTransactionCount(count) {
        document.getElementById('transactionCount').textContent = count;
    }
}

const uiManager = new UIManager();

// Insights and Chart Management
class InsightsManager {
    constructor() {
        this.chart = null;
        this.canvas = document.getElementById('categoryChart');
    }

    calculateInsights(transactions) {
        const expenses = transactions.filter(t => t.type === 'expense');
        const incomes = transactions.filter(t => t.type === 'income');
        
        // Category totals
        const categoryTotals = {};
        expenses.forEach(t => {
            categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
        });

        const highestCategory = Object.entries(categoryTotals).reduce((a, b) => 
            a[1] > b[1] ? a : b, ['', 0]
        );

        const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
        const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
        const netBalance = totalIncome - totalExpense;

        return {
            totalIncome: Math.round(totalIncome),
            totalExpense: Math.round(totalExpense),
            netBalance: Math.round(netBalance),
            highestSpendingCategory: highestCategory[0],
            highestSpendingAmount: Math.round(highestCategory[1]),
            transactionCount: transactions.length,
            avgTransaction: transactions.length ? Math.round((totalIncome + totalExpense) / transactions.length) : 0,
            categoryTotals
        };
    }

    renderInsights(insights) {
        const insightsGrid = document.getElementById('insightsGrid');
        insightsGrid.innerHTML = `
            <div class="insight-card total-expense">
                <div class="insight-number">$${insights.totalExpense.toLocaleString()}</div>
                <div>Total Expenses</div>
            </div>
            <div class="insight-card total-income">
                <div class="insight-number">$${insights.totalIncome.toLocaleString()}</div>
                <div>Total Income</div>
            </div>
            <div class="insight-card net-balance">
                <div class="insight-number">${insights.netBalance >= 0 ? '+' : ''}$${Math.abs(insights.netBalance).toLocaleString()}</div>
                <div>Net Balance</div>
            </div>
            <div class="insight-card transaction-count">
                <div class="insight-number">${insights.transactionCount}</div>
                <div>Transactions</div>
            </div>
        `;
    }

    updateChart(insights) {
        const ctx = this.canvas.getContext('2d');
        
        if (this.chart) {
            this.chart.destroy();
        }

        this.chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(insights.categoryTotals),
                datasets: [{
                    data: Object.values(insights.categoryTotals),
                    backgroundColor: [
                        '#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24',
                        '#f0932b', '#eb4d4b', '#6c5ce7', '#a29bfe',
                        '#fdcb6e', '#fd79a8'
                    ],
                    borderWidth: 0,
                    borderRadius: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }
}

const insightsManager = new InsightsManager();

// Main Application Manager
class AppManager {
    constructor() {
        this.transactions = [];
        this.filteredTransactions = [];
        this.editingTransaction = null;
        this.init();
    }

    async init() {
        await this.loadData();
        this.populateCategoryFilters();
        this.attachTableEventListeners();
        this.applyFilters();
        this.loadTheme();
    }

    async loadData() {
        // Load from storage or use mock data
        this.transactions = storage.load('transactions', MOCK_TRANSACTIONS);
    }

    populateCategoryFilters() {
        const categoryFilter = document.getElementById('categoryFilter');
        const formCategory = document.getElementById('formCategory');
        
        CATEGORIES.forEach(category => {
            const option1 = new Option(category, category);
            const option2 = option1.cloneNode(true);
            categoryFilter.appendChild(option1);
            formCategory.appendChild(option2);
        });
    }

    attachTableEventListeners() {
        // Delegate event listeners for dynamic table content
        document.getElementById('tableWrapper').addEventListener('click', (e) => {
            if (e.target.closest('.edit-btn')) {
                const id = parseInt(e.target.closest('.edit-btn').dataset.id);
                this.editTransaction(id);
            } else if (e.target.closest('.delete-btn')) {
                const id = parseInt(e.target.closest('.delete-btn').dataset.id);
                if (confirm('Are you sure you want to delete this transaction?')) {
                    this.deleteTransaction(id);
                }
            }
        });
    }

    applyFilters() {
        const filters = {
            category: document.getElementById('categoryFilter').value,
            type: document.getElementById('typeFilter').value,
            dateFrom: document.getElementById('dateFrom').value,
            dateTo: document.getElementById('dateTo').value
        };

        this.filteredTransactions = this.transactions.filter(transaction => {
            let match = true;

            if (filters.category && transaction.category !== filters.category) {
                match = false;
            }

            if (filters.type && transaction.type !== filters.type) {
                match = false;
            }

            if (filters.dateFrom && new Date(transaction.date) < new Date(filters.dateFrom)) {
                match = false;
            }

            if (filters.dateTo && new Date(transaction.date) > new Date(filters.dateTo)) {
                match = false;
            }

            return match;
        });

        this.renderTable();
        this.updateInsights();
        uiManager.updateTransactionCount(this.filteredTransactions.length);
    }

    renderTable() {
        const tableWrapper = document.getElementById('tableWrapper');
        
        if (this.filteredTransactions.length === 0) {
            uiManager.showEmptyState(true);
            return;
        }

        uiManager.showEmptyState(false);

        const recentTransactions = this.filteredTransactions.slice(0, 50);
        tableWrapper.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Amount</th>
                        ${rbac.can('canEdit') ? '<th>Actions</th>' : ''}
                    </tr>
                </thead>
                <tbody>
                    ${recentTransactions.map(t => `
                        <tr class="${t.type}">
                            <td>${formatDate(t.date)}</td>
                            <td>${t.description}</td>
                            <td><span class="category-tag">${t.category}</span></td>
                            <td class="amount ${t.type}">${formatCurrency(t.amount)}</td>
                            ${rbac.can('canEdit') ? `
                                <td class="actions">
                                    <button class="action-btn edit-btn" data-action="edit" data-id="${t.id}" title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="action-btn delete-btn" data-action="delete" data-id="${t.id}" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            ` : ''}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    updateInsights() {
        const insights = insightsManager.calculateInsights(this.filteredTransactions);
        insightsManager.renderInsights(insights);
        insightsManager.updateChart(insights);
    }

    handleFormSubmit() {
        const formData = {
            date: document.getElementById('formDate').value,
            amount: parseFloat(document.getElementById('formAmount').value),
            category: document.getElementById('formCategory').value,
            type: document.getElementById('formType').value,
            description: document.getElementById('formDescription').value
        };

        if (this.editingTransaction) {
            // Update existing transaction
            this.updateTransaction(this.editingTransaction.id, formData);
        } else {
            // Add new transaction
            this.addTransaction(formData);
        }

        uiManager.closeModal();
        this.applyFilters();
    }

    addTransaction(data) {
        const newTransaction = {
            ...data,
            id: generateId()
        };
        
        this.transactions.unshift(newTransaction);
        storage.save('transactions', this.transactions);
    }

    editTransaction(id) {
        this.editingTransaction = this.transactions.find(t => t.id === id);
        if (this.editingTransaction) {
            uiManager.openModal('edit', this.editingTransaction);
        }
    }

    updateTransaction(id, data) {
        const index = this.transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transactions[index] = { ...this.transactions[index], ...data };
            storage.save('transactions', this.transactions);
        }
    }

    deleteTransaction(id) {
        this.transactions = this.transactions.filter(t => t.id !== id);
        storage.save('transactions', this.transactions);
        this.applyFilters();
    }

    exportToCSV() {
        const headers = ['Date', 'Amount', 'Category', 'Type', 'Description'];
        const csvContent = [
            headers.join(','),
            ...this.filteredTransactions.map(t => 
                `"${t.date}","${t.amount}","${t.category}","${t.type}","${t.description.replace(/"/g, '""')}"`
            )
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `finance-transactions-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    }

    loadTheme() {
        const isDark = storage.load('darkMode', false);
        if (isDark) {
            document.body.classList.add('dark-mode');
            const icon = document.getElementById('darkToggle').querySelector('i');
            icon.className = 'fas fa-sun';
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.appManager = new AppManager();
});