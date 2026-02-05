import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";
import { ParkedTimesheet, CutoffPreviewItem, CutoffItemDetail } from "../../shared/types";
import Event from "sap/ui/base/Event";
import Input from "sap/m/Input";
import DatePicker from "sap/m/DatePicker";
import Select from "sap/m/Select";
import CheckBox from "sap/m/CheckBox";
import MessageBox from "sap/m/MessageBox";
import Control from "sap/ui/core/Control";
import Dialog from "sap/m/Dialog";
import Fragment from "sap/ui/core/Fragment";

interface ParkedTimesheetModel {
    parkedItems: ParkedTimesheet[];
    allItems: ParkedTimesheet[];
    isLoading: boolean;
    resultsCountText: string;
    parkedCount: number;
    completedCount: number;
    showCompleted: boolean;
}

interface CutoffModel {
    cutoffDay: number;
    targetMonth: string;
    previewItems: CutoffPreviewItem[];
    batchId: string | null;
    batchNumber: number | null;
    status: string;
    totalItems: number;
    itemsProcessed: number;
    itemsSucceeded: number;
    itemsFailed: number;
    itemsSkipped: number;
    items: CutoffItemDetail[];
    startedAt: string | null;
    completedAt: string | null;
    startedAtFormatted: string;
    completedAtFormatted: string;
    progressPercent: number;
    progressText: string;
}

/**
 * Parked Timesheet Controller
 * Manages timesheets waiting for WA approval before posting to SF
 * @namespace timeTracking.monitor.app.ParkedTimesheet
 */
export default class ParkedTimesheetController extends BaseController {
    private refreshTimer: number | null = null;
    private cutoffPreviewDialog: Dialog | null = null;
    private cutoffResultsDialog: Dialog | null = null;
    private cutoffPollingTimer: number | null = null;

    public onInit(): void {
        const parkedModel = new JSONModel({
            parkedItems: [],
            allItems: [],
            isLoading: false,
            resultsCountText: "Loading...",
            parkedCount: 0,
            completedCount: 0,
            showCompleted: false
        });
        this.setViewModel(parkedModel, "parked");

        // Initialize cutoff model
        const cutoffModel = new JSONModel({
            cutoffDay: 15,
            targetMonth: "",
            previewItems: [],
            batchId: null,
            batchNumber: null,
            status: "",
            totalItems: 0,
            itemsProcessed: 0,
            itemsSucceeded: 0,
            itemsFailed: 0,
            itemsSkipped: 0,
            items: [],
            startedAt: null,
            completedAt: null,
            startedAtFormatted: "",
            completedAtFormatted: "",
            progressPercent: 0,
            progressText: "0 / 0"
        });
        this.setViewModel(cutoffModel, "cutoff");

        // Load data when route is matched
        this.getRouter().getRoute("RouteParkedTimesheet")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private async onRouteMatched(): Promise<void> {
        console.log("[ParkedTimesheet] Route matched, loading data...");
        await this.loadData();
        this.startAutoRefresh();
    }

    private async loadData(): Promise<void> {
        const model = this.getViewModel("parked");
        const showCompleted = model.getProperty("/showCompleted") as boolean;

        try {
            model.setProperty("/isLoading", true);

            // Load parked timesheets
            const result = await Apis.getParkedTimesheets(showCompleted);

            if (result.success && result.data) {
                console.log("[ParkedTimesheet] Loaded:", result.data.length, "items");

                model.setProperty("/allItems", result.data);

                // Calculate counts
                const parkedCount = result.data.filter(item => item.status === "PARKED").length;
                const completedCount = result.data.filter(item => item.status === "COMPLETED").length;

                model.setProperty("/parkedCount", parkedCount);
                model.setProperty("/completedCount", completedCount);

                // Apply filters
                this.applyFilters();
            } else {
                console.warn("[ParkedTimesheet] Failed to load:", result.message);
                model.setProperty("/allItems", []);
                model.setProperty("/parkedItems", []);
                model.setProperty("/parkedCount", 0);
                model.setProperty("/completedCount", 0);
                this.updateResultsCount();
            }
        } catch (error) {
            console.error("[ParkedTimesheet] Error loading data:", error);
            this.showError("Failed to load parked timesheets");
        } finally {
            model.setProperty("/isLoading", false);
        }
    }

    private applyFilters(): void {
        const model = this.getViewModel("parked");
        const allItems = model.getProperty("/allItems") as ParkedTimesheet[];

        if (!allItems || allItems.length === 0) {
            model.setProperty("/parkedItems", []);
            this.updateResultsCount();
            return;
        }

        let filtered = [...allItems];

        // Employee ID filter
        const employeeIdInput = this.byId("idEmployeeIdFilter") as Input;
        const employeeId = employeeIdInput?.getValue()?.trim();
        if (employeeId) {
            filtered = filtered.filter(item => item.employeeId.includes(employeeId));
        }

        // Date range filter
        const fromDatePicker = this.byId("idFromDateFilter") as DatePicker;
        const toDatePicker = this.byId("idToDateFilter") as DatePicker;
        const fromDate = fromDatePicker?.getValue();
        const toDate = toDatePicker?.getValue();

        if (fromDate) {
            filtered = filtered.filter(item => item.eventDate >= fromDate);
        }
        if (toDate) {
            filtered = filtered.filter(item => item.eventDate <= toDate);
        }

        // Check type filter
        const checkTypeSelect = this.byId("idCheckTypeFilter") as Select;
        const checkType = checkTypeSelect?.getSelectedKey();
        if (checkType) {
            filtered = filtered.filter(item => item.checkType === checkType);
        }

        model.setProperty("/parkedItems", filtered);
        this.updateResultsCount();
    }

    private updateResultsCount(): void {
        const model = this.getViewModel("parked");
        const parkedItems = model.getProperty("/parkedItems") as ParkedTimesheet[];
        const allItems = model.getProperty("/allItems") as ParkedTimesheet[];

        const count = parkedItems?.length || 0;
        const total = allItems?.length || 0;

        if (count === 0) {
            model.setProperty("/resultsCountText", "No parked timesheets found");
        } else if (count < total) {
            model.setProperty("/resultsCountText", `Showing ${count} of ${total} parked timesheets (filtered)`);
        } else {
            model.setProperty("/resultsCountText", `${count} parked timesheet${count === 1 ? "" : "s"}`);
        }
    }

    public onApplyFilters(): void {
        this.applyFilters();
    }

    public onClearFilters(): void {
        const employeeIdInput = this.byId("idEmployeeIdFilter") as Input;
        const fromDatePicker = this.byId("idFromDateFilter") as DatePicker;
        const toDatePicker = this.byId("idToDateFilter") as DatePicker;
        const checkTypeSelect = this.byId("idCheckTypeFilter") as Select;
        const showCompletedCheckbox = this.byId("idShowCompletedCheckbox") as CheckBox;

        if (employeeIdInput) employeeIdInput.setValue("");
        if (fromDatePicker) fromDatePicker.setValue("");
        if (toDatePicker) toDatePicker.setValue("");
        if (checkTypeSelect) checkTypeSelect.setSelectedKey("");
        if (showCompletedCheckbox) showCompletedCheckbox.setSelected(false);

        const model = this.getViewModel("parked");
        model.setProperty("/showCompleted", false);

        // Reload data without completed items
        void this.loadData();
    }

    public async onShowCompletedChange(event: Event): Promise<void> {
        const checkbox = event.getSource() as CheckBox;
        const showCompleted = checkbox.getSelected();

        const model = this.getViewModel("parked");
        model.setProperty("/showCompleted", showCompleted);

        // Reload data with/without completed items
        await this.loadData();
    }

    public async onRetryItem(event: Event): Promise<void> {
        const source = event.getSource() as Control;
        const context = source.getBindingContext("parked");

        if (!context) {
            console.warn("[ParkedTimesheet] No context found for retry");
            return;
        }

        const item = context.getObject() as ParkedTimesheet;
        const { employeeId, eventDate, checkType } = item;

        console.log("[ParkedTimesheet] Retrying:", employeeId, eventDate, checkType);

        try {
            this.setBusy(true);

            const result = await Apis.retryParkedTimesheet(employeeId, eventDate, checkType);

            if (result.success && result.data?.success) {
                // Show dialog with option to view results
                MessageBox.confirm(
                    `Retry started for ${employeeId}.\nBatch #${result.data.batchNumber} created.\n\nWould you like to view the batch results?`,
                    {
                        title: "Retry Started",
                        onClose: (action: string | null) => {
                            if (action === "OK") {
                                // Navigate to MatrixSyncDetails page
                                this.navTo("RouteMatrixSyncDetails", {
                                    batchId: result.data.newBatchId
                                });
                            } else {
                                void this.loadData();
                            }
                        }
                    }
                );
            } else {
                this.showError(result.data?.message || result.message || "Retry failed");
            }
        } catch (error) {
            console.error("[ParkedTimesheet] Retry error:", error);
            this.showError("Failed to retry parked timesheet");
        } finally {
            this.setBusy(false);
        }
    }

    public onRetryAll(): void {
        const model = this.getViewModel("parked");
        const parkedCount = model.getProperty("/parkedCount") as number;

        if (parkedCount === 0) {
            this.showMessageToast("No parked timesheets to retry");
            return;
        }

        MessageBox.confirm(
            `Are you sure you want to retry all ${parkedCount} parked timesheet(s)?`,
            {
                title: "Confirm Retry All",
                onClose: (action: string | null) => {
                    if (action === "OK") {
                        void this.executeRetryAll();
                    }
                }
            }
        );
    }

    private async executeRetryAll(): Promise<void> {
        try {
            this.setBusy(true);

            const result = await Apis.retryAllParkedTimesheets();

            if (result.success && result.data?.success) {
                // Show dialog with option to view results
                MessageBox.confirm(
                    `Retry started for ${result.data.retriedCount} item(s).\nBatch #${result.data.batchNumber} created.\n\nWould you like to view the batch results?`,
                    {
                        title: "Retry Started",
                        onClose: (action: string | null) => {
                            if (action === "OK") {
                                // Navigate to MatrixSyncDetails page
                                this.navTo("RouteMatrixSyncDetails", {
                                    batchId: result.data.newBatchId
                                });
                            } else {
                                void this.loadData();
                            }
                        }
                    }
                );
            } else {
                this.showError(result.data?.message || result.message || "Retry all failed");
            }
        } catch (error) {
            console.error("[ParkedTimesheet] Retry all error:", error);
            this.showError("Failed to retry all parked timesheets");
        } finally {
            this.setBusy(false);
        }
    }

    private startAutoRefresh(): void {
        this.stopAutoRefresh();
        this.refreshTimer = window.setInterval(() => {
            void this.loadData();
        }, 30000); // Refresh every 30 seconds
    }

    private stopAutoRefresh(): void {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
            this.refreshTimer = null;
        }
    }

    public onExit(): void {
        this.stopAutoRefresh();
        this.stopCutoffPolling();
    }

    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    public onItemPress(event: Event): void {
        const source = event.getSource() as Control;
        const context = source.getBindingContext("parked");

        if (!context) {
            return;
        }

        const item = context.getObject() as ParkedTimesheet;

        // Show detail dialog with parked reason
        MessageBox.information(
            `Employee: ${item.employeeId}\n` +
            `Date: ${item.eventDate}\n` +
            `Check Type: ${item.checkType}\n` +
            `Time: ${this.formatTime(item.checkedTime)}\n\n` +
            `WA Type: ${item.overlappingWATimeTypeName || "-"}\n` +
            `WA Status: ${item.parkedWAApprovalStatus || "-"}\n\n` +
            `Parked Reason:\n${item.parkedReason || "No reason provided"}`,
            {
                title: "Parked Timesheet Details"
            }
        );
    }

    public async onRefresh(): Promise<void> {
        await this.loadData();
        this.showMessageToast("Data refreshed");
    }

    // Formatters
    public formatDateTime(timestamp: string): string {
        if (!timestamp) return "-";
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

    public formatTime(timestamp: string): string {
        if (!timestamp) return "-";
        const date = new Date(timestamp);
        return date.toLocaleTimeString();
    }

    // ============ Cutoff Processing Methods ============

    public onOpenSettings(): void {
        this.navTo("RouteSettings");
    }

    public async onProcessCutoff(): Promise<void> {
        console.log("[ParkedTimesheet] Process Cutoff clicked");

        try {
            this.setBusy(true);

            // Load cutoff settings
            const settingsResult = await Apis.getCutoffSettings();
            if (settingsResult.success && settingsResult.data) {
                const model = this.getViewModel("cutoff");
                model.setProperty("/cutoffDay", settingsResult.data.cutoffDay);
                this.updateTargetMonth(settingsResult.data.cutoffDay);
            }

            // Load preview items
            const previewResult = await Apis.previewCutoffItems();
            if (previewResult.success && previewResult.data) {
                const model = this.getViewModel("cutoff");
                model.setProperty("/previewItems", previewResult.data);
            }

            // Open preview dialog
            await this.openCutoffPreviewDialog();

        } catch (error) {
            console.error("[ParkedTimesheet] Error loading cutoff preview:", error);
            this.showError("Failed to load cutoff preview");
        } finally {
            this.setBusy(false);
        }
    }

    private updateTargetMonth(cutoffDay: number): void {
        const model = this.getViewModel("cutoff");
        const today = new Date();

        // Calculate target month (previous month)
        let targetMonth = today.getMonth() - 1;
        let targetYear = today.getFullYear();

        if (targetMonth < 0) {
            targetMonth = 11;
            targetYear -= 1;
        }

        const monthNames = ["January", "February", "March", "April", "May", "June",
                          "July", "August", "September", "October", "November", "December"];

        model.setProperty("/targetMonth", `${monthNames[targetMonth]} ${targetYear}`);
    }

    private async openCutoffPreviewDialog(): Promise<void> {
        if (!this.cutoffPreviewDialog) {
            this.cutoffPreviewDialog = await Fragment.load({
                id: this.getView()?.getId(),
                name: "timeTracking.monitor.app.ParkedTimesheet.CutoffPreviewDialog",
                controller: this
            }) as Dialog;
            this.getView()?.addDependent(this.cutoffPreviewDialog);
        }
        this.cutoffPreviewDialog.open();
    }

    public onCloseCutoffPreviewDialog(): void {
        if (this.cutoffPreviewDialog) {
            this.cutoffPreviewDialog.close();
        }
    }

    public async onExecuteCutoffProcessing(): Promise<void> {
        const model = this.getViewModel("cutoff");
        const previewItems = model.getProperty("/previewItems") as CutoffPreviewItem[];

        if (previewItems.length === 0) {
            this.showMessageToast("No items to process");
            return;
        }

        MessageBox.confirm(
            `Are you sure you want to process ${previewItems.length} parked timesheet(s)?\n\nThis will:\n1. Cancel ${previewItems.length} Work Assignment(s) in SF\n2. Post ${previewItems.length} timesheet(s) to SF`,
            {
                title: "Confirm Cutoff Processing",
                onClose: async (action: string | null) => {
                    if (action === "OK") {
                        await this.executeCutoffProcessing();
                    }
                }
            }
        );
    }

    private async executeCutoffProcessing(): Promise<void> {
        // Close preview dialog
        this.onCloseCutoffPreviewDialog();

        try {
            this.setBusy(true);

            const result = await Apis.processCutoffItems();

            if (result.success && result.data) {
                const model = this.getViewModel("cutoff");
                model.setProperty("/batchId", result.data.batchId);
                model.setProperty("/batchNumber", result.data.batchNumber);
                model.setProperty("/status", "IN_PROGRESS");
                model.setProperty("/totalItems", result.data.totalItems);
                model.setProperty("/itemsProcessed", 0);
                model.setProperty("/itemsSucceeded", 0);
                model.setProperty("/itemsFailed", 0);
                model.setProperty("/itemsSkipped", 0);
                model.setProperty("/items", []);
                model.setProperty("/progressPercent", 0);
                model.setProperty("/progressText", `0 / ${result.data.totalItems}`);

                // Open results dialog
                await this.openCutoffResultsDialog();

                // Start polling for progress
                if (result.data.batchId) {
                    this.startCutoffPolling(result.data.batchId);
                }
            } else {
                this.showError(result.data?.message || result.message || "Failed to start cutoff processing");
            }
        } catch (error) {
            console.error("[ParkedTimesheet] Error executing cutoff:", error);
            this.showError("Failed to execute cutoff processing");
        } finally {
            this.setBusy(false);
        }
    }

    private async openCutoffResultsDialog(): Promise<void> {
        if (!this.cutoffResultsDialog) {
            this.cutoffResultsDialog = await Fragment.load({
                id: this.getView()?.getId(),
                name: "timeTracking.monitor.app.ParkedTimesheet.CutoffResultsDialog",
                controller: this
            }) as Dialog;
            this.getView()?.addDependent(this.cutoffResultsDialog);
        }
        this.cutoffResultsDialog.open();
    }

    public onCloseCutoffResultsDialog(): void {
        this.stopCutoffPolling();
        if (this.cutoffResultsDialog) {
            this.cutoffResultsDialog.close();
        }
        // Refresh main data
        void this.loadData();
    }

    private startCutoffPolling(batchId: string): void {
        this.stopCutoffPolling();
        this.cutoffPollingTimer = window.setInterval(() => {
            void this.pollCutoffProgress(batchId);
        }, 2000); // Poll every 2 seconds
    }

    private stopCutoffPolling(): void {
        if (this.cutoffPollingTimer) {
            clearInterval(this.cutoffPollingTimer);
            this.cutoffPollingTimer = null;
        }
    }

    private async pollCutoffProgress(batchId: string): Promise<void> {
        try {
            const result = await Apis.getCutoffBatchDetails(batchId);

            if (result.success && result.data) {
                const model = this.getViewModel("cutoff");
                const data = result.data;

                model.setProperty("/status", data.status);
                model.setProperty("/totalItems", data.totalItems);
                model.setProperty("/itemsProcessed", data.itemsProcessed);
                model.setProperty("/itemsSucceeded", data.itemsSucceeded);
                model.setProperty("/itemsFailed", data.itemsFailed);
                model.setProperty("/itemsSkipped", data.itemsSkipped);
                model.setProperty("/items", data.items || []);
                model.setProperty("/startedAt", data.startedAt);
                model.setProperty("/completedAt", data.completedAt);

                // Format timestamps
                if (data.startedAt) {
                    model.setProperty("/startedAtFormatted", new Date(data.startedAt).toLocaleString());
                }
                if (data.completedAt) {
                    model.setProperty("/completedAtFormatted", new Date(data.completedAt).toLocaleString());
                }

                // Calculate progress
                const progressPercent = data.totalItems > 0 ? Math.round((data.itemsProcessed / data.totalItems) * 100) : 0;
                model.setProperty("/progressPercent", progressPercent);
                model.setProperty("/progressText", `${data.itemsProcessed} / ${data.totalItems}`);

                // Stop polling if completed
                if (data.status === "COMPLETED" || data.status === "FAILED" || data.status === "PARTIALLY_FAILED") {
                    this.stopCutoffPolling();
                    console.log("[ParkedTimesheet] Cutoff processing completed:", data.status);
                }
            }
        } catch (error) {
            console.error("[ParkedTimesheet] Error polling cutoff progress:", error);
        }
    }

    public async onRefreshCutoffResults(): Promise<void> {
        const model = this.getViewModel("cutoff");
        const batchId = model.getProperty("/batchId") as string;

        if (batchId) {
            await this.pollCutoffProgress(batchId);
        }
    }

    public onCutoffItemPress(event: Event): void {
        const source = event.getSource() as Control;
        const context = source.getBindingContext("cutoff");

        if (!context) {
            return;
        }

        const item = context.getObject() as CutoffItemDetail;

        // Build details message
        let details = `Employee: ${item.employeeId}\nDate: ${item.eventDate}\nCheck Type: ${item.checkType}\nStatus: ${item.status}\n`;

        if (item.waCancelCPIStatus) {
            details += `\nWA Cancel:\n  Status: ${item.waCancelCPIStatus}\n  Time: ${item.waCancelledAt ? new Date(item.waCancelledAt).toLocaleString() : '-'}`;
        }

        if (item.tsPostCPIStatus) {
            details += `\n\nTS Post:\n  Status: ${item.tsPostCPIStatus}\n  Time: ${item.tsPostedAt ? new Date(item.tsPostedAt).toLocaleString() : '-'}\n  SF UUID: ${item.sfTimeEventUUID || '-'}`;
        }

        if (item.errorMessage) {
            details += `\n\nError (${item.errorStage || 'Unknown'}):\n${item.errorMessage}`;
        }

        MessageBox.information(details, {
            title: "Cutoff Item Details"
        });
    }
}
