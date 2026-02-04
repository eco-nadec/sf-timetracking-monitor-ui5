import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import MatrixSyncAPI from "../../shared/matrixSyncApi";
import Event from "sap/ui/base/Event";
import Fragment from "sap/ui/core/Fragment";
import Dialog from "sap/m/Dialog";
import IconTabBar from "sap/m/IconTabBar";

interface MatrixSyncItem {
    itemId: string;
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

interface MatrixSyncDetailsModel {
    batchId: string;
    batchNumber: number;
    status: string;
    totalEvents: number;
    eventsSucceeded: number;
    eventsFailed: number;
    eventsSkipped: number;
    eventsTrimmed: number;
    eventsParked: number;
    startedAt: string;
    completedAt?: string;
    items: MatrixSyncItem[];
    successItems: MatrixSyncItem[];
    failedItems: MatrixSyncItem[];
    skippedItems: MatrixSyncItem[];
    trimmedItems: MatrixSyncItem[];
    parkedItems: MatrixSyncItem[];
    allSuccessItems: MatrixSyncItem[];
    allFailedItems: MatrixSyncItem[];
    allSkippedItems: MatrixSyncItem[];
    allTrimmedItems: MatrixSyncItem[];
    allParkedItems: MatrixSyncItem[];
    successCount: number;
    failedCount: number;
    skippedCount: number;
    trimmedCount: number;
    parkedCount: number;
    filteredCountText: string;
    isLoading: boolean;
    hasSuccessResponse: boolean;
}

/**
 * Matrix Sync Details Controller
 * @namespace timeTracking.monitor.app.MatrixSyncDetails
 */
export default class MatrixSyncDetailsController extends BaseController {
    private jsonDialog: Dialog | null = null;

    public onInit(): void {
        const detailsModel = new JSONModel({
            batchId: "",
            batchNumber: 0,
            status: "",
            totalEvents: 0,
            eventsSucceeded: 0,
            eventsFailed: 0,
            eventsSkipped: 0,
            eventsTrimmed: 0,
            eventsParked: 0,
            startedAt: "",
            completedAt: "",
            items: [],
            successItems: [],
            failedItems: [],
            skippedItems: [],
            trimmedItems: [],
            parkedItems: [],
            allSuccessItems: [],
            allFailedItems: [],
            allSkippedItems: [],
            allTrimmedItems: [],
            allParkedItems: [],
            successCount: 0,
            failedCount: 0,
            skippedCount: 0,
            trimmedCount: 0,
            parkedCount: 0,
            filteredCountText: "",
            isLoading: false,
            hasSuccessResponse: false
        });
        this.setViewModel(detailsModel, "details");

        // Load data when route is matched
        this.getRouter().getRoute("RouteMatrixSyncDetails")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private async onRouteMatched(event: Event): Promise<void> {
        const args = (event.getParameter as any)("arguments") as { batchId: string };
        const batchId = args.batchId;

        if (!batchId) {
            console.error("[MatrixSyncDetails] No batchId provided");
            this.navTo("RouteMatrixSyncMonitor");
            return;
        }

        console.log("[MatrixSyncDetails] Route matched, loading batch:", batchId);
        await this.loadBatchDetails(batchId);
    }

    private async loadBatchDetails(batchId: string): Promise<void> {
        const model = this.getViewModel("details");

        try {
            model.setProperty("/isLoading", true);
            model.setProperty("/batchId", batchId);

            const result = await MatrixSyncAPI.getMatrixSyncBatchDetails(batchId);

            if (result.success && result.data) {
                const data = result.data;
                console.log("[MatrixSyncDetails] Batch details loaded:", data);

                // Set batch summary data
                model.setProperty("/batchNumber", data.batchNumber);
                model.setProperty("/status", data.status);
                model.setProperty("/totalEvents", data.totalEvents);
                model.setProperty("/eventsSucceeded", data.eventsSucceeded);
                model.setProperty("/eventsFailed", data.eventsFailed);
                model.setProperty("/eventsSkipped", data.eventsSkipped || 0);
                model.setProperty("/eventsTrimmed", data.eventsTrimmed || 0);
                model.setProperty("/eventsParked", data.eventsParked || 0);
                model.setProperty("/startedAt", data.startedAt);
                model.setProperty("/completedAt", data.completedAt);
                model.setProperty("/items", data.items || []);

                // Extract date/time from originalRequestJson for each item
                const items = (data.items || []).map((item: MatrixSyncItem) => {
                    let eventDateTime = "";
                    try {
                        if (item.originalRequestJson) {
                            const originalData = JSON.parse(item.originalRequestJson);
                            eventDateTime = originalData.Checked_Time || "";
                        }
                    } catch (e) {
                        console.warn("[MatrixSyncDetails] Failed to parse originalRequestJson:", e);
                    }
                    return { ...item, eventDateTime };
                });

                // Split items into success, failed, skipped, trimmed, and parked arrays
                const successItems = items.filter((item: MatrixSyncItem) => item.status === "SUCCESS");
                const failedItems = items.filter((item: MatrixSyncItem) => item.status === "FAILED");
                const skippedItems = items.filter((item: MatrixSyncItem) => item.waValidationStatus === "SKIPPED" || item.status === "SKIPPED");
                const trimmedItemsRaw = items.filter((item: MatrixSyncItem) => item.waValidationStatus === "TRIMMED");
                const parkedItems = items.filter((item: MatrixSyncItem) => item.waValidationStatus === "PARKED" || item.status === "PARKED");

                // Deduplicate trimmed items - group by overlappingWAId and combine TS times
                const trimmedItems = this.deduplicateTrimmedItems(trimmedItemsRaw);

                // Store original items for search filtering
                model.setProperty("/allSuccessItems", successItems);
                model.setProperty("/allFailedItems", failedItems);
                model.setProperty("/allSkippedItems", skippedItems);
                model.setProperty("/allTrimmedItems", trimmedItems);
                model.setProperty("/allParkedItems", parkedItems);

                // Set filtered items (initially same as all)
                model.setProperty("/successItems", successItems);
                model.setProperty("/failedItems", failedItems);
                model.setProperty("/skippedItems", skippedItems);
                model.setProperty("/trimmedItems", trimmedItems);
                model.setProperty("/parkedItems", parkedItems);
                model.setProperty("/successCount", successItems.length);
                model.setProperty("/failedCount", failedItems.length);
                model.setProperty("/skippedCount", skippedItems.length);
                model.setProperty("/trimmedCount", trimmedItems.length);
                model.setProperty("/parkedCount", parkedItems.length);
                model.setProperty("/filteredCountText", "");

                console.log("[MatrixSyncDetails] Success:", successItems.length, "Failed:", failedItems.length, "Skipped:", skippedItems.length, "Trimmed (deduplicated):", trimmedItems.length, "Parked:", parkedItems.length);

                // Check if there are any CPI responses for the output button visibility
                const hasResponses = items.some((item: MatrixSyncItem) => !!item.cpiResponseBody);
                model.setProperty("/hasSuccessResponse", hasResponses);

                // Auto-select the most relevant tab
                const tabBar = this.byId("idSyncDetailsTabBar") as IconTabBar;
                if (tabBar) {
                    if (failedItems.length > 0) {
                        tabBar.setSelectedKey("failed");
                    } else if (parkedItems.length > 0) {
                        tabBar.setSelectedKey("parked");
                    } else if (skippedItems.length > 0 && successItems.length === 0) {
                        tabBar.setSelectedKey("skipped");
                    } else if (trimmedItems.length > 0 && successItems.length === 0) {
                        tabBar.setSelectedKey("trimmed");
                    } else {
                        tabBar.setSelectedKey("success");
                    }
                }

            } else {
                console.error("[MatrixSyncDetails] Failed to load batch details:", result.error);
                this.showError("Failed to load batch details");
                this.navTo("RouteMatrixSyncMonitor");
            }
        } catch (error) {
            console.error("[MatrixSyncDetails] Error loading batch details:", error);
            this.showError("Failed to load batch details");
            this.navTo("RouteMatrixSyncMonitor");
        } finally {
            model.setProperty("/isLoading", false);
        }
    }

    /**
     * Deduplicate trimmed items - show only ONE row per unique WA
     * Combine check-in and check-out times from both events
     */
    private deduplicateTrimmedItems(items: MatrixSyncItem[]): MatrixSyncItem[] {
        const waMap = new Map<string, MatrixSyncItem>();

        for (const item of items) {
            const waId = item.overlappingWAId || "";

            if (!waMap.has(waId)) {
                // First occurrence - add with enhanced data
                const enhancedItem = { ...item };

                // Parse the original event to get timestamp
                try {
                    if (item.originalRequestJson) {
                        const originalEvent = JSON.parse(item.originalRequestJson);
                        const tsTime = originalEvent.Checked_Time;

                        if (item.checkType === "In") {
                            (enhancedItem as any).tsCheckInTime = tsTime;
                        } else {
                            (enhancedItem as any).tsCheckOutTime = tsTime;
                        }
                    }
                } catch (e) {
                    console.warn("Failed to parse originalRequestJson:", e);
                }

                waMap.set(waId, enhancedItem);
            } else {
                // Already have this WA - add the other timestamp
                const existingItem = waMap.get(waId)!;

                try {
                    if (item.originalRequestJson) {
                        const originalEvent = JSON.parse(item.originalRequestJson);
                        const tsTime = originalEvent.Checked_Time;

                        if (item.checkType === "In") {
                            (existingItem as any).tsCheckInTime = tsTime;
                        } else {
                            (existingItem as any).tsCheckOutTime = tsTime;
                        }
                    }
                } catch (e) {
                    console.warn("Failed to parse originalRequestJson:", e);
                }
            }
        }

        return Array.from(waMap.values());
    }

    public async onRefresh(): Promise<void> {
        const model = this.getViewModel("details");
        const batchId = model.getProperty("/batchId") as string;

        if (batchId) {
            await this.loadBatchDetails(batchId);
            this.showMessageToast("Data refreshed");
        }
    }

    public onNavBack(): void {
        this.navTo("RouteMatrixSyncMonitor");
    }

    public onTabSelect(): void {
        // Tab selection handler - currently no additional action needed
    }

    /**
     * Retry all parked items in this batch
     */
    public async onRetryParked(): Promise<void> {
        const model = this.getViewModel("details");
        const batchId = model.getProperty("/batchId") as string;

        if (!batchId) {
            this.showError("No batch ID found");
            return;
        }

        try {
            this.setBusy(true);

            const result = await MatrixSyncAPI.retryParkedItems(batchId);

            if (result.success && result.data) {
                if (result.data.retriedCount > 0) {
                    this.showMessageToast(`Retried ${result.data.retriedCount} parked items in new batch`);
                    // Navigate to the new batch
                    if (result.data.newBatchId) {
                        this.navTo("RouteMatrixSyncDetails", { batchId: result.data.newBatchId });
                    } else {
                        // Reload current batch to see updated status
                        await this.loadBatchDetails(batchId);
                    }
                } else {
                    this.showMessageToast("No parked items to retry");
                }
            } else {
                this.showError(result.error || "Failed to retry parked items");
            }
        } catch (error) {
            console.error("[MatrixSyncDetails] Failed to retry parked items:", error);
            this.showError("Failed to retry parked items");
        } finally {
            this.setBusy(false);
        }
    }

    /**
     * Employee search handler
     */
    public onEmployeeSearch(event: Event): void {
        const searchField = event.getSource() as any;
        const query = searchField.getValue().trim().toLowerCase();

        const model = this.getViewModel("details");

        // Get all original items
        const allSuccessItems = model.getProperty("/allSuccessItems") as MatrixSyncItem[];
        const allFailedItems = model.getProperty("/allFailedItems") as MatrixSyncItem[];
        const allSkippedItems = model.getProperty("/allSkippedItems") as MatrixSyncItem[];
        const allTrimmedItems = model.getProperty("/allTrimmedItems") as MatrixSyncItem[];
        const allParkedItems = model.getProperty("/allParkedItems") as MatrixSyncItem[];

        // Filter by employee ID
        const filterByEmployee = (items: MatrixSyncItem[]) => {
            if (!query) return items;
            return items.filter(item => item.employeeId?.toLowerCase().includes(query));
        };

        const filteredSuccess = filterByEmployee(allSuccessItems);
        const filteredFailed = filterByEmployee(allFailedItems);
        const filteredSkipped = filterByEmployee(allSkippedItems);
        const filteredTrimmed = filterByEmployee(allTrimmedItems);
        const filteredParked = filterByEmployee(allParkedItems);

        // Update model
        model.setProperty("/successItems", filteredSuccess);
        model.setProperty("/failedItems", filteredFailed);
        model.setProperty("/skippedItems", filteredSkipped);
        model.setProperty("/trimmedItems", filteredTrimmed);
        model.setProperty("/parkedItems", filteredParked);
        model.setProperty("/successCount", filteredSuccess.length);
        model.setProperty("/failedCount", filteredFailed.length);
        model.setProperty("/skippedCount", filteredSkipped.length);
        model.setProperty("/trimmedCount", filteredTrimmed.length);
        model.setProperty("/parkedCount", filteredParked.length);

        // Update filtered count text
        if (query) {
            const totalFiltered = filteredSuccess.length + filteredFailed.length + filteredSkipped.length + filteredTrimmed.length + filteredParked.length;
            const totalOriginal = allSuccessItems.length + allFailedItems.length + allSkippedItems.length + allTrimmedItems.length + allParkedItems.length;
            model.setProperty("/filteredCountText", `Showing ${totalFiltered} of ${totalOriginal} events`);
        } else {
            model.setProperty("/filteredCountText", "");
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

    /**
     * View all CPI Input payloads (what was sent to CPI)
     * Shows the exact Kronos_Attendance_Data_Req format
     */
    public async onViewCPIInput(): Promise<void> {
        const model = this.getViewModel("details");
        const items = model.getProperty("/items") as MatrixSyncItem[];

        if (!items || items.length === 0) {
            this.showMessageToast("No CPI input data available");
            return;
        }

        // Reconstruct the exact CPI input format from originalRequestJson
        const attendanceData: any[] = [];

        items.forEach((item: MatrixSyncItem) => {
            if (item.originalRequestJson) {
                try {
                    const originalData = JSON.parse(item.originalRequestJson);
                    attendanceData.push({
                        Emp_ID: originalData.Emp_ID || item.employeeId,
                        Device_Name: originalData.Device_Name || "",
                        Device_Location: originalData.Device_Location || "",
                        Checked_Time: originalData.Checked_Time || "",
                        Check_Type: originalData.Check_Type || item.checkType
                    });
                } catch (e) {
                    console.warn("[MatrixSyncDetails] Failed to parse originalRequestJson:", e);
                }
            }
        });

        // Format as exact CPI input structure
        const cpiInput = {
            Kronos_Attendance_Data_Req: attendanceData
        };

        await this.showJSONDialog(
            `CPI Input - ${attendanceData.length} Event(s)`,
            JSON.stringify(cpiInput, null, 2)
        );
    }

    /**
     * View all CPI Output responses (what was received from CPI)
     */
    public async onViewCPIOutput(): Promise<void> {
        const model = this.getViewModel("details");
        const items = model.getProperty("/items") as MatrixSyncItem[];

        if (!items || items.length === 0) {
            this.showMessageToast("No CPI output data available");
            return;
        }

        // Collect all CPI responses
        const responses: any[] = [];

        items.forEach((item: MatrixSyncItem) => {
            if (item.cpiResponseBody) {
                try {
                    const response = JSON.parse(item.cpiResponseBody);
                    responses.push({
                        employeeId: item.employeeId,
                        checkType: item.checkType,
                        status: item.status,
                        sfTimeEventUUID: item.sfTimeEventUUID || null,
                        response: response
                    });
                } catch (e) {
                    responses.push({
                        employeeId: item.employeeId,
                        checkType: item.checkType,
                        status: item.status,
                        response: item.cpiResponseBody
                    });
                }
            }
        });

        if (responses.length === 0) {
            this.showMessageToast("No CPI responses available");
            return;
        }

        await this.showJSONDialog(
            `CPI Output - ${responses.length} Response(s)`,
            JSON.stringify(responses, null, 2)
        );
    }

    private async showJSONDialog(title: string, jsonData: string): Promise<void> {
        try {
            // Parse and format JSON
            let formatted: string;
            try {
                const parsed = JSON.parse(jsonData);
                formatted = JSON.stringify(parsed, null, 2);
            } catch {
                // If parsing fails, show raw data
                formatted = jsonData;
            }

            const jsonViewModel = new JSONModel({
                title: title,
                formattedJson: formatted,
                rawJson: jsonData
            });

            // Load JSON dialog if not already loaded
            if (!this.jsonDialog) {
                this.jsonDialog = await Fragment.load({
                    id: this.getView()?.getId(),
                    name: "timeTracking.monitor.app.MatrixSyncDetails.JSONViewDialog",
                    controller: this
                }) as Dialog;
                this.getView()?.addDependent(this.jsonDialog);
            }

            // Set model and open
            this.jsonDialog.setModel(jsonViewModel, "jsonView");
            this.jsonDialog.open();

        } catch (error) {
            console.error("[MatrixSyncDetails] Failed to show JSON dialog:", error);
            this.showError("Failed to display JSON data");
        }
    }

    public onCopyJSON(): void {
        const jsonModel = this.jsonDialog?.getModel("jsonView") as JSONModel;
        const jsonData = jsonModel?.getProperty("/formattedJson");

        if (jsonData) {
            navigator.clipboard.writeText(jsonData).then(() => {
                this.showMessageToast("JSON copied to clipboard");
            }).catch(err => {
                console.error("[MatrixSyncDetails] Failed to copy JSON:", err);
                this.showError("Failed to copy to clipboard");
            });
        }
    }

    public onCloseJSONDialog(): void {
        if (this.jsonDialog) {
            this.jsonDialog.close();
        }
    }

    public onExit(): void {
        if (this.jsonDialog) {
            this.jsonDialog.destroy();
            this.jsonDialog = null;
        }
    }

    // Formatters
    public formatStatusState(status: string): string {
        switch (status) {
            case "COMPLETED":
            case "SUCCESS":
                return "Success";
            case "IN_PROGRESS":
            case "QUEUED":
            case "PENDING":
                return "Information";
            case "FAILED":
                return "Error";
            case "PARTIALLY_FAILED":
            case "HAS_PARKED":
            case "PARKED":
                return "Warning";
            case "RETRIED":
                return "None";
            default:
                return "None";
        }
    }

    public formatDateTime(timestamp: string): string {
        if (!timestamp) return "";
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

    public formatEventDateTime(eventDateTime: string): string {
        if (!eventDateTime) return "";
        try {
            // Extract date and time from ISO string (ignore timezone)
            // "2026-01-29T05:30:00.000Z" → "Jan 29, 2026 05:30"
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

    public formatEventDate(eventDateTime: string): string {
        if (!eventDateTime) return "";
        try {
            // Extract date from ISO string (ignore timezone)
            // "2026-01-29T05:30:00.000Z" → "Jan 29, 2026"
            const [datePart] = eventDateTime.split('T');
            const [year, month, day] = datePart.split('-');

            const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
            return date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric"
            });
        } catch {
            return eventDateTime;
        }
    }

    public formatTimeOnly(timestamp: string): string {
        if (!timestamp) return "";
        try {
            // Extract time from ISO string directly (ignore timezone)
            // "2026-01-29T05:30:00.000Z" → "05:30"
            const timePart = timestamp.split('T')[1]?.split('.')[0] || "";
            if (timePart) {
                const [hours, minutes] = timePart.split(':');
                const hour = parseInt(hours);
                const min = minutes;
                const ampm = hour >= 12 ? 'PM' : 'AM';
                const hour12 = hour % 12 || 12;
                return `${hour12}:${min} ${ampm}`;
            }
            return timestamp;
        } catch {
            return timestamp;
        }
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

    public formatWATrimmedTime(startTime: string, endTime: string): string {
        if (startTime === "DELETED" && endTime === "DELETED") {
            return "CANCELLED";
        }
        if (!startTime || !endTime) return "";
        return `${startTime} - ${endTime}`;
    }

    public formatWAActionStatus(startTime: string, endTime: string): string {
        if (startTime === "DELETED" && endTime === "DELETED") {
            return "DELETED";
        }
        return "TRIMMED";
    }
}
