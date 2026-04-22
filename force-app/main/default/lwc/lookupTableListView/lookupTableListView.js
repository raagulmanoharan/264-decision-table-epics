import { LightningElement } from 'lwc';
import { subscribe, createMessageContext } from 'lightning/messageService';
import PROTOTYPE_BAR_CHANNEL from '@salesforce/messageChannel/PrototypeBarChannel__c';

const COLUMNS_BASE = [
    {
        label: 'Name',
        fieldName: 'recordUrl',
        type: 'url',
        typeAttributes: { label: { fieldName: 'name' }, target: '_self' },
        sortable: true
    },
    { label: 'Type', fieldName: 'usageType', sortable: true },
    { label: 'Data Source', fieldName: 'dataSource', sortable: true },
    {
        label: 'Status',
        fieldName: 'status',
        sortable: true
    },
    {
        label: 'Last Refresh',
        fieldName: 'lastRefresh',
        type: 'date',
        typeAttributes: { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' },
        sortable: true
    },
    {
        label: 'Current Activity',
        fieldName: 'currentActivity',
        sortable: true
    }
];

const STATUS_CELL_ATTRS = {
    iconName: { fieldName: 'statusIcon' },
    iconPosition: 'left',
    iconAlternativeText: { fieldName: 'status' }
};

const ACTIVITY_CELL_ATTRS = {
    iconName: { fieldName: 'activityIcon' },
    iconPosition: 'left',
    iconAlternativeText: { fieldName: 'currentActivity' }
};

const DUMMY_DATA = [
    { id: '1', name: 'Auto Insurance Premium', usageType: 'Decision Table', dataSource: 'CSV Upload', status: 'Active', lastRefresh: '2026-04-20T14:30:00.000Z', currentActivity: 'Refresh Complete', recordUrl: '#' },
    { id: '2', name: 'Home Insurance Rating', usageType: 'Decision Table', dataSource: 'Single Object', status: 'Active', lastRefresh: '2026-04-19T09:15:00.000Z', currentActivity: 'Refresh Complete', recordUrl: '#' },
    { id: '3', name: 'Credit Score Mapping', usageType: 'Decision Table', dataSource: 'Multiple Objects', status: 'Draft', lastRefresh: null, currentActivity: '', recordUrl: '#' },
    { id: '4', name: 'Product Eligibility Matrix', usageType: 'Decision Matrix', dataSource: '', status: 'Active', lastRefresh: '2026-04-18T16:45:00.000Z', currentActivity: 'Refresh Complete', recordUrl: '#' },
    { id: '5', name: 'Discount Schedule', usageType: 'Decision Table', dataSource: 'CSV Upload', status: 'Active', lastRefresh: '2026-04-17T11:00:00.000Z', currentActivity: 'Refresh Complete', recordUrl: '#' },
    { id: '6', name: 'Territory Assignment Rules', usageType: 'Decision Table', dataSource: 'Context Definition', status: 'Inactive', lastRefresh: '2026-03-10T08:20:00.000Z', currentActivity: 'Refresh Failed', recordUrl: '#' },
    { id: '7', name: 'Shipping Rate Table', usageType: 'Decision Table', dataSource: 'CSV Upload', status: 'Active', lastRefresh: '2026-04-15T13:00:00.000Z', currentActivity: 'Refresh Complete', recordUrl: '#' },
    { id: '8', name: 'Tax Rate Lookup', usageType: 'Decision Table', dataSource: 'Single Object', status: 'Activation In Progress', lastRefresh: '2026-04-21T07:30:00.000Z', currentActivity: 'Refreshing', recordUrl: '#' },
    { id: '9', name: 'Lead Scoring Matrix', usageType: 'Decision Matrix', dataSource: '', status: 'Active', lastRefresh: '2026-04-12T10:00:00.000Z', currentActivity: 'Refresh Complete', recordUrl: '#' },
    { id: '10', name: 'Warranty Coverage Rules', usageType: 'Decision Table', dataSource: 'Multiple Objects', status: 'Draft', lastRefresh: null, currentActivity: '', recordUrl: '#' }
];

const STATUS_ICONS = {
    'Active': 'utility:success',
    'Draft': 'utility:edit',
    'Inactive': 'utility:ban',
    'Activation In Progress': 'utility:spinner'
};

const ACTIVITY_ICONS = {
    'Refresh Complete': 'utility:check',
    'Refresh Complete (Warnings)': 'utility:warning',
    'Refresh Failed': 'utility:error',
    'Refreshing': 'utility:sync',
    'Queued for Refresh': 'utility:clock'
};

const LIST_VIEWS = [
    { value: 'all', label: 'All Lookup Tables' },
    { value: 'recently_viewed', label: 'Recently Viewed' },
    { value: 'decision_tables', label: 'Decision Tables' },
    { value: 'decision_matrices', label: 'Decision Matrices' },
    { value: 'active', label: 'Active' },
    { value: 'draft', label: 'Draft' }
];

export default class LookupTableListView extends LightningElement {
    columns = COLUMNS_BASE;
    tableData = [];
    filteredData = [];
    isLoading = true;
    sortedBy;
    sortDirection = 'asc';
    searchTerm = '';
    totalCount = 0;
    selectedView = 'all';
    showViewMenu = false;

    // Prototype bar settings
    _showStatusIcons = true;
    _showActivityIcons = true;
    _simulateError = false;
    _simulateLoading = false;
    _simulateEmpty = false;

    context = createMessageContext();

    connectedCallback() {
        this._subscribeToChannel();
        this._rebuildColumns();
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        setTimeout(() => {
            this.tableData = DUMMY_DATA.map(row => ({
                ...row,
                statusIcon: STATUS_ICONS[row.status] || '',
                activityIcon: ACTIVITY_ICONS[row.currentActivity] || ''
            }));
            this.applyFilter();
            this.isLoading = false;
        }, 500);
    }

    _subscribeToChannel() {
        subscribe(this.context, PROTOTYPE_BAR_CHANNEL, (message) => {
            this._handlePrototypeMessage(message);
        });
    }

    _handlePrototypeMessage(message) {
        this._showStatusIcons = message.showStatusIcons;
        this._showActivityIcons = message.showActivityIcons;
        this._simulateError = message.simulateError;
        this._simulateLoading = message.simulateLoading;
        this._simulateEmpty = message.simulateEmpty;

        this._rebuildColumns();

        if (this._simulateLoading) {
            this.isLoading = true;
            return;
        }
        this.isLoading = false;

        if (this._simulateError === 'all_errors') {
            this.tableData = DUMMY_DATA.map(row => ({
                ...row,
                status: 'Inactive',
                currentActivity: 'Refresh Failed',
                statusIcon: this._showStatusIcons ? STATUS_ICONS['Inactive'] : '',
                activityIcon: this._showActivityIcons ? ACTIVITY_ICONS['Refresh Failed'] : ''
            }));
        } else if (this._simulateError === 'mixed_errors') {
            this.tableData = DUMMY_DATA.map((row, idx) => {
                const hasError = idx % 3 === 0;
                const status = hasError ? 'Inactive' : row.status;
                const activity = hasError ? 'Refresh Failed' : row.currentActivity;
                return {
                    ...row,
                    status,
                    currentActivity: activity,
                    statusIcon: this._showStatusIcons ? (STATUS_ICONS[status] || '') : '',
                    activityIcon: this._showActivityIcons ? (ACTIVITY_ICONS[activity] || '') : ''
                };
            });
        } else {
            this.tableData = DUMMY_DATA.map(row => ({
                ...row,
                statusIcon: this._showStatusIcons ? (STATUS_ICONS[row.status] || '') : '',
                activityIcon: this._showActivityIcons ? (ACTIVITY_ICONS[row.currentActivity] || '') : ''
            }));
        }

        this.applyFilter();
    }

    _rebuildColumns() {
        this.columns = COLUMNS_BASE.map(col => {
            if (col.fieldName === 'status' && this._showStatusIcons) {
                return { ...col, cellAttributes: STATUS_CELL_ATTRS };
            }
            if (col.fieldName === 'currentActivity' && this._showActivityIcons) {
                return { ...col, cellAttributes: ACTIVITY_CELL_ATTRS };
            }
            return { ...col };
        });
    }

    get selectedViewLabel() {
        const view = LIST_VIEWS.find(v => v.value === this.selectedView);
        return view ? view.label : 'All Lookup Tables';
    }

    get listViews() {
        return LIST_VIEWS.map(v => ({
            ...v,
            selected: v.value === this.selectedView
        }));
    }

    toggleViewMenu() {
        this.showViewMenu = !this.showViewMenu;
    }

    handleViewSelect(event) {
        this.selectedView = event.currentTarget.dataset.value;
        this.showViewMenu = false;
        this.searchTerm = '';
        this.applyFilter();
    }

    handleSearch(event) {
        this.searchTerm = event.target.value.toLowerCase();
        this.applyFilter();
    }

    applyFilter() {
        let data = [...this.tableData];

        // Simulate empty state
        if (this._simulateEmpty) {
            this.filteredData = [];
            this.totalCount = 0;
            return;
        }

        switch (this.selectedView) {
            case 'decision_tables':
                data = data.filter(r => r.usageType === 'Decision Table');
                break;
            case 'decision_matrices':
                data = data.filter(r => r.usageType === 'Decision Matrix');
                break;
            case 'active':
                data = data.filter(r => r.status === 'Active');
                break;
            case 'draft':
                data = data.filter(r => r.status === 'Draft');
                break;
            default:
                break;
        }

        if (this.searchTerm) {
            data = data.filter(row =>
                (row.name && row.name.toLowerCase().includes(this.searchTerm)) ||
                (row.usageType && row.usageType.toLowerCase().includes(this.searchTerm)) ||
                (row.status && row.status.toLowerCase().includes(this.searchTerm)) ||
                (row.dataSource && row.dataSource.toLowerCase().includes(this.searchTerm)) ||
                (row.currentActivity && row.currentActivity.toLowerCase().includes(this.searchTerm))
            );
        }

        this.filteredData = data;
        this.totalCount = this.filteredData.length;
    }

    handleSort(event) {
        this.sortedBy = event.detail.fieldName;
        this.sortDirection = event.detail.sortDirection;
        const sortField = this.sortedBy === 'recordUrl' ? 'name' : this.sortedBy;
        const mult = this.sortDirection === 'desc' ? -1 : 1;
        const data = [...this.filteredData];
        data.sort((a, b) => {
            const va = a[sortField] || '';
            const vb = b[sortField] || '';
            return va < vb ? -1 * mult : va > vb ? 1 * mult : 0;
        });
        this.filteredData = data;
    }

    handleRefresh() {
        this.isLoading = true;
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        setTimeout(() => {
            this.applyFilter();
            this.isLoading = false;
        }, 500);
    }

    get hasData() {
        return this.filteredData.length > 0;
    }

    get subtitle() {
        return `${this.totalCount} item${this.totalCount !== 1 ? 's' : ''}`;
    }
}
