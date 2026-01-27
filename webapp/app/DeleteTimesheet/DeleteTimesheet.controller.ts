import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";
import Table from "sap/m/Table";
import Event from "sap/ui/base/Event";

interface DeleteTimesheetModel {
    searchEmployeeId: string;
    dateFrom: string;
    dateTo: string;
    timesheets: any[];
    selectedCount: number;
    searchPerformed: boolean;
}

/**
 * Delete Timesheet Controller
 * @namespace timeTracking.monitor.app.DeleteTimesheet
 */
export default class DeleteTimesheet extends BaseController {

    public onInit(): void {
        const model = new JSONModel<DeleteTimesheetModel>({
            searchEmployeeId: "",
            dateFrom: "",
            dateTo: "",
            timesheets: [],
            selectedCount: 0,
            searchPerformed: false
        });
        this.setViewModel(model, "deleteModel");

        // Set default date range to current month
        this.setDefaultDateRange();
    }

    private setDefaultDateRange(): void {
        const model = this.getViewModel("deleteModel");
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        model.setProperty("/dateFrom", firstDay.toISOString().split('T')[0]);
        model.setProperty("/dateTo", lastDay.toISOString().split('T')[0]);
    }

    public async onSearch(): Promise<void> {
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

            // Build filter query
            let filterQuery = `eventDate ge ${dateFrom} and eventDate le ${dateTo}`;
            if (employeeId) {
                filterQuery += ` and workAssignmentId eq '${employeeId}'`;
            }

            // Call OData service
            const response = await fetch(`/odata/v4/timetracking/SFTimeEvents?$filter=${filterQuery}&$orderby=eventDate desc,timestampUTC desc`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            model.setProperty("/timesheets", data.value || []);
            model.setProperty("/searchPerformed", true);
            model.setProperty("/selectedCount", 0);

            // Clear table selection
            const table = this.byId("timesheetTable") as Table;
            if (table) {
                table.removeSelections();
            }

            MessageToast.show(`Found ${data.value?.length || 0} timesheet record(s)`);

        } catch (error: any) {
            console.error("[DeleteTimesheet] Search failed:", error);
            MessageBox.error(`Search failed: ${error.message}`);
        } finally {
            this.setBusy(false);
        }
    }

    public onSelectionChange(event: Event): void {
        const table = event.getSource() as Table;
        const selectedItems = table.getSelectedItems();
        const model = this.getViewModel("deleteModel");
        model.setProperty("/selectedCount", selectedItems.length);
    }

    public onDeleteSelected(): void {
        const table = this.byId("timesheetTable") as Table;
        const selectedItems = table.getSelectedItems();

        if (selectedItems.length === 0) {
            MessageToast.show("Please select at least one timesheet to delete");
            return;
        }

        MessageBox.confirm(
            `Are you sure you want to delete ${selectedItems.length} timesheet record(s)? This action cannot be undone.`,
            {
                title: "Confirm Deletion",
                onClose: (action: string) => {
                    if (action === MessageBox.Action.OK) {
                        this.performDelete(selectedItems);
                    }
                }
            }
        );
    }

    private async performDelete(items: any[]): Promise<void> {
        try {
            this.setBusy(true);

            const deletePromises = items.map(item => {
                const context = item.getBindingContext("deleteModel");
                const record = context?.getObject();
                const id = record?.ID;

                if (!id) {
                    console.warn("[DeleteTimesheet] No ID found for item");
                    return Promise.resolve();
                }

                return fetch(`/odata/v4/timetracking/SFTimeEvents(${id})`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                });
            });

            await Promise.all(deletePromises);

            MessageToast.show(`${items.length} timesheet record(s) deleted successfully`);

            // Refresh search results
            await this.onSearch();

        } catch (error: any) {
            console.error("[DeleteTimesheet] Delete failed:", error);
            MessageBox.error(`Delete failed: ${error.message}`);
        } finally {
            this.setBusy(false);
        }
    }

    public onRefresh(): void {
        if (this.getViewModel("deleteModel").getProperty("/searchPerformed")) {
            this.onSearch();
        }
    }

    public formatDate(date: string): string {
        if (!date) return "";
        return new Date(date).toLocaleDateString();
    }

    public formatDateTime(dateTime: string): string {
        if (!dateTime) return "";
        return new Date(dateTime).toLocaleString();
    }
}
