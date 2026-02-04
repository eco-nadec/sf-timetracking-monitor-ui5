import BaseController from "../../controller/BaseController.controller";
import { Apis } from "../../shared/apis";
import JSONModel from "sap/ui/model/json/JSONModel";
import Fragment from "sap/ui/core/Fragment";
import Dialog from "sap/m/Dialog";
import MessageBox from "sap/m/MessageBox";
import DatePicker from "sap/m/DatePicker";
import Input from "sap/m/Input";
import Select from "sap/m/Select";

/**
 * WorkAssignment Controller
 * Displays and manages work assignments from SuccessFactors
 * @namespace timeTracking.monitor.app.WorkAssignment
 */
export default class WorkAssignmentController extends BaseController {

    private syncDialog?: Dialog;

    public onInit(): void {
        const oModel = new JSONModel({
            workAssignments: [],
            allWorkAssignments: [],
            filteredWorkAssignments: [],

            // Filters
            employeeIdFilter: "",
            statusFilter: "",
            timeTypeFilter: "",
            dateFromFilter: "",
            dateToFilter: "",

            // Pagination
            pageSize: 20,
            currentPage: 1,
            totalPages: 1,
            pageInfoText: "Page 1 of 1",
            canGoPrevious: false,
            canGoNext: false,
            resultsCountText: "No work assignments",

            // Sync Dialog
            syncFromDate: this.getFirstDayOfMonth(),
            syncToDate: this.getTodayDate(),
            syncPageSize: 100,
            syncMode: "UPSERT"
        });

        this.getView()?.setModel(oModel, "workAssignmentPage");

        this.getRouter().getRoute("RouteWorkAssignment")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private async onRouteMatched(): Promise<void> {
        console.log("[WorkAssignment] Route matched");
        await this.loadWorkAssignments();
    }

    /**
     * Refresh button handler
     */
    public async onRefresh(): Promise<void> {
        await this.loadWorkAssignments();
    }

    /**
     * Load work assignments from database
     */
    private async loadWorkAssignments(): Promise<void> {
        try {
            this.setBusy(true);

            const result = await Apis.getWorkAssignments();

            if (result.success && result.data) {
                const assignments = result.data.value || [];

                // Get model safely (same pattern as dialog fix)
                const oView = this.getView();
                if (!oView) {
                    console.error("[WorkAssignment] View not found in loadWorkAssignments");
                    return;
                }

                const oModel = oView.getModel("workAssignmentPage") as JSONModel;
                if (!oModel) {
                    console.error("[WorkAssignment] Model not found in loadWorkAssignments");
                    return;
                }

                oModel.setProperty("/allWorkAssignments", assignments);
                oModel.setProperty("/filteredWorkAssignments", assignments);

                console.log(`[WorkAssignment] Loaded ${assignments.length} work assignments`);

                // Apply filters and update pagination
                this.applyFilters();
            } else {
                console.error("[WorkAssignment] Failed to load work assignments:", result.message);
                MessageBox.error(result.message || "Failed to load work assignments");
            }

        } catch (error) {
            console.error("[WorkAssignment] Load error:", error);
            MessageBox.error("Failed to load work assignments");
        } finally {
            this.setBusy(false);
        }
    }

    /**
     * Apply all active filters
     */
    private applyFilters(): void {
        const oView = this.getView();
        if (!oView) return;

        const oModel = oView.getModel("workAssignmentPage") as JSONModel;
        if (!oModel) return;

        const allRecords = oModel.getProperty("/allWorkAssignments") || [];

        // Get filter values from input controls
        const employeeInput = this.byId("idEmployeeInput") as Input;
        const statusSelect = this.byId("idStatusSelect") as Select;
        const timeTypeInput = this.byId("idTimeTypeInput") as Input;
        const dateFromPicker = this.byId("idDateFromInput") as DatePicker;
        const dateToPicker = this.byId("idDateToInput") as DatePicker;

        const employeeFilter = employeeInput?.getValue()?.toLowerCase() || "";
        const statusFilter = statusSelect?.getSelectedKey() || "";
        const timeTypeFilter = timeTypeInput?.getValue()?.toLowerCase() || "";
        const dateFromFilter = dateFromPicker?.getValue() || "";
        const dateToFilter = dateToPicker?.getValue() || "";

        let filtered = allRecords;

        // Apply employee ID filter
        if (employeeFilter) {
            filtered = filtered.filter((record: any) => {
                const empId = record.employeeId?.toLowerCase() || "";
                return empId.includes(employeeFilter);
            });
        }

        // Apply approval status filter
        if (statusFilter) {
            filtered = filtered.filter((record: any) => record.approvalStatus === statusFilter);
        }

        // Apply time type filter (search in description or code)
        if (timeTypeFilter) {
            filtered = filtered.filter((record: any) => {
                const typeDesc = record.timeTypeDescription?.toLowerCase() || "";
                const typeCode = record.timeType?.toLowerCase() || "";
                return typeDesc.includes(timeTypeFilter) || typeCode.includes(timeTypeFilter);
            });
        }

        // Apply date from filter
        if (dateFromFilter) {
            filtered = filtered.filter((record: any) => {
                const eventDate = record.eventDate || "";
                return eventDate >= dateFromFilter;
            });
        }

        // Apply date to filter
        if (dateToFilter) {
            filtered = filtered.filter((record: any) => {
                const eventDate = record.eventDate || "";
                return eventDate <= dateToFilter;
            });
        }

        oModel.setProperty("/filteredWorkAssignments", filtered);
        oModel.setProperty("/currentPage", 1);  // Reset to first page

        this.updatePagination();
    }

    /**
     * Update pagination and results count
     */
    private updatePagination(): void {
        const oView = this.getView();
        if (!oView) return;

        const oModel = oView.getModel("workAssignmentPage") as JSONModel;
        if (!oModel) return;

        const filtered = oModel.getProperty("/filteredWorkAssignments") || [];
        const pageSize = oModel.getProperty("/pageSize") || 20;
        const currentPage = oModel.getProperty("/currentPage") || 1;

        const totalPages = Math.ceil(filtered.length / pageSize) || 1;
        const startIndex = (currentPage - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, filtered.length);
        const paginated = filtered.slice(startIndex, endIndex);

        oModel.setProperty("/workAssignments", paginated);
        oModel.setProperty("/totalPages", totalPages);
        oModel.setProperty("/pageInfoText", `Page ${currentPage} of ${totalPages}`);
        oModel.setProperty("/canGoPrevious", currentPage > 1);
        oModel.setProperty("/canGoNext", currentPage < totalPages);

        // Results count text
        const total = oModel.getProperty("/allWorkAssignments")?.length || 0;
        let resultsText = "";

        if (filtered.length === 0) {
            resultsText = total === 0 ? "No work assignments" : "No matching work assignments";
        } else if (filtered.length === total) {
            resultsText = `Showing ${startIndex + 1}-${endIndex} of ${total} work assignment(s)`;
        } else {
            resultsText = `Showing ${startIndex + 1}-${endIndex} of ${filtered.length} work assignment(s) (filtered from ${total})`;
        }

        oModel.setProperty("/resultsCountText", resultsText);
    }

    /**
     * Search button press (Go button in FilterBar)
     */
    public onSearchButtonPress(): void {
        this.applyFilters();
    }

    /**
     * Clear filters button press
     */
    public onClearBtnPress(): void {
        // Clear filter controls
        const employeeInput = this.byId("idEmployeeInput") as Input;
        const statusSelect = this.byId("idStatusSelect") as Select;
        const timeTypeInput = this.byId("idTimeTypeInput") as Input;
        const dateFromPicker = this.byId("idDateFromInput") as DatePicker;
        const dateToPicker = this.byId("idDateToInput") as DatePicker;

        if (employeeInput) employeeInput.setValue("");
        if (statusSelect) statusSelect.setSelectedKey("");
        if (timeTypeInput) timeTypeInput.setValue("");
        if (dateFromPicker) dateFromPicker.setValue("");
        if (dateToPicker) dateToPicker.setValue("");

        this.applyFilters();
    }

    /**
     * Previous page
     */
    public onPrevPage(): void {
        const oView = this.getView();
        if (!oView) return;

        const oModel = oView.getModel("workAssignmentPage") as JSONModel;
        if (!oModel) return;

        const currentPage = oModel.getProperty("/currentPage");

        if (currentPage > 1) {
            oModel.setProperty("/currentPage", currentPage - 1);
            this.updatePagination();
        }
    }

    /**
     * Next page
     */
    public onNextPage(): void {
        const oView = this.getView();
        if (!oView) return;

        const oModel = oView.getModel("workAssignmentPage") as JSONModel;
        if (!oModel) return;

        const currentPage = oModel.getProperty("/currentPage");
        const totalPages = oModel.getProperty("/totalPages");

        if (currentPage < totalPages) {
            oModel.setProperty("/currentPage", currentPage + 1);
            this.updatePagination();
        }
    }

    /**
     * Page size change
     */
    public onPageSizeChange(): void {
        const oView = this.getView();
        if (!oView) return;

        const oModel = oView.getModel("workAssignmentPage") as JSONModel;
        if (!oModel) return;

        oModel.setProperty("/currentPage", 1);  // Reset to first page
        this.updatePagination();
    }

    /**
     * View work assignment details
     */
    public onViewDetails(oEvent: any): void {
        const oContext = oEvent.getSource().getBindingContext("workAssignmentPage");
        const assignment = oContext.getObject();

        const details = `
Employee ID: ${assignment.employeeId || 'N/A'}
Date: ${assignment.eventDate || 'N/A'}
Time: ${assignment.startTime || 'N/A'} - ${assignment.endTime || 'N/A'}

Time Type: ${assignment.timeTypeDescription || 'N/A'}
Time Type Code: ${assignment.timeType || 'N/A'}
Approval Status: ${assignment.approvalStatus || 'N/A'}

SF Assignment ID: ${assignment.sfAssignmentId || 'N/A'}
        `.trim();

        MessageBox.information(details, {
            title: "Leave / Assignment Details"
        });
    }

    /**
     * Open sync dialog
     */
    public async onOpenSyncDialog(): Promise<void> {
        if (!this.syncDialog) {
            this.syncDialog = await Fragment.load({
                id: this.getView()?.getId(),
                name: "timeTracking.monitor.app.WorkAssignment.SyncWorkAssignmentDialog",
                controller: this
            }) as Dialog;

            this.getView()?.addDependent(this.syncDialog);
        }

        this.syncDialog.open();
    }

    /**
     * Close sync dialog
     */
    public onCloseSyncWADialog(): void {
        this.syncDialog?.close();
    }

    /**
     * Start work assignment sync
     */
    public async onStartWASync(): Promise<void> {
        try {
            // Get view model (from view, not this - dialog context issue)
            const oView = this.getView();
            if (!oView) {
                console.error("[WorkAssignment] View not found");
                MessageBox.error("Internal error: View not found");
                return;
            }

            const oModel = oView.getModel("workAssignmentPage") as JSONModel;
            if (!oModel) {
                console.error("[WorkAssignment] Model not found");
                MessageBox.error("Internal error: Model not found");
                return;
            }

            const fromDate = oModel.getProperty("/syncFromDate");
            const toDate = oModel.getProperty("/syncToDate");
            const pageSize = oModel.getProperty("/syncPageSize");
            const syncMode = oModel.getProperty("/syncMode") || "UPSERT";

            // Validate dates
            if (!fromDate || !toDate) {
                MessageBox.error("Please select both From Date and To Date");
                return;
            }

            if (fromDate > toDate) {
                MessageBox.error("From Date must be before or equal to To Date");
                return;
            }

            this.setBusy(true);
            this.syncDialog?.close();

            console.log("[WorkAssignment] Starting sync:", { fromDate, toDate, pageSize, syncMode });

            const result = await Apis.syncWorkAssignments(fromDate, toDate, pageSize, syncMode);

            if (result.success && result.data) {
                MessageBox.success(`Work assignment sync started. Batch #${result.data.batchNumber || 'N/A'}`);

                // Reload work assignments after a delay
                setTimeout(() => {
                    this.loadWorkAssignments();
                }, 5000);
            } else {
                MessageBox.error(result.message || "Failed to start sync");
            }

        } catch (error) {
            console.error("[WorkAssignment] Sync failed:", error);
            MessageBox.error("Failed to start sync. Please try again.");
        } finally {
            this.setBusy(false);
        }
    }

    /**
     * Format approval status state for ObjectStatus
     */
    public formatApprovalState(status: string): string {
        switch (status) {
            case "APPROVED":
                return "Success";
            case "PENDING":
                return "Warning";
            case "REJECTED":
                return "Error";
            default:
                return "None";
        }
    }

    /**
     * Navigate back to home
     */
    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    /**
     * Get first day of current month (YYYY-MM-DD)
     */
    private getFirstDayOfMonth(): string {
        const today = new Date();
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        return firstDay.toISOString().split('T')[0];
    }

    /**
     * Get today's date (YYYY-MM-DD)
     */
    private getTodayDate(): string {
        return new Date().toISOString().split('T')[0];
    }
}
