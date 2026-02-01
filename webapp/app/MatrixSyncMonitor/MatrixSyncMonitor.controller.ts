import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import MatrixSyncAPI, { MatrixSyncBatch } from "../../shared/matrixSyncApi";
import Event from "sap/ui/base/Event";
import Fragment from "sap/ui/core/Fragment";
import Dialog from "sap/m/Dialog";
import DatePicker from "sap/m/DatePicker";
import Select from "sap/m/Select";

interface MatrixSyncModel {
    syncBatches: MatrixSyncBatch[];
    allSyncBatches: MatrixSyncBatch[];
    filteredBatches: MatrixSyncBatch[];
    isLoading: boolean;
    resultsCountText: string;
    pageSize: number;
    currentPage: number;
    totalPages: number;
    pageInfoText: string;
    canGoPrevious: boolean;
    canGoNext: boolean;
    jsonPayload: string;
    jsonValidationMessage: string;
    jsonValidationType: string;
}

/**
 * Matrix Sync Monitor Controller
 * @namespace timeTracking.monitor.app.MatrixSyncMonitor
 */
export default class MatrixSyncMonitorController extends BaseController {
    private refreshTimer: number | null = null;
    private detailsDialog: Dialog | null = null;
    private jsonDialog: Dialog | null = null;
    private postJSONDialog: Dialog | null = null;

    public onInit(): void {
        const matrixSyncModel = new JSONModel<MatrixSyncModel>({
            syncBatches: [],
            allSyncBatches: [],
            filteredBatches: [],
            isLoading: false,
            resultsCountText: "Loading records...",
            pageSize: 20,
            currentPage: 1,
            totalPages: 1,
            pageInfoText: "Page 1",
            canGoPrevious: false,
            canGoNext: false,
            jsonPayload: "",
            jsonValidationMessage: "",
            jsonValidationType: "Information"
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

    private async loadData(): Promise<void> {
        const model = this.getViewModel("matrixSync");

        try {
            model.setProperty("/isLoading", true);

            // Load all history
            const historyResult = await MatrixSyncAPI.getMatrixSyncHistory(1000);
            if (historyResult.success && historyResult.data) {
                console.log("[MatrixSyncMonitor] Matrix sync batches loaded:", historyResult.data.length);
                model.setProperty("/allSyncBatches", historyResult.data);
                model.setProperty("/filteredBatches", historyResult.data);
                this.applyFilters();
            } else {
                console.warn("[MatrixSyncMonitor] Failed to load sync batches:", historyResult);
                model.setProperty("/allSyncBatches", []);
                model.setProperty("/filteredBatches", []);
                this.updatePagination();
            }
        } catch (error) {
            console.error("[MatrixSyncMonitor] Failed to load Matrix sync data:", error);
            this.showError("Failed to load Matrix sync data");
        } finally {
            model.setProperty("/isLoading", false);
        }
    }

    /**
     * Apply filters and update table
     */
    private applyFilters(): void {
        const model = this.getViewModel("matrixSync");
        const allBatches = model.getProperty("/allSyncBatches") as MatrixSyncBatch[];

        if (!allBatches || allBatches.length === 0) {
            model.setProperty("/filteredBatches", []);
            this.updatePagination();
            return;
        }

        // Get filter values
        const statusSelect = this.byId("idMatrixStatusSelect") as Select;
        const startedFromPicker = this.byId("idMatrixStartedFromDatePicker") as DatePicker;
        const startedToPicker = this.byId("idMatrixStartedToDatePicker") as DatePicker;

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
    private updatePagination(): void {
        const model = this.getViewModel("matrixSync");
        const filteredBatches = model.getProperty("/filteredBatches") as MatrixSyncBatch[];
        const allBatches = model.getProperty("/allSyncBatches") as MatrixSyncBatch[];
        const pageSize = model.getProperty("/pageSize") as number;
        const currentPage = model.getProperty("/currentPage") as number;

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
            model.setProperty("/resultsCountText", "No Matrix sync batches found");
        } else if (filteredBatches.length < allBatches.length) {
            model.setProperty("/resultsCountText",
                `Showing ${startIndex + 1}-${endIndex} of ${totalRecords} batches (filtered from ${allBatches.length})`
            );
        } else {
            model.setProperty("/resultsCountText",
                `Showing ${startIndex + 1}-${endIndex} of ${totalRecords} batches`
            );
        }
    }

    /**
     * Filter button press handler
     */
    public onSearchButtonPress(): void {
        this.applyFilters();
    }

    /**
     * Clear filters button press handler
     */
    public onClearFilters(): void {
        const statusSelect = this.byId("idMatrixStatusSelect") as Select;
        const startedFromPicker = this.byId("idMatrixStartedFromDatePicker") as DatePicker;
        const startedToPicker = this.byId("idMatrixStartedToDatePicker") as DatePicker;

        if (statusSelect) statusSelect.setSelectedKey("ALL");
        if (startedFromPicker) startedFromPicker.setValue("");
        if (startedToPicker) startedToPicker.setValue("");

        this.applyFilters();
    }

    /**
     * Previous page
     */
    public onPrevPage(): void {
        const model = this.getViewModel("matrixSync");
        const currentPage = model.getProperty("/currentPage") as number;

        if (currentPage > 1) {
            model.setProperty("/currentPage", currentPage - 1);
            this.updatePagination();
        }
    }

    /**
     * Next page
     */
    public onNextPage(): void {
        const model = this.getViewModel("matrixSync");
        const currentPage = model.getProperty("/currentPage") as number;
        const totalPages = model.getProperty("/totalPages") as number;

        if (currentPage < totalPages) {
            model.setProperty("/currentPage", currentPage + 1);
            this.updatePagination();
        }
    }

    /**
     * Page size change
     */
    public onPageSizeChange(event: Event): void {
        const model = this.getViewModel("matrixSync");
        const newPageSize = parseInt(event.getParameter("selectedItem").getKey());

        model.setProperty("/pageSize", newPageSize);
        model.setProperty("/currentPage", 1); // Reset to first page
        this.updatePagination();
    }

    /**
     * Open Post JSON to SF dialog
     */
    public async onOpenPostJSONDialog(): Promise<void> {
        const model = this.getViewModel("matrixSync");

        // Clear previous payload and validation
        model.setProperty("/jsonPayload", "");
        model.setProperty("/jsonValidationMessage", "");
        model.setProperty("/jsonValidationType", "Information");

        if (!this.postJSONDialog) {
            this.postJSONDialog = await Fragment.load({
                id: this.getView()?.getId(),
                name: "timeTracking.monitor.app.MatrixSyncMonitor.PostJSONDialog",
                controller: this
            }) as Dialog;
            this.getView()?.addDependent(this.postJSONDialog);
        }

        this.postJSONDialog.open();
    }

    /**
     * Close Post JSON dialog
     */
    public onClosePostJSONDialog(): void {
        if (this.postJSONDialog) {
            this.postJSONDialog.close();
        }
    }

    /**
     * Post JSON to SuccessFactors (via Matrix API)
     */
    public async onPostJSON(): Promise<void> {
        const model = this.getViewModel("matrixSync");
        const jsonPayload = model.getProperty("/jsonPayload") as string;

        if (!jsonPayload || jsonPayload.trim() === "") {
            model.setProperty("/jsonValidationMessage", "Please enter JSON payload");
            model.setProperty("/jsonValidationType", "Error");
            return;
        }

        try {
            // Validate JSON
            const parsedData = JSON.parse(jsonPayload);

            // Check if it has Kronos_Attendance_Data_Req wrapper
            let attendanceData: any[];
            if (parsedData.Kronos_Attendance_Data_Req && Array.isArray(parsedData.Kronos_Attendance_Data_Req)) {
                attendanceData = parsedData.Kronos_Attendance_Data_Req;
            } else if (Array.isArray(parsedData)) {
                // Direct array format (without wrapper)
                attendanceData = parsedData;
            } else {
                throw new Error("JSON must contain 'Kronos_Attendance_Data_Req' array or be an array of attendance events");
            }

            if (attendanceData.length === 0) {
                throw new Error("Attendance data array cannot be empty");
            }

            // Validate each event has required Matrix format fields
            for (let i = 0; i < attendanceData.length; i++) {
                const event = attendanceData[i];
                if (!event.Emp_ID) {
                    throw new Error(`Event at index ${i}: missing required field 'Emp_ID'`);
                }
                if (!event.Checked_Time) {
                    throw new Error(`Event at index ${i}: missing required field 'Checked_Time'`);
                }
                if (!event.Check_Type) {
                    throw new Error(`Event at index ${i}: missing required field 'Check_Type'`);
                }
                // Validate Check_Type is valid
                if (event.Check_Type !== "In" && event.Check_Type !== "Out") {
                    throw new Error(`Event at index ${i}: Check_Type must be 'In' or 'Out'`);
                }
            }

            model.setProperty("/jsonValidationMessage", `Validated successfully: ${attendanceData.length} events`);
            model.setProperty("/jsonValidationType", "Success");

            // Post to Matrix API (which converts to SF format)
            this.setBusy(true);
            const result = await MatrixSyncAPI.receiveMatrixAttendance(attendanceData);

            if (result.success && result.data) {
                this.showMessageToast(`Sync started: Batch #${result.data.batchNumber}`);
                this.onClosePostJSONDialog();

                // Reload data to show new batch
                await this.loadData();
            } else {
                this.showError(result.error || "Failed to post Matrix data");
            }

        } catch (error) {
            console.error("[MatrixSyncMonitor] JSON validation/post failed:", error);
            model.setProperty("/jsonValidationMessage", `Error: ${error instanceof Error ? error.message : String(error)}`);
            model.setProperty("/jsonValidationType", "Error");
        } finally {
            this.setBusy(false);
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

    public onExit(): void {
        this.stopAutoRefresh();
        if (this.detailsDialog) {
            this.detailsDialog.destroy();
            this.detailsDialog = null;
        }
        if (this.jsonDialog) {
            this.jsonDialog.destroy();
            this.jsonDialog = null;
        }
        if (this.postJSONDialog) {
            this.postJSONDialog.destroy();
            this.postJSONDialog = null;
        }
    }

    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    public async onRefresh(): Promise<void> {
        await this.loadData();
        this.showMessageToast("Data refreshed");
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

    public getProgressState(status: string): string {
        switch (status) {
            case "IN_PROGRESS":
            case "PENDING":
                return "Information";
            case "FAILED":
                return "Error";
            default:
                return "None";
        }
    }

    public formatDateTime(timestamp: string): string {
        if (!timestamp) return "";
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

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
}
