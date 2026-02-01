import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import MessageBox from "sap/m/MessageBox";
/**
 * Create Matrix Request Controller
 * @namespace timeTracking.monitor.app.CreateMatrixRequest
 */
export default class CreateMatrixRequest extends BaseController {
    onInit() {
        const model = new JSONModel({
            requestType: "SYNC_TIMESHEET",
            dateFrom: this.getFirstDayOfMonth(),
            dateTo: this.getLastDayOfMonth(),
            priority: "NORMAL",
            notes: ""
        });
        this.setViewModel(model, "requestModel");
    }
    getFirstDayOfMonth() {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    }
    getLastDayOfMonth() {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
    }
    async onSubmit() {
        const model = this.getViewModel("requestModel");
        const appModel = this.getAppModel();
        const requestData = {
            requestType: model.getProperty("/requestType"),
            dateFrom: model.getProperty("/dateFrom"),
            dateTo: model.getProperty("/dateTo"),
            priority: model.getProperty("/priority"),
            notes: model.getProperty("/notes") || "",
            status: "PENDING",
            createdBy: appModel.getProperty("/currentUser/username"),
            createdAt: new Date().toISOString()
        };
        // Validation
        if (!requestData.dateFrom || !requestData.dateTo) {
            MessageBox.error("Please select a date range");
            return;
        }
        if (new Date(requestData.dateFrom) > new Date(requestData.dateTo)) {
            MessageBox.error("Start date must be before end date");
            return;
        }
        try {
            this.setBusy(true);
            // Submit to backend
            const response = await fetch('/odata/v4/timetracking/MatrixSyncRequests', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            MessageBox.success(`Matrix sync request created successfully!\n\nRequest ID: ${data.ID}\nStatus: ${data.status}`, {
                title: "Request Created",
                onClose: () => {
                    this.navTo("RouteMatrixSyncMonitor");
                }
            });
        }
        catch (error) {
            console.error("[CreateMatrixRequest] Failed to create request:", error);
            MessageBox.error(`Failed to create request: ${error.message}`);
        }
        finally {
            this.setBusy(false);
        }
    }
    onCancel() {
        MessageBox.confirm("Are you sure you want to cancel? All entered data will be lost.", {
            title: "Confirm Cancel",
            onClose: (action) => {
                if (action === MessageBox.Action.OK) {
                    this.navTo("RouteHome");
                }
            }
        });
    }
}
