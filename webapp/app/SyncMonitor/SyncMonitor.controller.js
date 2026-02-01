import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";
import Fragment from "sap/ui/core/Fragment";
/**
 * Sync Monitor Controller
 * @namespace timeTracking.monitor.app.SyncMonitor
 */
export default class SyncMonitorController extends BaseController {
    refreshTimer = null;
    syncDialog = null;
    onInit() {
        // Initialize monitor model
        const model = new JSONModel({
            syncBatches: [],
            allSyncBatches: [],
            filteredBatches: [],
            selectedBatch: null,
            isLoading: false,
            resultsCountText: "Loading records...",
            pageSize: 20,
            currentPage: 1,
            totalPages: 1,
            pageInfoText: "Page 1",
            canGoPrevious: false,
            canGoNext: false,
            syncFromDate: this.getDefaultFromDate(),
            syncToDate: this.getDefaultToDate(),
            syncMode: "UPSERT"
        });
        this.setViewModel(model, "monitor");
        // Load data when route is matched
        this.getRouter().getRoute("RouteSyncMonitor")?.attachPatternMatched(this.onRouteMatched, this);
    }
    async onRouteMatched() {
        console.log("[SyncMonitor] Route matched, loading data...");
        await this.loadData();
        this.startAutoRefresh();
    }
    /**
     * Get default from date (first day of current month)
     */
    getDefaultFromDate() {
        const date = new Date();
        date.setDate(1);
        return date.toISOString().split('T')[0];
    }
    /**
     * Get default to date (today)
     */
    getDefaultToDate() {
        const date = new Date();
        return date.toISOString().split('T')[0];
    }
    /**
     * Load all sync batches
     */
    async loadData() {
        const model = this.getViewModel("monitor");
        try {
            model.setProperty("/isLoading", true);
            // Load sync history (we'll use this as the main data source)
            const historyResult = await Apis.getSyncHistory(1000); // Get all batches
            if (historyResult.success && historyResult.data) {
                console.log("[SyncMonitor] Sync batches loaded:", historyResult.data.length);
                model.setProperty("/allSyncBatches", historyResult.data);
                model.setProperty("/filteredBatches", historyResult.data);
                this.applyFilters();
            }
            else {
                console.warn("[SyncMonitor] Failed to load sync batches:", historyResult);
                model.setProperty("/allSyncBatches", []);
                model.setProperty("/filteredBatches", []);
                this.updatePagination();
            }
        }
        catch (error) {
            console.error("[SyncMonitor] Failed to load data:", error);
            this.showError("Failed to load sync data");
        }
        finally {
            model.setProperty("/isLoading", false);
        }
    }
    /**
     * Apply filters and update table
     */
    applyFilters() {
        const model = this.getViewModel("monitor");
        const allBatches = model.getProperty("/allSyncBatches");
        if (!allBatches || allBatches.length === 0) {
            model.setProperty("/filteredBatches", []);
            this.updatePagination();
            return;
        }
        // Get filter values
        const statusSelect = this.byId("idStatusSelect");
        const startedFromPicker = this.byId("idStartedFromDatePicker");
        const startedToPicker = this.byId("idStartedToDatePicker");
        const statusFilter = statusSelect?.getSelectedKey() || "ALL";
        const startedFrom = startedFromPicker?.getValue() || "";
        const startedTo = startedToPicker?.getValue() || "";
        // Apply filters
        let filtered = allBatches;
        // Status filter
        if (statusFilter && statusFilter !== "ALL") {
            filtered = filtered.filter(batch => batch.status === statusFilter);
        }
        // Date from filter
        if (startedFrom) {
            filtered = filtered.filter(batch => {
                const batchDate = batch.startedAt?.split('T')[0] || "";
                return batchDate >= startedFrom;
            });
        }
        // Date to filter
        if (startedTo) {
            filtered = filtered.filter(batch => {
                const batchDate = batch.startedAt?.split('T')[0] || "";
                return batchDate <= startedTo;
            });
        }
        model.setProperty("/filteredBatches", filtered);
        model.setProperty("/currentPage", 1); // Reset to first page
        this.updatePagination();
    }
    /**
     * Update pagination and results count
     */
    updatePagination() {
        const model = this.getViewModel("monitor");
        const filteredBatches = model.getProperty("/filteredBatches");
        const allBatches = model.getProperty("/allSyncBatches");
        const pageSize = model.getProperty("/pageSize");
        const currentPage = model.getProperty("/currentPage");
        const totalRecords = filteredBatches.length;
        const totalPages = Math.ceil(totalRecords / pageSize) || 1;
        const startIndex = (currentPage - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, totalRecords);
        const paginatedBatches = filteredBatches.slice(startIndex, endIndex);
        // Update model
        model.setProperty("/syncBatches", paginatedBatches);
        model.setProperty("/totalPages", totalPages);
        model.setProperty("/canGoPrevious", currentPage > 1);
        model.setProperty("/canGoNext", currentPage < totalPages);
        model.setProperty("/pageInfoText", `Page ${currentPage} of ${totalPages}`);
        // Update results count text
        if (totalRecords === 0) {
            model.setProperty("/resultsCountText", "No sync batches found");
        }
        else if (filteredBatches.length < allBatches.length) {
            model.setProperty("/resultsCountText", `Showing ${startIndex + 1}-${endIndex} of ${totalRecords} batches (filtered from ${allBatches.length})`);
        }
        else {
            model.setProperty("/resultsCountText", `Showing ${startIndex + 1}-${endIndex} of ${totalRecords} batches`);
        }
    }
    /**
     * Filter button press handler
     */
    onSearchButtonPress() {
        this.applyFilters();
    }
    /**
     * Clear filters button press handler
     */
    onClearFilters() {
        const statusSelect = this.byId("idStatusSelect");
        const startedFromPicker = this.byId("idStartedFromDatePicker");
        const startedToPicker = this.byId("idStartedToDatePicker");
        if (statusSelect)
            statusSelect.setSelectedKey("ALL");
        if (startedFromPicker)
            startedFromPicker.setValue("");
        if (startedToPicker)
            startedToPicker.setValue("");
        this.applyFilters();
    }
    /**
     * Previous page
     */
    onPrevPage() {
        const model = this.getViewModel("monitor");
        const currentPage = model.getProperty("/currentPage");
        if (currentPage > 1) {
            model.setProperty("/currentPage", currentPage - 1);
            this.updatePagination();
        }
    }
    /**
     * Next page
     */
    onNextPage() {
        const model = this.getViewModel("monitor");
        const currentPage = model.getProperty("/currentPage");
        const totalPages = model.getProperty("/totalPages");
        if (currentPage < totalPages) {
            model.setProperty("/currentPage", currentPage + 1);
            this.updatePagination();
        }
    }
    /**
     * Page size change
     */
    onPageSizeChange(event) {
        const model = this.getViewModel("monitor");
        const newPageSize = parseInt(event.getParameter("selectedItem").getKey());
        model.setProperty("/pageSize", newPageSize);
        model.setProperty("/currentPage", 1); // Reset to first page
        this.updatePagination();
    }
    /**
     * Start auto-refresh every 10 seconds
     */
    startAutoRefresh() {
        this.stopAutoRefresh();
        this.refreshTimer = setInterval(() => {
            this.loadData();
        }, 10000); // Refresh every 10 seconds
    }
    /**
     * Stop auto-refresh
     */
    stopAutoRefresh() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
            this.refreshTimer = null;
        }
    }
    /**
     * Manual refresh
     */
    async onRefresh() {
        await this.loadData();
        this.showMessageToast("Data refreshed");
    }
    /**
     * Open Create Sync dialog
     */
    async onCreateSync() {
        if (!this.syncDialog) {
            this.syncDialog = await Fragment.load({
                id: this.getView()?.getId(),
                name: "timeTracking.monitor.app.SyncMonitor.SyncDialog",
                controller: this
            });
            this.getView()?.addDependent(this.syncDialog);
        }
        this.syncDialog.open();
    }
    /**
     * Close sync dialog
     */
    onCloseSyncDialog() {
        if (this.syncDialog) {
            this.syncDialog.close();
        }
    }
    /**
     * Start sync
     */
    async onStartSync() {
        const model = this.getViewModel("monitor");
        const fromDate = model.getProperty("/syncFromDate");
        const toDate = model.getProperty("/syncToDate");
        const syncMode = model.getProperty("/syncMode");
        if (!fromDate || !toDate) {
            this.showError("Please select both from and to dates");
            return;
        }
        if (fromDate > toDate) {
            this.showError("From date cannot be after to date");
            return;
        }
        try {
            this.setBusy(true);
            const result = await Apis.syncTimeEvents(fromDate, toDate, syncMode);
            if (result.success && result.data) {
                this.showMessageToast(`Sync started: Batch #${result.data.batchNumber}`);
                this.onCloseSyncDialog();
                // Reload data to show new batch
                await this.loadData();
            }
            else {
                this.showError(result.message || "Failed to start sync");
            }
        }
        catch (error) {
            console.error("[SyncMonitor] Failed to start sync:", error);
            this.showError("Failed to start sync");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * View batch details
     */
    onViewBatchDetails(event) {
        const source = event.getSource();
        const context = source.getBindingContext("monitor");
        if (context) {
            const batchId = context.getProperty("batchId");
            // TODO: Navigate to batch detail page or open popup
            console.log("[SyncMonitor] View batch details:", batchId);
            this.showMessageToast(`Viewing batch: ${batchId}`);
        }
    }
    /**
     * Resume failed sync
     */
    async onResumeSync(event) {
        const source = event.getSource();
        const context = source.getBindingContext("monitor");
        if (!context)
            return;
        const batchId = context.getProperty("batchId");
        if (!batchId)
            return;
        try {
            this.setBusy(true);
            const result = await Apis.resumeSync(batchId);
            if (result.success && result.data) {
                this.showMessageToast(`Sync resumed with new batch ID`);
                // Reload data to show new batch
                await this.loadData();
            }
            else {
                this.showError(result.message || "Failed to resume sync");
            }
        }
        catch (error) {
            console.error("[SyncMonitor] Failed to resume sync:", error);
            this.showError("Failed to resume sync");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * Cancel active sync
     */
    async onCancelSync(event) {
        const source = event.getSource();
        const context = source.getBindingContext("monitor");
        if (!context)
            return;
        const batchId = context.getProperty("batchId");
        if (!batchId)
            return;
        try {
            this.setBusy(true);
            const result = await Apis.cancelSync(batchId);
            if (result.success) {
                this.showMessageToast("Sync cancelled");
                // Reload data to update status
                await this.loadData();
            }
            else {
                this.showError(result.message || "Failed to cancel sync");
            }
        }
        catch (error) {
            console.error("[SyncMonitor] Failed to cancel sync:", error);
            this.showError("Failed to cancel sync");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * Format date for display
     */
    formatDate(dateString) {
        if (!dateString)
            return "";
        const date = new Date(dateString);
        return date.toLocaleString();
    }
    /**
     * Format duration
     */
    formatDuration(startDate, endDate) {
        if (!startDate)
            return "";
        const start = new Date(startDate);
        const end = endDate ? new Date(endDate) : new Date();
        const diffMs = end.getTime() - start.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const mins = diffMins % 60;
        if (diffHours > 0) {
            return `${diffHours}h ${mins}m`;
        }
        else {
            return `${diffMins}m`;
        }
    }
    /**
     * Get status state for ObjectStatus
     */
    getStatusState(status) {
        switch (status) {
            case 'COMPLETED':
                return 'Success';
            case 'FAILED':
                return 'Error';
            case 'IN_PROGRESS':
                return 'Information';
            case 'CANCELLED':
                return 'Warning';
            default:
                return 'None';
        }
    }
    /**
     * Get progress state for ProgressIndicator
     */
    getProgressState(status) {
        switch (status) {
            case 'IN_PROGRESS':
                return 'Information';
            case 'FAILED':
                return 'Error';
            default:
                return 'None';
        }
    }
    /**
     * Navigate back to home
     */
    onNavBack() {
        this.navTo("RouteHome");
    }
    /**
     * Clean up on exit
     */
    onExit() {
        this.stopAutoRefresh();
        if (this.syncDialog) {
            this.syncDialog.destroy();
            this.syncDialog = null;
        }
    }
}
