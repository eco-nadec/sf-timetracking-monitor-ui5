import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import MatrixSyncAPI from "../../shared/matrixSyncApi";
import Event from "sap/ui/base/Event";
import Fragment from "sap/ui/core/Fragment";
import Dialog from "sap/m/Dialog";

interface MatrixSyncModel {
    activeSyncs: any[];
    history: any[];
}

/**
 * Matrix Sync Monitor Controller
 * @namespace timeTracking.monitor.app.MatrixSyncMonitor
 */
export default class MatrixSyncMonitorController extends BaseController {
    private refreshTimer: number | null = null;
    private detailsDialog: Dialog | null = null;
    private jsonDialog: Dialog | null = null;

    public onInit(): void {
        const matrixSyncModel = new JSONModel<MatrixSyncModel>({
            activeSyncs: [],
            history: []
        });
        this.setViewModel(matrixSyncModel, "matrixSync");

        // Load data when route is matched
        this.getRouter().getRoute("RouteMatrixSyncMonitor")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private async onRouteMatched(): Promise<void> {
        console.log("[MatrixSyncMonitor] Route matched, loading data...");
        await this.loadData();
        this.startAutoRefresh();
    }

    public onExit(): void {
        this.stopAutoRefresh();
    }

    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    public async onRefresh(): Promise<void> {
        await this.loadData();
        this.showMessageToast("Data refreshed");
    }

    private async loadData(): Promise<void> {
        const matrixSyncModel = this.getViewModel("matrixSync");

        try {
            // Load active syncs
            const activeResult = await MatrixSyncAPI.getActiveMatrixSyncs();
            if (activeResult.success && activeResult.data) {
                console.log("[MatrixSyncMonitor] Active syncs loaded:", activeResult.data.length);
                matrixSyncModel.setProperty("/activeSyncs", activeResult.data);
            } else {
                console.warn("[MatrixSyncMonitor] Failed to load active syncs:", activeResult);
            }

            // Load history
            const historyResult = await MatrixSyncAPI.getMatrixSyncHistory(20);
            if (historyResult.success && historyResult.data) {
                console.log("[MatrixSyncMonitor] Sync history loaded:", historyResult.data.length);
                matrixSyncModel.setProperty("/history", historyResult.data);
            } else {
                console.warn("[MatrixSyncMonitor] Failed to load sync history:", historyResult);
            }

        } catch (error) {
            console.error("[MatrixSyncMonitor] Failed to load Matrix sync data:", error);
            this.showError("Failed to load Matrix sync data");
        }
    }

    private startAutoRefresh(): void {
        this.stopAutoRefresh();
        this.refreshTimer = window.setInterval(() => {
            void this.loadData();
        }, 10000); // Refresh every 10 seconds
    }

    private stopAutoRefresh(): void {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
            this.refreshTimer = null;
        }
    }

    public formatStatusState(status: string): string {
        switch (status) {
            case "COMPLETED":
                return "Success";
            case "IN_PROGRESS":
            case "QUEUED":
            case "PENDING":
                return "Information";
            case "FAILED":
                return "Error";
            case "PARTIALLY_FAILED":
                return "Warning";
            default:
                return "None";
        }
    }

    public formatDateTime(timestamp: string): string {
        if (!timestamp) return "";
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

    public isResumable(status: string): boolean {
        return status === "FAILED" || status === "PARTIALLY_FAILED";
    }

    public async onResume(event: Event): Promise<void> {
        const source = event.getSource();
        const context = source.getBindingContext("matrixSync");

        if (!context) return;

        const batchId = context.getProperty("batchId");

        if (!batchId) return;

        try {
            this.setBusy(true);

            const result = await MatrixSyncAPI.resumeMatrixSync(batchId);
            if (result.success) {
                this.showMessageToast("Sync resumed successfully");
                await this.loadData();
            } else {
                this.showError(result.error || "Failed to resume sync");
            }
        } catch (error) {
            console.error("[MatrixSyncMonitor] Failed to resume sync:", error);
            this.showError("Failed to resume sync");
        } finally {
            this.setBusy(false);
        }
    }

    public async onViewDetails(event: Event): Promise<void> {
        const source = event.getSource();
        const context = source.getBindingContext("matrixSync");

        if (!context) return;

        const batchId = context.getProperty("batchId");

        if (!batchId) return;

        try {
            this.setBusy(true);

            // Load batch details
            const result = await MatrixSyncAPI.getMatrixSyncBatchDetails(batchId);

            if (result.success && result.data) {
                await this.openDetailsDialog(result.data);
            } else {
                this.showError("Failed to load batch details");
            }
        } catch (error) {
            console.error("[MatrixSyncMonitor] Failed to load batch details:", error);
            this.showError("Failed to load batch details");
        } finally {
            this.setBusy(false);
        }
    }

    private async openDetailsDialog(batchDetails: any): Promise<void> {
        // Create details model
        const detailsModel = new JSONModel({
            ...batchDetails,
            selectedEvent: null
        });

        // Load dialog if not already loaded
        if (!this.detailsDialog) {
            this.detailsDialog = await Fragment.load({
                id: this.getView()?.getId(),
                name: "timeTracking.monitor.app.MatrixSyncMonitor.MatrixSyncDetailsDialog",
                controller: this
            }) as Dialog;
            this.getView()?.addDependent(this.detailsDialog);
        }

        // Set model and open
        this.detailsDialog.setModel(detailsModel, "detailsDialog");
        this.detailsDialog.open();
    }

    public onCloseDetailsDialog(): void {
        if (this.detailsDialog) {
            this.detailsDialog.close();
        }
    }

    public onEventSelected(event: Event): void {
        const table = event.getSource();
        const selectedItem = (table as any).getSelectedItem();

        if (selectedItem) {
            const context = selectedItem.getBindingContext("detailsDialog");
            const detailsModel = this.detailsDialog?.getModel("detailsDialog") as JSONModel;

            if (detailsModel && context) {
                detailsModel.setProperty("/selectedEvent", context.getObject());
            }
        }
    }

    public async onViewJSON(event: Event): Promise<void> {
        const source = event.getSource();
        const jsonType = source.data("jsonType");
        const jsonData = source.data("jsonData");

        if (!jsonData) {
            this.showMessageToast("No data available");
            return;
        }

        try {
            // Parse and format JSON
            const parsed = JSON.parse(jsonData);
            const formatted = JSON.stringify(parsed, null, 2);

            const jsonViewModel = new JSONModel({
                title: this.getJSONDialogTitle(jsonType),
                formattedJson: formatted,
                rawJson: jsonData
            });

            // Load JSON dialog if not already loaded
            if (!this.jsonDialog) {
                this.jsonDialog = await Fragment.load({
                    id: this.getView()?.getId(),
                    name: "timeTracking.monitor.app.MatrixSyncMonitor.JSONViewDialog",
                    controller: this
                }) as Dialog;
                this.getView()?.addDependent(this.jsonDialog);
            }

            // Set model and open
            this.jsonDialog.setModel(jsonViewModel, "jsonView");
            this.jsonDialog.open();

        } catch (error) {
            console.error("[MatrixSyncMonitor] Failed to parse JSON:", error);
            this.showError("Failed to parse JSON data");
        }
    }

    private getJSONDialogTitle(jsonType: string): string {
        switch (jsonType) {
            case "input":
                return "Input JSON (Matrix)";
            case "output":
                return "Output JSON (SF)";
            case "response":
                return "CPI Response JSON";
            default:
                return "JSON Data";
        }
    }

    public onCopyJSON(): void {
        const jsonModel = this.jsonDialog?.getModel("jsonView") as JSONModel;
        const jsonData = jsonModel?.getProperty("/formattedJson");

        if (jsonData) {
            navigator.clipboard.writeText(jsonData).then(() => {
                this.showMessageToast("JSON copied to clipboard");
            }).catch(err => {
                console.error("[MatrixSyncMonitor] Failed to copy JSON:", err);
                this.showError("Failed to copy to clipboard");
            });
        }
    }

    public onCloseJSONDialog(): void {
        if (this.jsonDialog) {
            this.jsonDialog.close();
        }
    }

    public onNavigateToTimeSheet(): void {
        const detailsModel = this.detailsDialog?.getModel("detailsDialog") as JSONModel;
        const selectedEvent = detailsModel?.getProperty("/selectedEvent");

        if (!selectedEvent) {
            this.showMessageToast("Please select an event first");
            return;
        }

        // Close details dialog
        this.onCloseDetailsDialog();

        // Extract date from originalRequestJson
        try {
            const originalData = JSON.parse(selectedEvent.originalRequestJson);
            const checkedTime = originalData.Checked_Time;
            const eventDate = checkedTime ? new Date(checkedTime).toISOString().split('T')[0] : null;

            // Navigate to TimeSheet with query parameters
            this.navTo("RouteTimeSheet", {}, {
                employeeId: selectedEvent.employeeId,
                date: eventDate
            });

        } catch (error) {
            console.error("[MatrixSyncMonitor] Failed to parse event data:", error);
            // Navigate without filter if parsing fails
            this.navTo("RouteTimeSheet");
        }
    }

    public formatDuration(startDate: string, endDate?: string): string {
        if (!startDate) return "";

        const start = new Date(startDate);
        const end = endDate ? new Date(endDate) : new Date();

        const diffMs = end.getTime() - start.getTime();
        const diffSecs = Math.floor(diffMs / 1000);
        const diffMins = Math.floor(diffSecs / 60);

        if (diffSecs < 60) {
            return `${diffSecs}s`;
        } else if (diffMins < 60) {
            return `${diffMins}m ${diffSecs % 60}s`;
        } else {
            const hours = Math.floor(diffMins / 60);
            return `${hours}h ${diffMins % 60}m`;
        }
    }

    public formatTime(timestamp: string): string {
        if (!timestamp) return "";
        const date = new Date(timestamp);
        return date.toLocaleTimeString();
    }
}
