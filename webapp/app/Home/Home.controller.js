import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";
import Fragment from "sap/ui/core/Fragment";
import MatrixSyncAPI from "../../shared/matrixSyncApi";
/**
 * Home Controller
 * @namespace timeTracking.monitor.app.Home
 */
export default class HomeController extends BaseController {
    progressPollingTimer = null;
    syncDialog = null;
    onInit() {
        // Initialize home model
        const homeModel = new JSONModel({
            statistics: {
                totalWorkAssignments: 0,
                activeWorkAssignments: 0,
                totalTimeSheets: 0,
                pendingTimeSheets: 0,
                openConflicts: 0,
                resolvedConflicts: 0,
                lastSyncTime: null
            },
            lastSyncTime: "Never",
            isLoading: false,
            // SF Time Events Sync
            isSyncDialogOpen: false,
            syncFromDate: "",
            syncToDate: "",
            syncMode: "UPSERT",
            currentSyncBatch: null,
            isSyncInProgress: false,
            syncProgressPercent: 0,
            // Matrix Sync Stats
            matrixSyncStats: {
                activeCount: 0
            }
        });
        this.setViewModel(homeModel, "home");
        // Load data when route is matched
        this.getRouter().getRoute("RouteHome")?.attachPatternMatched(this.onRouteMatched, this);
    }
    async onRouteMatched() {
        await this.loadStatistics();
        await this.loadMatrixSyncStats();
    }
    async loadStatistics() {
        const homeModel = this.getViewModel("home");
        try {
            homeModel.setProperty("/isLoading", true);
            const result = await Apis.getStatistics();
            if (result.success && result.data) {
                // Format numbers with thousands separator
                const formattedStats = {
                    totalWorkAssignments: this.formatNumber(result.data.totalWorkAssignments),
                    activeWorkAssignments: this.formatNumber(result.data.activeWorkAssignments),
                    totalTimeSheets: this.formatNumber(result.data.totalTimeSheets),
                    pendingTimeSheets: this.formatNumber(result.data.pendingTimeSheets),
                    openConflicts: this.formatNumber(result.data.openConflicts),
                    resolvedConflicts: this.formatNumber(result.data.resolvedConflicts),
                    lastSyncTime: result.data.lastSyncTime
                };
                homeModel.setProperty("/statistics", formattedStats);
                // Format last sync time
                if (result.data.lastSyncTime) {
                    const syncDate = new Date(result.data.lastSyncTime);
                    homeModel.setProperty("/lastSyncTime", syncDate.toLocaleString());
                }
                else {
                    homeModel.setProperty("/lastSyncTime", "Never");
                }
            }
        }
        catch (error) {
            console.error("[Home] Failed to load statistics:", error);
            this.showMessageToast("Failed to load statistics");
        }
        finally {
            homeModel.setProperty("/isLoading", false);
        }
    }
    /**
     * Format number with thousands separator
     */
    formatNumber(value) {
        if (value === null || value === undefined) {
            return "0";
        }
        return value.toLocaleString();
    }
    onWorkAssignmentPress() {
        this.navTo("RouteWorkAssignment");
    }
    onTimeSheetPress() {
        this.navTo("RouteTimeSheet");
    }
    onConflictsPress() {
        this.navTo("RouteConflicts");
    }
    async onSyncNow() {
        try {
            this.setBusy(true);
            this.showMessageToast("Syncing with SuccessFactors...");
            // Sync work assignments
            await Apis.syncWorkAssignments();
            // Sync timesheets
            await Apis.syncTimeSheets();
            // Reload statistics
            await this.loadStatistics();
            this.showMessageToast("Sync completed successfully");
        }
        catch (error) {
            console.error("[Home] Sync failed:", error);
            this.showError("Sync failed. Please try again.");
        }
        finally {
            this.setBusy(false);
        }
    }
    // ============ SF Time Events Sync Methods ============
    /**
     * Open SF Time Events sync configuration dialog
     */
    async onOpenSyncDialog() {
        const homeModel = this.getViewModel("home");
        // Default to current month
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        homeModel.setProperty("/syncFromDate", firstDay.toISOString().split('T')[0]);
        homeModel.setProperty("/syncToDate", lastDay.toISOString().split('T')[0]);
        homeModel.setProperty("/syncMode", "UPSERT");
        // Load dialog if not already loaded
        if (!this.syncDialog) {
            this.syncDialog = await Fragment.load({
                id: this.getView()?.getId(),
                name: "timeTracking.monitor.app.Home.SyncDialog",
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
     * Start SF time events sync
     */
    async onStartSync() {
        const homeModel = this.getViewModel("home");
        const fromDate = homeModel.getProperty("/syncFromDate");
        const toDate = homeModel.getProperty("/syncToDate");
        const syncMode = homeModel.getProperty("/syncMode");
        // Validation
        if (!fromDate || !toDate) {
            this.showError("Please select both from and to dates");
            return;
        }
        if (new Date(fromDate) > new Date(toDate)) {
            this.showError("From date must be before to date");
            return;
        }
        try {
            this.setBusy(true);
            const result = await Apis.syncTimeEvents(fromDate, toDate, syncMode);
            if (result.success && result.data) {
                // Close dialog
                this.onCloseSyncDialog();
                // Set current sync batch
                homeModel.setProperty("/currentSyncBatch", {
                    batchId: result.data.batchId,
                    batchNumber: result.data.batchNumber,
                    status: 'IN_PROGRESS',
                    progressPercent: 0,
                    currentPage: 0,
                    totalPages: 0,
                    recordsProcessed: 0,
                    totalRecords: 0,
                    recordsCreated: 0,
                    recordsUpdated: 0,
                    startedAt: new Date().toISOString()
                });
                homeModel.setProperty("/isSyncInProgress", true);
                homeModel.setProperty("/syncProgressPercent", 0);
                this.showMessageToast(`Sync batch #${result.data.batchNumber} started`);
                // Start polling for progress
                this.startProgressPolling(result.data.batchId);
            }
            else {
                this.showError(result.message || "Failed to start sync");
            }
        }
        catch (error) {
            console.error("[Home] Failed to start sync:", error);
            this.showError("Failed to start sync");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * Start polling for sync progress every 5 seconds
     */
    startProgressPolling(batchId) {
        this.stopProgressPolling();
        this.progressPollingTimer = setInterval(async () => {
            await this.checkSyncProgress(batchId);
        }, 5000); // Poll every 5 seconds
    }
    /**
     * Stop progress polling
     */
    stopProgressPolling() {
        if (this.progressPollingTimer) {
            clearInterval(this.progressPollingTimer);
            this.progressPollingTimer = null;
        }
    }
    /**
     * Check sync progress
     */
    async checkSyncProgress(batchId) {
        try {
            const result = await Apis.getSyncProgress(batchId);
            if (result.success && result.data) {
                const homeModel = this.getViewModel("home");
                homeModel.setProperty("/currentSyncBatch", result.data);
                homeModel.setProperty("/syncProgressPercent", result.data.progressPercent);
                // Stop polling if completed, failed, or cancelled
                if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(result.data.status)) {
                    this.stopProgressPolling();
                    homeModel.setProperty("/isSyncInProgress", false);
                    if (result.data.status === 'COMPLETED') {
                        this.showMessageToast(`Sync completed: ${result.data.recordsProcessed} records processed`);
                        // Reload statistics
                        await this.loadStatistics();
                    }
                    else if (result.data.status === 'FAILED') {
                        this.showError(`Sync failed: ${result.data.errorMessage || 'Unknown error'}`);
                    }
                    else if (result.data.status === 'CANCELLED') {
                        this.showMessageToast("Sync was cancelled");
                    }
                }
            }
        }
        catch (error) {
            console.error("[Home] Failed to check sync progress:", error);
            // Don't show error toast - just log it
        }
    }
    /**
     * Cancel sync
     */
    async onCancelSync() {
        const homeModel = this.getViewModel("home");
        const batch = homeModel.getProperty("/currentSyncBatch");
        if (!batch || !batch.batchId) {
            return;
        }
        try {
            const result = await Apis.cancelSync(batch.batchId);
            if (result.success) {
                this.stopProgressPolling();
                homeModel.setProperty("/isSyncInProgress", false);
                this.showMessageToast("Sync cancelled");
            }
            else {
                this.showError(result.message || "Failed to cancel sync");
            }
        }
        catch (error) {
            console.error("[Home] Failed to cancel sync:", error);
            this.showError("Failed to cancel sync");
        }
    }
    /**
     * Resume failed sync
     */
    async onResumeSync() {
        const homeModel = this.getViewModel("home");
        const batch = homeModel.getProperty("/currentSyncBatch");
        if (!batch || !batch.batchId) {
            return;
        }
        try {
            this.setBusy(true);
            const result = await Apis.resumeSync(batch.batchId);
            if (result.success && result.data) {
                this.showMessageToast(`Sync resumed with new batch ID`);
                // Update current batch with new batch ID
                homeModel.setProperty("/currentSyncBatch", {
                    batchId: result.data.newBatchId,
                    status: 'IN_PROGRESS',
                    progressPercent: 0,
                    startedAt: new Date().toISOString()
                });
                homeModel.setProperty("/isSyncInProgress", true);
                homeModel.setProperty("/syncProgressPercent", 0);
                // Start polling for the new batch
                this.startProgressPolling(result.data.newBatchId);
            }
            else {
                this.showError(result.message || "Failed to resume sync");
            }
        }
        catch (error) {
            console.error("[Home] Failed to resume sync:", error);
            this.showError("Failed to resume sync");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * Navigate to Sync Monitor page
     */
    onViewSyncMonitor() {
        this.navTo("RouteSyncMonitor");
    }
    // ============ Matrix Sync Methods ============
    /**
     * Load Matrix sync statistics
     */
    async loadMatrixSyncStats() {
        const homeModel = this.getViewModel("home");
        try {
            const result = await MatrixSyncAPI.getActiveMatrixSyncs();
            if (result.success && result.data) {
                homeModel.setProperty("/matrixSyncStats", {
                    activeCount: result.data.length
                });
            }
        }
        catch (error) {
            console.error("[Home] Failed to load Matrix sync stats:", error);
        }
    }
    /**
     * Navigate to Matrix Sync Monitor page
     */
    onMatrixSyncPress() {
        this.navTo("RouteMatrixSyncMonitor");
    }
    /**
     * Navigate to Delete Timesheet page
     */
    onDeleteTimesheetPress() {
        this.navTo("RouteDeleteTimesheet");
    }
    /**
     * Navigate to Create Matrix Request page
     */
    onCreateMatrixRequestPress() {
        this.navTo("RouteCreateMatrixRequest");
    }
    /**
     * Navigate to Resolve Conflicts page
     */
    onResolveConflictsPress() {
        this.navTo("RouteConflicts");
    }
    /**
     * Clean up on exit
     */
    onExit() {
        this.stopProgressPolling();
    }
}
