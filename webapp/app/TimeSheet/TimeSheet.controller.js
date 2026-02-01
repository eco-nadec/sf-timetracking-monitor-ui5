import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";
import Fragment from "sap/ui/core/Fragment";
import SelectDialog from "sap/m/SelectDialog";
import StandardListItem from "sap/m/StandardListItem";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
/**
 * TimeSheet Controller
 * @namespace timeTracking.monitor.app.TimeSheet
 */
export default class TimeSheetController extends BaseController {
    detailsDialog = null;
    onInit() {
        // Initialize model
        const model = new JSONModel({
            timeTrackingRecords: [],
            allTimeTrackingRecords: [],
            filteredRecords: [],
            uniqueEmployees: [],
            isLoading: false,
            selectedRecord: null,
            selectedEvents: [],
            validationIssues: "",
            employeeFilterDisplay: "",
            employeeFilterValue: "",
            resultsCountText: "Loading records...",
            pageSize: 20,
            currentPage: 1,
            totalPages: 1,
            pageInfoText: "Page 1",
            canGoPrevious: false,
            canGoNext: false
        });
        this.setViewModel(model, "timesheet");
        this.getRouter().getRoute("RouteTimeSheet")?.attachPatternMatched(this.onRouteMatched, this);
    }
    async onRouteMatched(event) {
        console.log("[TimeSheet] Route matched, loading data...");
        // Get query parameters if any (from Matrix Sync Monitor navigation)
        const args = event.getParameter("arguments");
        const queryParams = args?.["?query"];
        await this.loadTimeTrackingData();
        // Apply client-side filtering if query parameters provided
        if (queryParams) {
            const { employeeId, date } = queryParams;
            if (employeeId || date) {
                this.applyFiltering(employeeId, date);
                console.log(`[TimeSheet] Applied filters: employeeId=${employeeId}, date=${date}`);
            }
        }
    }
    /**
     * Apply client-side filtering to time tracking records
     */
    applyFiltering(employeeId, date) {
        const model = this.getViewModel("timesheet");
        const allRecords = model.getProperty("/timeTrackingRecords");
        if (!allRecords || allRecords.length === 0) {
            return;
        }
        let filteredRecords = allRecords;
        // Filter by employee ID
        if (employeeId) {
            filteredRecords = filteredRecords.filter(record => record.employeeId === employeeId);
        }
        // Filter by date
        if (date) {
            filteredRecords = filteredRecords.filter(record => record.eventDate === date);
        }
        model.setProperty("/timeTrackingRecords", filteredRecords);
        if (filteredRecords.length > 0) {
            this.showMessageToast(`Filtered to ${filteredRecords.length} record(s)`);
        }
        else {
            this.showMessageToast("No records found matching the filter criteria");
        }
    }
    /**
     * Load employee time tracking data
     */
    async loadTimeTrackingData() {
        const model = this.getViewModel("timesheet");
        try {
            model.setProperty("/isLoading", true);
            const result = await Apis.getEmployeeTimeTracking();
            if (result.success && result.data) {
                console.log("[TimeSheet] Loaded records:", result.data.length);
                model.setProperty("/allTimeTrackingRecords", result.data);
                model.setProperty("/filteredRecords", result.data);
                model.setProperty("/currentPage", 1);
                // Extract unique employees
                const employeeMap = new Map();
                result.data.forEach(record => {
                    if (record.employeeId && record.employeeName) {
                        employeeMap.set(record.employeeId, record.employeeName);
                    }
                });
                const uniqueEmployees = Array.from(employeeMap.entries()).map(([id, name]) => ({
                    employeeId: id,
                    employeeName: name
                }));
                model.setProperty("/uniqueEmployees", uniqueEmployees);
                this.updatePagination();
            }
            else {
                console.warn("[TimeSheet] Failed to load data:", result);
                this.showError(result.message || "Failed to load time tracking data");
            }
        }
        catch (error) {
            console.error("[TimeSheet] Error loading data:", error);
            this.showError("Failed to load time tracking data");
        }
        finally {
            model.setProperty("/isLoading", false);
        }
    }
    /**
     * View details for a specific record
     */
    async onViewDetails(event) {
        const source = event.getSource();
        const context = source.getBindingContext("timesheet");
        if (!context)
            return;
        const record = context.getObject();
        const model = this.getViewModel("timesheet");
        try {
            this.setBusy(true);
            // Fetch SF time events for this employee and date
            const eventsResult = await Apis.getSFTimeEvents(record.employeeId, record.eventDate);
            if (eventsResult.success && eventsResult.data) {
                model.setProperty("/selectedRecord", record);
                model.setProperty("/selectedEvents", eventsResult.data);
                // Generate validation issues text
                const validationIssues = this.generateValidationIssues(record, eventsResult.data);
                model.setProperty("/validationIssues", validationIssues);
                // Load dialog if not already loaded
                if (!this.detailsDialog) {
                    this.detailsDialog = await Fragment.load({
                        id: this.getView()?.getId(),
                        name: "timeTracking.monitor.app.TimeSheet.DetailsDialog",
                        controller: this
                    });
                    this.getView()?.addDependent(this.detailsDialog);
                }
                this.detailsDialog.open();
            }
            else {
                this.showError("Failed to load event details");
            }
        }
        catch (error) {
            console.error("[TimeSheet] Failed to load details:", error);
            this.showError("Failed to load event details");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * Generate validation issues description
     */
    generateValidationIssues(record, events) {
        const issues = [];
        // Check for unpaired events
        if (!record.isPaired) {
            const checkIns = events.filter(e => e.timeEventTypeCode === 'IN');
            const checkOuts = events.filter(e => e.timeEventTypeCode === 'OUT');
            if (checkIns.length > checkOuts.length) {
                issues.push(`Missing check-out: ${checkIns.length} check-in(s) but only ${checkOuts.length} check-out(s)`);
            }
            else if (checkOuts.length > checkIns.length) {
                issues.push(`Missing check-in: ${checkOuts.length} check-out(s) but only ${checkIns.length} check-in(s)`);
            }
            else if (checkIns.length === 0 && checkOuts.length === 0) {
                issues.push("No time events found for this date");
            }
        }
        // Check for multiple events of same type
        const checkIns = events.filter(e => e.timeEventTypeCode === 'IN');
        const checkOuts = events.filter(e => e.timeEventTypeCode === 'OUT');
        if (checkIns.length > 1) {
            issues.push(`Multiple check-ins detected (${checkIns.length} events)`);
        }
        if (checkOuts.length > 1) {
            issues.push(`Multiple check-outs detected (${checkOuts.length} events)`);
        }
        // Check for unusual hours
        if (record.totalHoursWorked > 12) {
            issues.push(`Unusually long work duration: ${record.totalHoursWorked.toFixed(2)} hours`);
        }
        else if (record.totalHoursWorked < 0) {
            issues.push(`Invalid work duration: ${record.totalHoursWorked.toFixed(2)} hours (negative)`);
        }
        // Check for events with different sources
        const sources = new Set(events.map(e => e.creationSourceCode));
        if (sources.size > 1) {
            issues.push(`Events from multiple sources: ${Array.from(sources).join(', ')}`);
        }
        // Check for pending approvals
        const pendingEvents = events.filter(e => e.approvalStatusCode !== 'APPROVED');
        if (pendingEvents.length > 0) {
            issues.push(`${pendingEvents.length} event(s) pending approval`);
        }
        return issues.length > 0 ? issues.join(' • ') : "No validation issues detected";
    }
    /**
     * Close details dialog
     */
    onCloseDetailsDialog() {
        if (this.detailsDialog) {
            this.detailsDialog.close();
        }
    }
    /**
     * Format time for display
     */
    formatTime(timestamp) {
        if (!timestamp)
            return "-";
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
    /**
     * Format date for display
     */
    formatDate(dateString) {
        if (!dateString)
            return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }
    /**
     * Format hours
     */
    formatHours(hours) {
        if (!hours)
            return "0.00";
        return hours.toFixed(2);
    }
    /**
     * Get status state for ObjectStatus
     */
    getStatusState(status) {
        switch (status?.toUpperCase()) {
            case 'APPROVED':
                return 'Success';
            case 'PENDING':
                return 'Warning';
            case 'REJECTED':
                return 'Error';
            default:
                return 'None';
        }
    }
    /**
     * Get pairing status state
     */
    getPairingState(isPaired) {
        return isPaired ? 'Success' : 'Warning';
    }
    /**
     * Get pairing status text
     */
    getPairingText(isPaired) {
        return isPaired ? 'Paired' : 'Unpaired';
    }
    /**
     * Get conflict state
     */
    getConflictState(hasConflicts) {
        return hasConflicts ? 'Error' : 'Success';
    }
    /**
     * Get conflict text
     */
    getConflictText(hasConflicts) {
        return hasConflicts ? 'Has Issues' : 'Valid';
    }
    /**
     * Get event type text
     */
    getEventTypeText(code) {
        return code === 'C10' ? 'Check-In' : code === 'C20' ? 'Check-Out' : code;
    }
    /**
     * Get event type icon
     */
    getEventTypeIcon(code) {
        return code === 'C10' ? 'sap-icon://log' : code === 'C20' ? 'sap-icon://decline' : 'sap-icon://clock';
    }
    onNavBack() {
        this.navTo("RouteHome");
    }
    async onSync() {
        try {
            this.setBusy(true);
            this.showMessageToast("Syncing time sheets...");
            const result = await Apis.syncTimeSheets();
            if (result.success) {
                this.showMessageToast(result.data?.message || "Sync completed");
                await this.loadTimeTrackingData();
            }
            else {
                this.showError(result.message || "Sync failed");
            }
        }
        catch (error) {
            console.error("[TimeSheet] Sync failed:", error);
            this.showError("Sync failed. Please try again.");
        }
        finally {
            this.setBusy(false);
        }
    }
    async onRefresh() {
        await this.loadTimeTrackingData();
        this.showMessageToast("Data refreshed");
    }
    /**
     * Format batch number based on source
     * Returns "M-4" for Matrix batch 4, "SF-1" for SF sync batch 1
     */
    formatBatchNumber(source, matrixBatch, sfBatch) {
        if (source === 'MATRIX' && matrixBatch) {
            return `M-${matrixBatch}`;
        }
        else if (source === 'SF_DIRECT' && sfBatch) {
            return `SF-${sfBatch}`;
        }
        return "";
    }
    /**
     * Apply filters to records
     */
    applyFilters() {
        const model = this.getViewModel("timesheet");
        const allRecords = model.getProperty("/allTimeTrackingRecords");
        if (!allRecords || allRecords.length === 0) {
            model.setProperty("/filteredRecords", []);
            model.setProperty("/timeTrackingRecords", []);
            this.updatePagination();
            return;
        }
        let filteredRecords = [...allRecords];
        // Employee filter
        const employeeFilterValue = model.getProperty("/employeeFilterValue");
        if (employeeFilterValue) {
            filteredRecords = filteredRecords.filter(record => record.employeeId === employeeFilterValue);
        }
        // Date range filter
        const dateFromPicker = this.byId("idDateFromInput");
        const dateToPicker = this.byId("idDateToInput");
        const dateFrom = dateFromPicker?.getDateValue();
        const dateTo = dateToPicker?.getDateValue();
        if (dateFrom) {
            filteredRecords = filteredRecords.filter(record => {
                const recordDate = new Date(record.eventDate);
                return recordDate >= dateFrom;
            });
        }
        if (dateTo) {
            filteredRecords = filteredRecords.filter(record => {
                const recordDate = new Date(record.eventDate);
                return recordDate <= dateTo;
            });
        }
        // Pairing status filter
        const pairingFilter = this.byId("idPairingStatusSelect");
        const pairingKey = pairingFilter?.getSelectedKey();
        if (pairingKey && pairingKey !== "ALL") {
            filteredRecords = filteredRecords.filter(record => {
                if (pairingKey === "PAIRED") {
                    return record.isPaired === true;
                }
                else if (pairingKey === "UNPAIRED") {
                    return record.isPaired === false;
                }
                return true;
            });
        }
        // Validation filter
        const validationFilter = this.byId("idValidationSelect");
        const validationKey = validationFilter?.getSelectedKey();
        if (validationKey && validationKey !== "ALL") {
            filteredRecords = filteredRecords.filter(record => {
                if (validationKey === "VALID") {
                    return record.hasConflicts === false;
                }
                else if (validationKey === "HAS_ISSUES") {
                    return record.hasConflicts === true;
                }
                return true;
            });
        }
        model.setProperty("/filteredRecords", filteredRecords);
        model.setProperty("/currentPage", 1); // Reset to first page
        this.updatePagination();
    }
    /**
     * Update pagination and results count
     */
    updatePagination() {
        const model = this.getViewModel("timesheet");
        const filteredRecords = model.getProperty("/filteredRecords");
        const pageSize = model.getProperty("/pageSize");
        const currentPage = model.getProperty("/currentPage");
        const totalCount = model.getProperty("/allTimeTrackingRecords").length;
        const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
        const startIndex = (currentPage - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, filteredRecords.length);
        const pagedRecords = filteredRecords.slice(startIndex, endIndex);
        // Update model
        model.setProperty("/timeTrackingRecords", pagedRecords);
        model.setProperty("/totalPages", totalPages);
        model.setProperty("/canGoPrevious", currentPage > 1);
        model.setProperty("/canGoNext", currentPage < totalPages);
        model.setProperty("/pageInfoText", `Page ${currentPage} of ${totalPages}`);
        // Update results count text
        let text = `Showing ${startIndex + 1}-${endIndex} of ${filteredRecords.length} record(s)`;
        if (filteredRecords.length !== totalCount) {
            text += ` (filtered from ${totalCount})`;
        }
        model.setProperty("/resultsCountText", text);
    }
    /**
     * Handle FilterBar search button press
     */
    onSearchButtonPress() {
        this.applyFilters();
    }
    /**
     * Handle FilterBar clear button press
     */
    onClearBtnPress() {
        const model = this.getViewModel("timesheet");
        // Clear employee filter
        model.setProperty("/employeeFilterDisplay", "");
        model.setProperty("/employeeFilterValue", "");
        // Clear date filters
        const dateFromPicker = this.byId("idDateFromInput");
        const dateToPicker = this.byId("idDateToInput");
        if (dateFromPicker)
            dateFromPicker.setDateValue(null);
        if (dateToPicker)
            dateToPicker.setDateValue(null);
        // Clear select filters
        const pairingFilter = this.byId("idPairingStatusSelect");
        const validationFilter = this.byId("idValidationSelect");
        if (pairingFilter)
            pairingFilter.setSelectedKey("ALL");
        if (validationFilter)
            validationFilter.setSelectedKey("ALL");
        // Reapply filters (will show all)
        this.applyFilters();
    }
    /**
     * Employee value help request
     */
    async onEmployeeValueHelpRequest() {
        const model = this.getViewModel("timesheet");
        const allRecords = model.getProperty("/allTimeTrackingRecords");
        // Get unique employees
        const employeeMap = new Map();
        allRecords.forEach(record => {
            if (record.employeeId && record.employeeName) {
                employeeMap.set(record.employeeId, record.employeeName);
            }
        });
        const employees = Array.from(employeeMap.entries()).map(([id, name]) => ({
            employeeId: id,
            employeeName: name
        }));
        // Create simple selection dialog
        const dialog = new SelectDialog({
            title: "Select Employee",
            confirm: (event) => {
                const selectedItem = event.getParameter("selectedItem");
                if (selectedItem) {
                    const context = selectedItem.getBindingContext();
                    const selectedEmployee = context.getObject();
                    model.setProperty("/employeeFilterDisplay", selectedEmployee.employeeName);
                    model.setProperty("/employeeFilterValue", selectedEmployee.employeeId);
                }
            },
            search: (event) => {
                const value = event.getParameter("value").toLowerCase();
                const filter = new Filter([
                    new Filter("employeeName", FilterOperator.Contains, value),
                    new Filter("employeeId", FilterOperator.Contains, value)
                ], false);
                event.getSource().getBinding("items").filter([filter]);
            }
        });
        // Set items binding
        const dialogModel = new JSONModel(employees);
        dialog.setModel(dialogModel);
        dialog.bindAggregation("items", {
            path: "/",
            template: new StandardListItem({
                title: "{employeeName}",
                description: "ID: {employeeId}"
            })
        });
        dialog.open();
    }
    /**
     * Go to previous page
     */
    onPrevPage() {
        const model = this.getViewModel("timesheet");
        const currentPage = model.getProperty("/currentPage");
        if (currentPage > 1) {
            model.setProperty("/currentPage", currentPage - 1);
            this.updatePagination();
        }
    }
    /**
     * Go to next page
     */
    onNextPage() {
        const model = this.getViewModel("timesheet");
        const currentPage = model.getProperty("/currentPage");
        const totalPages = model.getProperty("/totalPages");
        if (currentPage < totalPages) {
            model.setProperty("/currentPage", currentPage + 1);
            this.updatePagination();
        }
    }
    /**
     * Change page size
     */
    onPageSizeChange(event) {
        const selectedKey = event.getParameter("selectedItem").getKey();
        const model = this.getViewModel("timesheet");
        model.setProperty("/pageSize", parseInt(selectedKey));
        model.setProperty("/currentPage", 1); // Reset to first page
        this.updatePagination();
    }
}
