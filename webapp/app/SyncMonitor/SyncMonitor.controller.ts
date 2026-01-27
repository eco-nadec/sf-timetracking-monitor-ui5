import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";
import { SyncBatch, SyncHistoryItem } from "../../shared/types";

interface SyncMonitorModel {
    activeSyncs: SyncBatch[];
    syncHistory: SyncHistoryItem[];
    selectedBatch: SyncBatch | null;
    isLoading: boolean;
}

/**
 * Sync Monitor Controller
 * @namespace timeTracking.monitor.app.SyncMonitor
 */
export default class SyncMonitorController extends BaseController {

    private refreshTimer: any = null;

    public onInit(): void {
        // Initialize monitor model
        const model = new JSONModel<SyncMonitorModel>({
            activeSyncs: [],
            syncHistory: [],
            selectedBatch: null,
            isLoading: false
        });
        this.setViewModel(model, "monitor");

        // Load data when route is matched
        this.getRouter().getRoute("RouteSyncMonitor")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private async onRouteMatched(): Promise<void> {
        console.log("[SyncMonitor] Route matched, loading data...");
        await this.loadData();
        this.startAutoRefresh();
    }

    /**
     * Load active syncs and sync history
     */
    private async loadData(): Promise<void> {
        const model = this.getViewModel("monitor");

        try {
            model.setProperty("/isLoading", true);

            // Load both active syncs and history in parallel
            const [activeResult, historyResult] = await Promise.all([
                Apis.getActiveSyncBatches(),
                Apis.getSyncHistory(20)
            ]);

            if (activeResult.success && activeResult.data) {
                console.log("[SyncMonitor] Active syncs loaded:", activeResult.data.length);
                model.setProperty("/activeSyncs", activeResult.data);
            } else {
                console.warn("[SyncMonitor] Failed to load active syncs:", activeResult);
            }

            if (historyResult.success && historyResult.data) {
                console.log("[SyncMonitor] Sync history loaded:", historyResult.data.length);
                model.setProperty("/syncHistory", historyResult.data);
            } else {
                console.warn("[SyncMonitor] Failed to load sync history:", historyResult);
            }
        } catch (error) {
            console.error("[SyncMonitor] Failed to load data:", error);
            this.showError("Failed to load sync data");
        } finally {
            model.setProperty("/isLoading", false);
        }
    }

    /**
     * Start auto-refresh every 10 seconds
     */
    private startAutoRefresh(): void {
        this.stopAutoRefresh();
        this.refreshTimer = setInterval(() => {
            this.loadData();
        }, 10000); // Refresh every 10 seconds
    }

    /**
     * Stop auto-refresh
     */
    private stopAutoRefresh(): void {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
            this.refreshTimer = null;
        }
    }

    /**
     * Manual refresh
     */
    public async onRefresh(): Promise<void> {
        await this.loadData();
        this.showMessageToast("Data refreshed");
    }

    /**
     * View batch details
     */
    public onViewBatchDetails(event: any): void {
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
    public async onResumeSync(event: any): Promise<void> {
        const source = event.getSource();
        const context = source.getBindingContext("monitor");

        if (!context) return;

        const batchId = context.getProperty("batchId");

        if (!batchId) return;

        try {
            this.setBusy(true);

            const result = await Apis.resumeSync(batchId);

            if (result.success && result.data) {
                this.showMessageToast(`Sync resumed with new batch ID`);
                // Reload data to show new batch
                await this.loadData();
            } else {
                this.showError(result.message || "Failed to resume sync");
            }
        } catch (error) {
            console.error("[SyncMonitor] Failed to resume sync:", error);
            this.showError("Failed to resume sync");
        } finally {
            this.setBusy(false);
        }
    }

    /**
     * Cancel active sync
     */
    public async onCancelSync(event: any): Promise<void> {
        const source = event.getSource();
        const context = source.getBindingContext("monitor");

        if (!context) return;

        const batchId = context.getProperty("batchId");

        if (!batchId) return;

        try {
            this.setBusy(true);

            const result = await Apis.cancelSync(batchId);

            if (result.success) {
                this.showMessageToast("Sync cancelled");
                // Reload data to update status
                await this.loadData();
            } else {
                this.showError(result.message || "Failed to cancel sync");
            }
        } catch (error) {
            console.error("[SyncMonitor] Failed to cancel sync:", error);
            this.showError("Failed to cancel sync");
        } finally {
            this.setBusy(false);
        }
    }

    /**
     * Format date for display
     */
    public formatDate(dateString: string): string {
        if (!dateString) return "";
        const date = new Date(dateString);
        return date.toLocaleString();
    }

    /**
     * Format duration
     */
    public formatDuration(startDate: string, endDate?: string): string {
        if (!startDate) return "";

        const start = new Date(startDate);
        const end = endDate ? new Date(endDate) : new Date();

        const diffMs = end.getTime() - start.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const mins = diffMins % 60;

        if (diffHours > 0) {
            return `${diffHours}h ${mins}m`;
        } else {
            return `${diffMins}m`;
        }
    }

    /**
     * Get status state for ObjectStatus
     */
    public getStatusState(status: string): string {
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
     * Navigate back to home
     */
    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    /**
     * Clean up on exit
     */
    public onExit(): void {
        this.stopAutoRefresh();
    }
}
