import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";
import { API_ENDPOINTS } from "../../shared/constants";
/**
 * Delete Timesheet Controller
 * @namespace timeTracking.monitor.app.DeleteTimesheet
 */
export default class DeleteTimesheet extends BaseController {
    onInit() {
        const model = new JSONModel({
            searchEmployeeId: "",
            dateFrom: "",
            dateTo: "",
            timesheets: [],
            selectedCount: 0,
            searchPerformed: false,
            isDeleting: false
        });
        this.setViewModel(model, "deleteModel");
        // Set default date range to current month
        this.setDefaultDateRange();
    }
    setDefaultDateRange() {
        const model = this.getViewModel("deleteModel");
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        model.setProperty("/dateFrom", firstDay.toISOString().split('T')[0]);
        model.setProperty("/dateTo", lastDay.toISOString().split('T')[0]);
    }
    async onSearch() {
        const model = this.getViewModel("deleteModel");
        const employeeId = model.getProperty("/searchEmployeeId");
        const dateFrom = model.getProperty("/dateFrom");
        const dateTo = model.getProperty("/dateTo");
        // Validation
        if (!dateFrom || !dateTo) {
            MessageBox.error("Please select both from and to dates");
            return;
        }
        if (new Date(dateFrom) > new Date(dateTo)) {
            MessageBox.error("From date must be before to date");
            return;
        }
        try {
            this.setBusy(true);
            // Build filter query for EmployeeTimeTracking records
            // These have both check-in and check-out IDs needed for CPI deletion
            let filterQuery = `eventDate ge ${dateFrom} and eventDate le ${dateTo}`;
            if (employeeId) {
                filterQuery += ` and employeeId eq '${employeeId}'`;
            }
            // Call OData service to get employee tracking records
            // These records contain checkInSFEventId and checkOutSFEventId
            const response = await fetch(`/odata/v4/timetracking/EmployeeTimeTracking?$filter=${filterQuery}&$orderby=eventDate desc`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            // Filter to only show records that have SF event IDs
            // (These can be deleted via CPI)
            const recordsWithSFIds = (data.value || []).filter((record) => record.checkInSFEventId || record.checkOutSFEventId);
            model.setProperty("/timesheets", recordsWithSFIds);
            model.setProperty("/searchPerformed", true);
            model.setProperty("/selectedCount", 0);
            // Clear table selection
            const table = this.byId("timesheetTable");
            if (table) {
                table.removeSelections();
            }
            if (recordsWithSFIds.length === 0 && data.value?.length > 0) {
                MessageBox.information(`Found ${data.value.length} timesheet record(s), but none have SF Event IDs required for deletion.`);
            }
            else {
                MessageToast.show(`Found ${recordsWithSFIds.length} timesheet record(s) that can be deleted`);
            }
        }
        catch (error) {
            console.error("[DeleteTimesheet] Search failed:", error);
            MessageBox.error(`Search failed: ${error.message}`);
        }
        finally {
            this.setBusy(false);
        }
    }
    onSelectionChange(event) {
        const table = event.getSource();
        const selectedItems = table.getSelectedItems();
        const model = this.getViewModel("deleteModel");
        model.setProperty("/selectedCount", selectedItems.length);
    }
    onDeleteSelected() {
        const table = this.byId("timesheetTable");
        const selectedItems = table.getSelectedItems();
        if (selectedItems.length === 0) {
            MessageToast.show("Please select at least one timesheet to delete");
            return;
        }
        MessageBox.confirm(`Are you sure you want to delete ${selectedItems.length} timesheet record(s)? This action cannot be undone.`, {
            title: "Confirm Deletion",
            onClose: (action) => {
                if (action === MessageBox.Action.OK) {
                    this.performDelete(selectedItems);
                }
            }
        });
    }
    async performDelete(items) {
        const model = this.getViewModel("deleteModel");
        try {
            model.setProperty("/isDeleting", true);
            this.setBusy(true);
            // Collect SF Event IDs (externalCodes) from selected items
            const externalCodes = [];
            for (const item of items) {
                const context = item.getBindingContext("deleteModel");
                const record = context?.getObject();
                if (!record) {
                    console.warn("[DeleteTimesheet] No record found for item");
                    continue;
                }
                // Add check-in SF Event ID (if exists)
                if (record.checkInSFEventId) {
                    externalCodes.push(record.checkInSFEventId);
                }
                // Add check-out SF Event ID (if exists and different from check-in)
                if (record.checkOutSFEventId && record.checkOutSFEventId !== record.checkInSFEventId) {
                    externalCodes.push(record.checkOutSFEventId);
                }
            }
            if (externalCodes.length === 0) {
                MessageBox.warning("No valid records to delete. Records must have SF Event IDs.");
                return;
            }
            console.log("[DeleteTimesheet] Calling backend to delete timesheets with externalCodes:", externalCodes);
            // Call backend OData action (which calls CPI)
            const response = await fetch(`${API_ENDPOINTS.TIMETRACKING}/deleteTimesheetBatch`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ externalCodes })
            });
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Backend request failed: ${response.status} - ${errorText}`);
            }
            const result = await response.json();
            if (result.success) {
                const successMessage = result.message || `Successfully deleted ${result.deletedCount || externalCodes.length} timesheet event(s)`;
                MessageBox.success(successMessage, {
                    onClose: () => {
                        // Refresh search results after user closes success dialog
                        this.onSearch();
                    }
                });
            }
            else if (result.status === "rate_limited") {
                // Handle rate limit - show warning with retry time
                MessageBox.warning(result.message || `Please wait ${result.retryAfterSeconds || 60} seconds before trying again.`, {
                    title: "Rate Limited"
                });
            }
            else {
                // Build error details if there are failed events
                let errorDetails = "";
                if (result.failedTimeEvents && result.failedTimeEvents.length > 0) {
                    errorDetails = "Failed events:\n" + result.failedTimeEvents
                        .map((e) => `- ${e.externalCode}: ${e.error || "Unknown error"}`)
                        .join("\n");
                }
                MessageBox.error(`Delete failed: ${result.message || "Unknown error occurred"}`, {
                    title: "Deletion Failed",
                    details: errorDetails || undefined
                });
            }
        }
        catch (error) {
            console.error("[DeleteTimesheet] Delete failed:", error);
            MessageBox.error(`Delete operation failed: ${error.message}`, {
                title: "Error",
                details: error.stack
            });
        }
        finally {
            model.setProperty("/isDeleting", false);
            this.setBusy(false);
        }
    }
    onRefresh() {
        if (this.getViewModel("deleteModel").getProperty("/searchPerformed")) {
            this.onSearch();
        }
    }
    formatDate(date) {
        if (!date)
            return "";
        return new Date(date).toLocaleDateString();
    }
    formatDateTime(dateTime) {
        if (!dateTime)
            return "";
        return new Date(dateTime).toLocaleString();
    }
}
