import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import MatrixSyncAPI from "../../shared/matrixSyncApi";
import Event from "sap/ui/base/Event";
import Fragment from "sap/ui/core/Fragment";
import Dialog from "sap/m/Dialog";
import Select from "sap/m/Select";
import Input from "sap/m/Input";
import DatePicker from "sap/m/DatePicker";

interface MatrixSyncItem {
    itemId: string;
    batchId: string;
    batchNumber: number;
    itemSequence: number;
    employeeId: string;
    checkType: string;
    eventDateTime?: string;
    status: string;
    errorMessage?: string;
    transformedPayload?: string;
    cpiResponseBody?: string;
    sfTimeEventUUID?: string;
    originalRequestJson?: string;
    // WA Validation fields
    waValidationStatus?: string;
    waValidationReason?: string;
    overlappingWAId?: string;
    overlappingWATimeType?: string;
    overlappingWATimeTypeName?: string;
    overlappingWAStartTime?: string;
    overlappingWAEndTime?: string;
    waTrimmedStartTime?: string;
    waTrimmedEndTime?: string;
    waTrimCPIResponse?: string;
    waTrimCPIStatus?: number;
    // Parked fields
    parkedReason?: string;
    parkedWAApprovalStatus?: string;
    parkedAt?: string;
}

interface ReportFilters {
    status: string[];
    employeeId: string;
    batchNumber: number | null;
    dateFrom: string | null;
    dateTo: string | null;
}

interface ReportModel {
    items: MatrixSyncItem[];
    allItems: MatrixSyncItem[];
    statusOptions: { key: string; text: string }[];
    filters: ReportFilters;
    isLoading: boolean;
    resultsSummary: string;
    totalCount: number;
    currentPage: number;
    totalPages: number;
    pageSize: number;
}

/**
 * Matrix Sync Report Controller
 * Shows all Matrix Sync Items across all batches with filtering capabilities
 * @namespace timeTracking.monitor.app.MatrixSyncReport
 */
export default class MatrixSyncReportController extends BaseController {
    private jsonDialog: Dialog | null = null;
    private detailsDialog: Dialog | null = null;
    private employeeSearchTimer: ReturnType<typeof setTimeout> | null = null;

    public onInit(): void {
        const reportModel = new JSONModel({
            items: [],
            allItems: [],
            statusOptions: [
                { key: "SUCCESS", text: "Success" },
                { key: "FAILED", text: "Failed" },
                { key: "SKIPPED", text: "Skipped" },
                { key: "TRIMMED", text: "Trimmed" },
                { key: "PARKED", text: "Parked" }
            ],
            filters: {
                status: [],
                employeeId: "",
                batchNumber: null,
                dateFrom: null,
                dateTo: null
            },
            isLoading: false,
            resultsSummary: "",
            totalCount: 0,
            currentPage: 1,
            totalPages: 1,
            pageSize: 100
        } as ReportModel);

        this.setViewModel(reportModel, "report");

        // Load data when route is matched
        this.getRouter().getRoute("RouteMatrixSyncReport")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private async onRouteMatched(): Promise<void> {
        console.log("[MatrixSyncReport] Route matched, loading data...");
        await this.loadData();
    }

    private async loadData(): Promise<void> {
        const model = this.getViewModel("report");

        try {
            model.setProperty("/isLoading", true);

            const result = await MatrixSyncAPI.getMatrixSyncReport();

            if (result.success && result.data) {
                // Data already enriched by API with employeeId, checkType, checkedTime, batchNumber
                const items = result.data;

                model.setProperty("/allItems", items);
                model.setProperty("/totalCount", items.length);

                // Apply initial filters (none)
                this.applyFilters();

                console.log("[MatrixSyncReport] Loaded", items.length, "items");
            } else {
                console.error("[MatrixSyncReport] Failed to load data:", result.error);
                this.showError("Failed to load sync report data");
            }
        } catch (error) {
            console.error("[MatrixSyncReport] Error loading data:", error);
            this.showError("Failed to load sync report data");
        } finally {
            model.setProperty("/isLoading", false);
        }
    }

    private applyFilters(): void {
        const model = this.getViewModel("report");
        const allItems = model.getProperty("/allItems") as MatrixSyncItem[];

        // Get filter values from controls
        const statusSelect = this.byId("idStatusFilter") as Select;
        const employeeInput = this.byId("idEmployeeFilter") as Input;
        const datePicker = this.byId("idDateFilter") as DatePicker;

        const selectedStatus = statusSelect?.getSelectedKey() || "";
        const employeeId = employeeInput?.getValue()?.trim().toLowerCase() || "";
        const selectedDate = datePicker?.getValue() || "";

        // Filter items
        let filtered = allItems.filter((item: MatrixSyncItem) => {
            // Status filter
            if (selectedStatus) {
                const itemStatus = item.status;
                const waStatus = item.waValidationStatus;
                let matchesStatus = false;
                if (selectedStatus === "TRIMMED") matchesStatus = waStatus === "TRIMMED";
                else if (selectedStatus === "SKIPPED") matchesStatus = waStatus === "SKIPPED" || itemStatus === "SKIPPED";
                else if (selectedStatus === "PARKED") matchesStatus = waStatus === "PARKED" || itemStatus === "PARKED";
                else matchesStatus = itemStatus === selectedStatus;
                if (!matchesStatus) return false;
            }

            // Employee ID filter
            if (employeeId && !item.employeeId?.toLowerCase().includes(employeeId)) {
                return false;
            }

            // Date filter
            if (selectedDate) {
                const eventDate = item.eventDateTime ? item.eventDateTime.split('T')[0] : null;
                if (!eventDate || eventDate !== selectedDate) return false;
            }

            return true;
        });

        // Sort by createdAt descending (latest first)
        filtered.sort((a, b) => {
            const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return dateB - dateA;
        });

        // Pagination
        const pageSize = model.getProperty("/pageSize") as number;
        const totalCount = filtered.length;
        const totalPages = Math.ceil(totalCount / pageSize) || 1;
        let currentPage = model.getProperty("/currentPage") as number;

        // Reset to page 1 if current page exceeds total
        if (currentPage > totalPages) {
            currentPage = 1;
            model.setProperty("/currentPage", 1);
        }

        const startIndex = (currentPage - 1) * pageSize;
        const pagedItems = filtered.slice(startIndex, startIndex + pageSize);

        model.setProperty("/items", pagedItems);
        model.setProperty("/totalCount", totalCount);
        model.setProperty("/totalPages", totalPages);

        // Update summary
        const summary = `Showing ${pagedItems.length} of ${totalCount} items`;
        model.setProperty("/resultsSummary", summary);
    }

    public onFilterChange(): void {
        // Reset to page 1 when filters change
        const model = this.getViewModel("report");
        model.setProperty("/currentPage", 1);
        this.applyFilters();
    }

    public onEmployeeLiveChange(): void {
        // Debounce the search
        if (this.employeeSearchTimer) {
            clearTimeout(this.employeeSearchTimer);
        }
        this.employeeSearchTimer = setTimeout(() => {
            this.onFilterChange();
        }, 300);
    }

    public onApplyFilters(): void {
        this.applyFilters();
        this.showMessageToast("Filters applied");
    }

    public onClearFilters(): void {
        const statusSelect = this.byId("idStatusFilter") as Select;
        const employeeInput = this.byId("idEmployeeFilter") as Input;
        const datePicker = this.byId("idDateFilter") as DatePicker;

        statusSelect?.setSelectedKey("");
        employeeInput?.setValue("");
        datePicker?.setValue("");

        const model = this.getViewModel("report");
        model.setProperty("/currentPage", 1);

        this.applyFilters();
        this.showMessageToast("Filters cleared");
    }

    public async onRefresh(): Promise<void> {
        await this.loadData();
        this.showMessageToast("Data refreshed");
    }

    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    public onNavToBatch(event: Event): void {
        const source = event.getSource() as any;
        const context = source.getBindingContext("report");
        const batchId = context?.getProperty("batchId");

        if (batchId) {
            this.navTo("RouteMatrixSyncDetails", { batchId });
        }
    }

    public onItemPress(event: Event): void {
        // Navigate to batch details when row is clicked
        const source = event.getSource() as any;
        const context = source.getBindingContext("report");
        const batchId = context?.getProperty("batchId");

        if (batchId) {
            this.navTo("RouteMatrixSyncDetails", { batchId });
        }
    }

    public onPreviousPage(): void {
        const model = this.getViewModel("report");
        const currentPage = model.getProperty("/currentPage") as number;
        if (currentPage > 1) {
            model.setProperty("/currentPage", currentPage - 1);
            this.applyFilters();
        }
    }

    public onNextPage(): void {
        const model = this.getViewModel("report");
        const currentPage = model.getProperty("/currentPage") as number;
        const totalPages = model.getProperty("/totalPages") as number;
        if (currentPage < totalPages) {
            model.setProperty("/currentPage", currentPage + 1);
            this.applyFilters();
        }
    }

    public async onViewRequest(event: Event): Promise<void> {
        const source = event.getSource() as any;
        const jsonData = source.data("jsonData");

        if (!jsonData) {
            this.showMessageToast("No request data available");
            return;
        }

        await this.showJSONDialog("CPI Request Payload", jsonData);
    }

    public async onViewResponse(event: Event): Promise<void> {
        const source = event.getSource() as any;
        const jsonData = source.data("jsonData");

        if (!jsonData) {
            this.showMessageToast("No response data available");
            return;
        }

        await this.showJSONDialog("CPI Response", jsonData);
    }

    public async onViewDetails(event: Event): Promise<void> {
        const source = event.getSource() as any;
        const context = source.getBindingContext("report");
        const item = context?.getObject() as MatrixSyncItem;

        if (!item) {
            this.showMessageToast("No item selected");
            return;
        }

        await this.showDetailsDialog(item);
    }

    private async showJSONDialog(title: string, jsonData: string): Promise<void> {
        try {
            // Parse and format JSON
            let formatted: string;
            try {
                const parsed = JSON.parse(jsonData);
                formatted = JSON.stringify(parsed, null, 2);
            } catch {
                formatted = jsonData;
            }

            const jsonViewModel = new JSONModel({
                title: title,
                formattedJson: formatted,
                rawJson: jsonData
            });

            if (!this.jsonDialog) {
                this.jsonDialog = await Fragment.load({
                    id: this.getView()?.getId(),
                    name: "timeTracking.monitor.app.MatrixSyncReport.JSONViewDialog",
                    controller: this
                }) as Dialog;
                this.getView()?.addDependent(this.jsonDialog);
            }

            this.jsonDialog.setModel(jsonViewModel, "jsonView");
            this.jsonDialog.open();

        } catch (error) {
            console.error("[MatrixSyncReport] Failed to show JSON dialog:", error);
            this.showError("Failed to display JSON data");
        }
    }

    private async showDetailsDialog(item: MatrixSyncItem): Promise<void> {
        try {
            // Parse original request for additional details
            let originalData: any = {};
            try {
                if (item.originalRequestJson) {
                    originalData = JSON.parse(item.originalRequestJson);
                }
            } catch (e) {
                console.warn("[MatrixSyncReport] Failed to parse originalRequestJson:", e);
            }

            const detailsModel = new JSONModel({
                ...item,
                originalData,
                hasWAInfo: !!item.overlappingWAId,
                hasParkedInfo: !!item.parkedReason
            });

            if (!this.detailsDialog) {
                this.detailsDialog = await Fragment.load({
                    id: this.getView()?.getId(),
                    name: "timeTracking.monitor.app.MatrixSyncReport.ItemDetailsDialog",
                    controller: this
                }) as Dialog;
                this.getView()?.addDependent(this.detailsDialog);
            }

            this.detailsDialog.setModel(detailsModel, "itemDetails");
            this.detailsDialog.open();

        } catch (error) {
            console.error("[MatrixSyncReport] Failed to show details dialog:", error);
            this.showError("Failed to display item details");
        }
    }

    public onCopyJSON(): void {
        const jsonModel = this.jsonDialog?.getModel("jsonView") as JSONModel;
        const jsonData = jsonModel?.getProperty("/formattedJson");

        if (jsonData) {
            navigator.clipboard.writeText(jsonData).then(() => {
                this.showMessageToast("JSON copied to clipboard");
            }).catch(err => {
                console.error("[MatrixSyncReport] Failed to copy JSON:", err);
                this.showError("Failed to copy to clipboard");
            });
        }
    }

    public onCloseJSONDialog(): void {
        if (this.jsonDialog) {
            this.jsonDialog.close();
        }
    }

    public onCloseDetailsDialog(): void {
        if (this.detailsDialog) {
            this.detailsDialog.close();
        }
    }

    public onExit(): void {
        if (this.jsonDialog) {
            this.jsonDialog.destroy();
            this.jsonDialog = null;
        }
        if (this.detailsDialog) {
            this.detailsDialog.destroy();
            this.detailsDialog = null;
        }
    }

    // Formatters
    public formatStatusState(status: string): string {
        switch (status) {
            case "SUCCESS":
                return "Success";
            case "FAILED":
                return "Error";
            case "SKIPPED":
            case "PARKED":
                return "Warning";
            default:
                return "None";
        }
    }

    public formatWAStatusState(waStatus: string): string {
        switch (waStatus) {
            case "TRIMMED":
                return "Information";
            case "SKIPPED":
                return "Warning";
            case "PARKED":
                return "Warning";
            default:
                return "None";
        }
    }

    public formatEventDateTime(eventDateTime: string): string {
        if (!eventDateTime) return "";
        try {
            const [datePart, timePart] = eventDateTime.split('T');
            const [year, month, day] = datePart.split('-');
            const time = timePart?.split('.')[0] || "";

            const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
            const dateStr = date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric"
            });

            if (time) {
                const [hours, minutes] = time.split(':');
                return `${dateStr} ${hours}:${minutes}`;
            }

            return dateStr;
        } catch {
            return eventDateTime;
        }
    }

    public formatDateTime(timestamp: string): string {
        if (!timestamp) return "";
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

    public formatDate(timestamp: string): string {
        if (!timestamp) return "";
        const date = new Date(timestamp);
        return date.toLocaleDateString();
    }

    public formatTime(timestamp: string): string {
        if (!timestamp) return "";
        const date = new Date(timestamp);
        return date.toLocaleTimeString();
    }
}
