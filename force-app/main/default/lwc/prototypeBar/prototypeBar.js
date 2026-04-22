import { LightningElement } from 'lwc';
import { publish, createMessageContext } from 'lightning/messageService';
import PROTOTYPE_BAR_CHANNEL from '@salesforce/messageChannel/PrototypeBarChannel__c';

const STATES = [
    { label: 'Loading', value: 'loading' },
    { label: 'Empty', value: 'empty' },
    { label: 'All Errors', value: 'all_errors' },
    { label: 'Mixed', value: 'mixed_errors' }
];

export default class PrototypeBar extends LightningElement {
    context = createMessageContext();

    showStatusIcons = true;
    showActivityIcons = true;
    activeState = 'none';
    isCollapsed = false;

    _isDragging = false;
    _offsetX = 0;
    _offsetY = 0;

    get collapseIcon() {
        return this.isCollapsed ? 'utility:chevronright' : 'utility:chevronleft';
    }

    get collapseTitle() {
        return this.isCollapsed ? 'Expand' : 'Collapse';
    }

    get stateButtons() {
        return STATES.map(s => ({
            ...s,
            className: s.value === this.activeState ? 'state-pill-active' : 'state-pill'
        }));
    }

    connectedCallback() {
        this._boundDrag = this._handleDrag.bind(this);
        this._boundDragEnd = this._handleDragEnd.bind(this);
    }

    renderedCallback() {
        if (!this._positioned) {
            this._positioned = true;
            const host = this.template.host;
            if (host) {
                host.style.position = 'fixed';
                host.style.bottom = '1rem';
                host.style.left = '50%';
                host.style.transform = 'translateX(-50%)';
                host.style.zIndex = '10000';
            }
        }
    }

    disconnectedCallback() {
        // eslint-disable-next-line no-restricted-globals
        document.removeEventListener('mousemove', this._boundDrag);
        // eslint-disable-next-line no-restricted-globals
        document.removeEventListener('mouseup', this._boundDragEnd);
    }

    handleDragStart(event) {
        event.preventDefault();
        this._isDragging = true;
        const host = this.template.host;
        const rect = host.getBoundingClientRect();
        host.style.transform = 'none';
        host.style.left = rect.left + 'px';
        host.style.top = rect.top + 'px';
        host.style.bottom = 'auto';
        this._offsetX = event.clientX - rect.left;
        this._offsetY = event.clientY - rect.top;
        // eslint-disable-next-line no-restricted-globals
        document.addEventListener('mousemove', this._boundDrag);
        // eslint-disable-next-line no-restricted-globals
        document.addEventListener('mouseup', this._boundDragEnd);
    }

    _handleDrag(event) {
        if (!this._isDragging) return;
        const host = this.template.host;
        host.style.left = (event.clientX - this._offsetX) + 'px';
        host.style.top = (event.clientY - this._offsetY) + 'px';
    }

    _handleDragEnd() {
        this._isDragging = false;
        // eslint-disable-next-line no-restricted-globals
        document.removeEventListener('mousemove', this._boundDrag);
        // eslint-disable-next-line no-restricted-globals
        document.removeEventListener('mouseup', this._boundDragEnd);
    }

    handleStatusIconsToggle(event) {
        this.showStatusIcons = event.target.checked;
        this._publishSettings();
    }

    handleActivityIconsToggle(event) {
        this.showActivityIcons = event.target.checked;
        this._publishSettings();
    }

    handleStateClick(event) {
        const value = event.currentTarget.dataset.value;
        this.activeState = this.activeState === value ? 'none' : value;
        this._publishSettings();
    }

    handleReset() {
        this.showStatusIcons = true;
        this.showActivityIcons = true;
        this.activeState = 'none';
        this._publishSettings();
    }

    handleCollapse() {
        this.isCollapsed = !this.isCollapsed;
    }

    _publishSettings() {
        const message = {
            showStatusIcons: this.showStatusIcons,
            showActivityIcons: this.showActivityIcons,
            simulateError: this.activeState,
            simulateLoading: this.activeState === 'loading',
            simulateEmpty: this.activeState === 'empty',
            coloredCells: false,
            rowCount: -1
        };
        publish(this.context, PROTOTYPE_BAR_CHANNEL, message);
    }
}
