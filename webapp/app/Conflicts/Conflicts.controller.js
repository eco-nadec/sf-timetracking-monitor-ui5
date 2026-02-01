import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";
import Fragment from "sap/ui/core/Fragment";
// Note: Dialog is still used for ConflictDetailsDialog
import MessageBox from "sap/m/MessageBox";
/**
 * Conflicts Controller
 * Manages WA-TS conflict detection and resolution
 * @namespace timeTracking.monitor.app.Conflicts
 */
export default class ConflictsController extends BaseController {
    detailsDialog = null;
    onInit() {
        // Calculate default dates (current month)
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        const defaultFromDate = firstDay.toISOString().split('T')[0];
        const defaultToDate = lastDay.toISOString().split('T')[0];
        // Initialize conflicts model with default dates
        const conflictsModel = new JSONModel({
            isLoading: false,
            conflicts: [],
            conflictCount: 0,
            selectedCount: 0,
            hasSelection: false,
            filters: {
                status: "",
                conflictType: "",
                employeeId: ""
            },
            statistics: {
                total: 0,
                detected: 0,
                resolved: 0,
                failed: 0
            },
            // Detection - set default dates immediately to avoid DatePicker errors
            detectFromDate: defaultFromDate,
            detectToDate: defaultToDate,
            detectEmployeeId: "",
            isDetecting: false,
            // Details dialog
            selectedConflict: null,
            // Preview wizard - Step 1: Work Assignments
            previewWorkAssignments: [],
            previewWACount: 0,
            hasPreviewedWAs: false,
            isPreviewLoading: false,
            currentWizardStep: "step1",
            // Step 2: Daily conflict checks
            dailyConflictChecks: [],
            dailyCheckCount: 0,
            potentialConflictsCount: 0,
            hasCheckedOverlaps: false,
            isCheckingOverlaps: false
        });
        this.setViewModel(conflictsModel, "conflicts");
        this.getRouter().getRoute("RouteConflicts")?.attachPatternMatched(this.onRouteMatched, this);
    }
    async onRouteMatched() {
        console.log("[Conflicts] Route matched");
        // Load existing conflicts for step 3
        await this.loadConflicts();
    }
    onNavBack() {
        this.navTo("RouteHome");
    }
    /**
     * Load conflicts from server
     */
    async loadConflicts() {
        const model = this.getViewModel("conflicts");
        const filters = model.getProperty("/filters");
        try {
            model.setProperty("/isLoading", true);
            const result = await Apis.getDetectedConflicts({
                status: filters.status || undefined,
                conflictType: filters.conflictType || undefined,
                employeeId: filters.employeeId || undefined,
                limit: 200
            });
            if (result.success && result.data) {
                model.setProperty("/conflicts", result.data);
                model.setProperty("/conflictCount", result.data.length);
                // Calculate statistics
                const stats = {
                    total: result.data.length,
                    detected: result.data.filter(c => c.status === 'DETECTED').length,
                    resolved: result.data.filter(c => c.status === 'RESOLVED').length,
                    failed: result.data.filter(c => c.status === 'FAILED').length
                };
                model.setProperty("/statistics", stats);
            }
            else {
                this.showError(result.message || "Failed to load conflicts");
            }
        }
        catch (error) {
            console.error("[Conflicts] Load failed:", error);
            this.showError("Failed to load conflicts");
        }
        finally {
            model.setProperty("/isLoading", false);
        }
    }
    /**
     * Refresh data based on current wizard step
     */
    async onRefresh() {
        const model = this.getViewModel("conflicts");
        const currentStep = model.getProperty("/currentWizardStep");
        if (currentStep === "step1" && model.getProperty("/hasPreviewedWAs")) {
            await this.onPreviewWorkAssignments();
            this.showMessageToast("Work assignments refreshed");
        }
        else if (currentStep === "step2" && model.getProperty("/hasCheckedOverlaps")) {
            await this.onCheckOverlaps();
            this.showMessageToast("Overlap check refreshed");
        }
        else if (currentStep === "step4") {
            await this.loadConflicts();
            this.showMessageToast("Conflicts list refreshed");
        }
        else {
            this.showMessageToast("Nothing to refresh");
        }
    }
    /**
     * Handle filter change
     */
    onFilterChange() {
        this.loadConflicts();
    }
    /**
     * Handle employee search
     */
    onEmployeeSearch(oEvent) {
        const query = oEvent.getParameter("query") || oEvent.getParameter("newValue") || "";
        const model = this.getViewModel("conflicts");
        model.setProperty("/filters/employeeId", query);
        // Debounce the search
        if (this._searchTimeout) {
            clearTimeout(this._searchTimeout);
        }
        this._searchTimeout = setTimeout(() => {
            this.loadConflicts();
        }, 300);
    }
    /**
     * Handle table selection change
     */
    onSelectionChange() {
        const table = this.byId("conflictsTable");
        const selectedItems = table.getSelectedItems();
        const model = this.getViewModel("conflicts");
        model.setProperty("/selectedCount", selectedItems.length);
        model.setProperty("/hasSelection", selectedItems.length > 0);
    }
    // ============ Wizard Navigation ============
    /**
     * Handle wizard step selection
     */
    onWizardStepSelect() {
        // Step selection is handled by model binding
    }
    /**
     * Start a new detection (reset to step 1)
     */
    onNewDetection() {
        const model = this.getViewModel("conflicts");
        // Reset to step 1 with default dates
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        model.setProperty("/detectFromDate", firstDay.toISOString().split('T')[0]);
        model.setProperty("/detectToDate", lastDay.toISOString().split('T')[0]);
        model.setProperty("/detectEmployeeId", "");
        model.setProperty("/isDetecting", false);
        model.setProperty("/currentWizardStep", "step1");
        // Reset Step 1
        model.setProperty("/previewWorkAssignments", []);
        model.setProperty("/previewWACount", 0);
        model.setProperty("/hasPreviewedWAs", false);
        model.setProperty("/isPreviewLoading", false);
        // Reset Step 2
        model.setProperty("/dailyConflictChecks", []);
        model.setProperty("/dailyCheckCount", 0);
        model.setProperty("/potentialConflictsCount", 0);
        model.setProperty("/hasCheckedOverlaps", false);
        model.setProperty("/isCheckingOverlaps", false);
    }
    /**
     * Start conflict detection
     */
    async onStartDetection() {
        const model = this.getViewModel("conflicts");
        const fromDate = model.getProperty("/detectFromDate");
        const toDate = model.getProperty("/detectToDate");
        const employeeId = model.getProperty("/detectEmployeeId");
        if (!fromDate || !toDate) {
            this.showError("Please select date range");
            return;
        }
        try {
            model.setProperty("/isDetecting", true);
            const result = await Apis.detectWAConflicts(fromDate, toDate, employeeId || undefined);
            if (result.success && result.data) {
                this.showMessageToast(`Detection complete. Found ${result.data.conflictsFound} conflict(s).`);
                await this.loadConflicts();
                // Navigate to step 4 to view the results
                model.setProperty("/currentWizardStep", "step4");
            }
            else {
                this.showError(result.message || "Detection failed");
            }
        }
        catch (error) {
            console.error("[Conflicts] Detection failed:", error);
            this.showError("Conflict detection failed");
        }
        finally {
            model.setProperty("/isDetecting", false);
        }
    }
    // ============ Preview Work Assignments (Wizard Step 1) ============
    /**
     * Step 1: Preview work assignments for the selected period (simple list)
     */
    async onPreviewWorkAssignments() {
        const model = this.getViewModel("conflicts");
        const fromDate = model.getProperty("/detectFromDate");
        const toDate = model.getProperty("/detectToDate");
        const employeeId = model.getProperty("/detectEmployeeId");
        if (!fromDate || !toDate) {
            this.showError("Please select date range");
            return;
        }
        try {
            model.setProperty("/isPreviewLoading", true);
            const waResult = await Apis.getWorkAssignmentsForPeriod(fromDate, toDate, employeeId || undefined);
            if (!waResult.success || !waResult.data) {
                this.showError(waResult.message || "Failed to fetch work assignments");
                return;
            }
            const workAssignments = waResult.data;
            console.log(`[Conflicts] Fetched ${workAssignments.length} work assignments`);
            // Convert to simple preview format (use startDate as endDate if null)
            const previewData = workAssignments.map(wa => ({
                ID: wa.ID,
                sfAssignmentId: wa.sfAssignmentId,
                employeeId: wa.employeeId,
                employeeName: wa.employeeName || wa.employeeId,
                startDate: wa.startDate,
                endDate: wa.endDate || wa.startDate,
                startTime: wa.startTime || "00:00",
                endTime: wa.endTime || "23:59"
            }));
            // Sort by start date descending
            previewData.sort((a, b) => b.startDate.localeCompare(a.startDate));
            model.setProperty("/previewWorkAssignments", previewData);
            model.setProperty("/previewWACount", previewData.length);
            model.setProperty("/hasPreviewedWAs", true);
            // Reset step 2 data when previewing again
            model.setProperty("/hasCheckedOverlaps", false);
            model.setProperty("/dailyConflictChecks", []);
            model.setProperty("/potentialConflictsCount", 0);
        }
        catch (error) {
            console.error("[Conflicts] Preview failed:", error);
            this.showError("Failed to preview work assignments");
        }
        finally {
            model.setProperty("/isPreviewLoading", false);
        }
    }
    /**
     * Step 2: Check for overlaps between WAs and timesheets
     */
    async onCheckOverlaps() {
        const model = this.getViewModel("conflicts");
        const fromDate = model.getProperty("/detectFromDate");
        const toDate = model.getProperty("/detectToDate");
        const employeeId = model.getProperty("/detectEmployeeId");
        const workAssignments = model.getProperty("/previewWorkAssignments");
        if (!workAssignments || workAssignments.length === 0) {
            this.showError("No work assignments to check");
            return;
        }
        try {
            model.setProperty("/isCheckingOverlaps", true);
            // Fetch timesheets for the period
            const tsResult = await Apis.getTimesheetsForPeriod(fromDate, toDate, employeeId || undefined);
            if (!tsResult.success || !tsResult.data) {
                this.showError(tsResult.message || "Failed to fetch timesheets");
                return;
            }
            const timesheets = tsResult.data;
            console.log(`[Conflicts] Fetched ${timesheets.length} timesheets for overlap check`);
            // Create daily conflict checks
            const dailyChecks = this.createDailyConflictChecks(workAssignments, timesheets, fromDate, toDate);
            model.setProperty("/dailyConflictChecks", dailyChecks);
            model.setProperty("/dailyCheckCount", dailyChecks.length);
            model.setProperty("/potentialConflictsCount", dailyChecks.filter(c => c.hasPotentialConflict).length);
            model.setProperty("/hasCheckedOverlaps", true);
            console.log(`[Conflicts] Daily checks: ${dailyChecks.length} entries, ${dailyChecks.filter(c => c.hasPotentialConflict).length} potential conflicts`);
        }
        catch (error) {
            console.error("[Conflicts] Check overlaps failed:", error);
            this.showError("Failed to check overlaps");
        }
        finally {
            model.setProperty("/isCheckingOverlaps", false);
        }
    }
    /**
     * Create daily conflict check entries by matching WAs with timesheets
     */
    createDailyConflictChecks(workAssignments, timesheets, fromDate, toDate) {
        const dailyChecks = [];
        // Create a map of timesheets by employeeId and date for quick lookup
        const tsMap = new Map();
        for (const ts of timesheets) {
            const key = `${ts.employeeId}_${ts.eventDate}`;
            tsMap.set(key, ts);
        }
        const periodStart = new Date(fromDate);
        const periodEnd = new Date(toDate);
        // For each work assignment, generate daily entries within the period
        for (const wa of workAssignments) {
            const waStart = new Date(wa.startDate);
            // Use endDate or startDate (single day) if no endDate
            let waEnd;
            if (wa.endDate && wa.endDate !== wa.startDate) {
                waEnd = new Date(wa.endDate);
            }
            else {
                // Single day assignment - endDate same as startDate
                waEnd = new Date(wa.startDate);
            }
            // Calculate the effective date range
            const effectiveStart = new Date(Math.max(waStart.getTime(), periodStart.getTime()));
            const effectiveEnd = new Date(Math.min(waEnd.getTime(), periodEnd.getTime()));
            if (isNaN(effectiveStart.getTime()) || isNaN(effectiveEnd.getTime())) {
                continue;
            }
            // For each day in the effective range
            const currentDate = new Date(effectiveStart);
            while (currentDate <= effectiveEnd) {
                const dateStr = currentDate.toISOString().split('T')[0];
                const tsKey = `${wa.employeeId}_${dateStr}`;
                const matchingTs = tsMap.get(tsKey);
                let hasTimesheet = false;
                let timesheetCheckIn;
                let timesheetCheckOut;
                let hasPotentialConflict = false;
                if (matchingTs) {
                    hasTimesheet = true;
                    timesheetCheckIn = this.extractTimeFromISO(matchingTs.checkInTime || '');
                    timesheetCheckOut = this.extractTimeFromISO(matchingTs.checkOutTime || '');
                    // Check for potential overlap
                    if (timesheetCheckIn && timesheetCheckOut && timesheetCheckIn !== "00:00") {
                        hasPotentialConflict = this.hasTimeOverlap(wa.startTime, wa.endTime, timesheetCheckIn, timesheetCheckOut);
                    }
                }
                dailyChecks.push({
                    waId: wa.ID,
                    employeeId: wa.employeeId,
                    employeeName: wa.employeeName,
                    date: dateStr,
                    waStartTime: wa.startTime,
                    waEndTime: wa.endTime,
                    hasTimesheet,
                    timesheetCheckIn,
                    timesheetCheckOut,
                    hasPotentialConflict
                });
                currentDate.setDate(currentDate.getDate() + 1);
            }
        }
        // Sort by date descending, then by employee
        dailyChecks.sort((a, b) => {
            const dateCompare = b.date.localeCompare(a.date);
            if (dateCompare !== 0)
                return dateCompare;
            return a.employeeName.localeCompare(b.employeeName);
        });
        return dailyChecks;
    }
    /**
     * Extract time (HH:mm) from ISO timestamp or date string
     * Returns "00:00" for plain dates without time component
     */
    extractTimeFromISO(isoString) {
        if (!isoString)
            return "00:00";
        try {
            // Check if it contains a time component
            if (isoString.includes('T')) {
                const date = new Date(isoString);
                if (!isNaN(date.getTime())) {
                    const hours = date.getHours().toString().padStart(2, '0');
                    const minutes = date.getMinutes().toString().padStart(2, '0');
                    return `${hours}:${minutes}`;
                }
            }
            // Plain date string (e.g., "2026-01-21") - no time info available
            return "00:00";
        }
        catch {
            return "00:00";
        }
    }
    /**
     * Check if WA time overlaps with timesheet time
     */
    hasTimeOverlap(waStartTime, waEndTime, tsCheckIn, tsCheckOut) {
        // Convert time strings to minutes for comparison
        const toMinutes = (timeStr) => {
            if (!timeStr)
                return 0;
            // Handle both HH:mm and HH:mm:ss formats
            const parts = timeStr.split(':');
            return parseInt(parts[0]) * 60 + parseInt(parts[1] || '0');
        };
        const waStart = toMinutes(waStartTime);
        const waEnd = toMinutes(waEndTime);
        const tsStart = toMinutes(tsCheckIn);
        const tsEnd = toMinutes(tsCheckOut);
        // Check for any overlap
        // Two intervals [a,b] and [c,d] overlap if max(a,c) < min(b,d)
        return Math.max(waStart, tsStart) < Math.min(waEnd, tsEnd);
    }
    /**
     * Navigate to wizard step 2 (Run Detection)
     */
    onGoToStep2() {
        const model = this.getViewModel("conflicts");
        model.setProperty("/currentWizardStep", "step2");
    }
    /**
     * Navigate back to wizard step 1 (Select Period)
     */
    onBackToStep1() {
        const model = this.getViewModel("conflicts");
        model.setProperty("/currentWizardStep", "step1");
    }
    /**
     * Navigate to step 3 (Run Detection)
     */
    onGoToStep3() {
        const model = this.getViewModel("conflicts");
        model.setProperty("/currentWizardStep", "step3");
    }
    /**
     * Navigate back to step 2 (Check Overlaps)
     */
    onBackToStep2() {
        const model = this.getViewModel("conflicts");
        model.setProperty("/currentWizardStep", "step2");
    }
    /**
     * Navigate to step 4 (View Conflicts)
     */
    onGoToStep4() {
        const model = this.getViewModel("conflicts");
        model.setProperty("/currentWizardStep", "step4");
    }
    // ============ View Details Dialog ============
    /**
     * View conflict details
     */
    async onViewDetails(oEvent) {
        const source = oEvent.getSource();
        const context = source.getBindingContext("conflicts");
        const conflict = context.getObject();
        await this.showConflictDetails(conflict.conflictId);
    }
    /**
     * Handle conflict row press
     */
    async onConflictPress(oEvent) {
        const source = oEvent.getSource();
        const context = source.getBindingContext("conflicts");
        const conflict = context?.getObject();
        if (conflict) {
            await this.showConflictDetails(conflict.conflictId);
        }
    }
    /**
     * Show conflict details dialog
     */
    async showConflictDetails(conflictId) {
        const model = this.getViewModel("conflicts");
        try {
            this.setBusy(true);
            const result = await Apis.getConflictDetails(conflictId);
            if (result.success && result.data) {
                model.setProperty("/selectedConflict", result.data);
                if (!this.detailsDialog) {
                    this.detailsDialog = await Fragment.load({
                        id: this.getView()?.getId(),
                        name: "timeTracking.monitor.app.Conflicts.ConflictDetailsDialog",
                        controller: this
                    });
                    this.getView()?.addDependent(this.detailsDialog);
                }
                this.detailsDialog.open();
            }
            else {
                this.showError(result.message || "Failed to load conflict details");
            }
        }
        catch (error) {
            console.error("[Conflicts] Load details failed:", error);
            this.showError("Failed to load conflict details");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * Close details dialog
     */
    onCloseDetailsDialog() {
        if (this.detailsDialog) {
            this.detailsDialog.close();
        }
    }
    // ============ Resolve Conflicts ============
    /**
     * Resolve single conflict from table action button
     */
    async onResolveConflict(oEvent) {
        const source = oEvent.getSource();
        const context = source.getBindingContext("conflicts");
        const conflict = context.getObject();
        MessageBox.confirm(`Resolve this conflict?\n\nAction: ${this.formatProposedAction(conflict.proposedAction)}\nEmployee: ${conflict.employeeName}\nDate: ${conflict.waDate}`, {
            title: "Confirm Resolution",
            onClose: async (action) => {
                if (action === MessageBox.Action.OK) {
                    await this.resolveConflictById(conflict.conflictId);
                }
            }
        });
    }
    /**
     * Resolve conflict from details dialog
     */
    async onResolveFromDetails() {
        const model = this.getViewModel("conflicts");
        const conflict = model.getProperty("/selectedConflict");
        if (!conflict)
            return;
        MessageBox.confirm(`Execute resolution?\n\nAction: ${this.formatProposedAction(conflict.proposedAction)}`, {
            title: "Confirm Resolution",
            onClose: async (action) => {
                if (action === MessageBox.Action.OK) {
                    this.onCloseDetailsDialog();
                    await this.resolveConflictById(conflict.conflictId);
                }
            }
        });
    }
    /**
     * Resolve a single conflict by ID
     */
    async resolveConflictById(conflictId) {
        try {
            this.setBusy(true);
            const result = await Apis.resolveWAConflict(conflictId);
            if (result.success && result.data?.success) {
                this.showMessageToast(`Conflict resolved: ${result.data.message}`);
                await this.loadConflicts();
            }
            else {
                this.showError(result.data?.message || result.message || "Resolution failed");
            }
        }
        catch (error) {
            console.error("[Conflicts] Resolution failed:", error);
            this.showError("Resolution failed");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * Resolve selected conflicts in batch
     */
    async onResolveSelected() {
        const table = this.byId("conflictsTable");
        const selectedItems = table.getSelectedItems();
        if (selectedItems.length === 0) {
            this.showError("No conflicts selected");
            return;
        }
        const conflictIds = selectedItems.map(item => {
            const context = item.getBindingContext("conflicts");
            const conflict = context?.getObject();
            return conflict.conflictId;
        });
        MessageBox.confirm(`Resolve ${conflictIds.length} conflict(s)?\n\nThis will execute all proposed actions.`, {
            title: "Confirm Batch Resolution",
            onClose: async (action) => {
                if (action === MessageBox.Action.OK) {
                    await this.resolveConflictsBatch(conflictIds);
                }
            }
        });
    }
    /**
     * Resolve multiple conflicts in batch
     */
    async resolveConflictsBatch(conflictIds) {
        try {
            this.setBusy(true);
            this.showMessageToast(`Resolving ${conflictIds.length} conflict(s)...`);
            const result = await Apis.resolveWAConflictsBatch(conflictIds);
            if (result.success && result.data) {
                this.showMessageToast(`Batch resolution complete: ${result.data.succeeded} succeeded, ${result.data.failed} failed`);
                await this.loadConflicts();
            }
            else {
                this.showError(result.message || "Batch resolution failed");
            }
        }
        catch (error) {
            console.error("[Conflicts] Batch resolution failed:", error);
            this.showError("Batch resolution failed");
        }
        finally {
            this.setBusy(false);
        }
    }
    // ============ Skip Conflicts ============
    /**
     * Skip selected conflicts
     */
    async onSkipSelected() {
        const table = this.byId("conflictsTable");
        const selectedItems = table.getSelectedItems();
        if (selectedItems.length === 0) {
            this.showError("No conflicts selected");
            return;
        }
        MessageBox.confirm(`Skip ${selectedItems.length} conflict(s)?\n\nThey will be marked as skipped and won't appear in future detections.`, {
            title: "Confirm Skip",
            onClose: async (action) => {
                if (action === MessageBox.Action.OK) {
                    await this.skipSelectedConflicts(selectedItems);
                }
            }
        });
    }
    /**
     * Skip multiple conflicts
     */
    async skipSelectedConflicts(selectedItems) {
        try {
            this.setBusy(true);
            let succeeded = 0;
            let failed = 0;
            for (const item of selectedItems) {
                const context = item.getBindingContext("conflicts");
                const conflict = context?.getObject();
                const result = await Apis.skipWAConflict(conflict.conflictId, "Skipped by user");
                if (result.success) {
                    succeeded++;
                }
                else {
                    failed++;
                }
            }
            this.showMessageToast(`Skip complete: ${succeeded} succeeded, ${failed} failed`);
            await this.loadConflicts();
        }
        catch (error) {
            console.error("[Conflicts] Skip failed:", error);
            this.showError("Skip operation failed");
        }
        finally {
            this.setBusy(false);
        }
    }
    /**
     * Skip conflict from details dialog
     */
    async onSkipFromDetails() {
        const model = this.getViewModel("conflicts");
        const conflict = model.getProperty("/selectedConflict");
        if (!conflict)
            return;
        MessageBox.confirm("Skip this conflict?", {
            title: "Confirm Skip",
            onClose: async (action) => {
                if (action === MessageBox.Action.OK) {
                    this.onCloseDetailsDialog();
                    try {
                        this.setBusy(true);
                        const result = await Apis.skipWAConflict(conflict.conflictId, "Skipped by user");
                        if (result.success) {
                            this.showMessageToast("Conflict skipped");
                            await this.loadConflicts();
                        }
                        else {
                            this.showError(result.message || "Skip failed");
                        }
                    }
                    catch (error) {
                        this.showError("Skip operation failed");
                    }
                    finally {
                        this.setBusy(false);
                    }
                }
            }
        });
    }
    // ============ Formatters ============
    /**
     * Format timestamp to time string
     */
    formatTime(timestamp) {
        if (!timestamp)
            return "-";
        const date = new Date(timestamp);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    /**
     * Format conflict type for display
     */
    formatConflictType(type) {
        const typeMap = {
            'WA_INSIDE_TS': 'WA Inside TS',
            'TS_INSIDE_WA': 'TS Inside WA',
            'PARTIAL_CHECKOUT_OVERLAP': 'Checkout Overlap',
            'PARTIAL_CHECKIN_OVERLAP': 'Checkin Overlap',
            'COMPLEX_OVERLAP': 'Complex Overlap',
            'NO_OVERLAP': 'No Overlap'
        };
        return typeMap[type] || type;
    }
    /**
     * Format conflict type state for ObjectStatus
     */
    formatConflictTypeState(type) {
        const stateMap = {
            'WA_INSIDE_TS': 'Warning',
            'TS_INSIDE_WA': 'Error',
            'PARTIAL_CHECKOUT_OVERLAP': 'Warning',
            'PARTIAL_CHECKIN_OVERLAP': 'Warning',
            'COMPLEX_OVERLAP': 'Error',
            'NO_OVERLAP': 'Success'
        };
        return stateMap[type] || 'None';
    }
    /**
     * Format proposed action for display
     */
    formatProposedAction(action) {
        const actionMap = {
            'DELETE_WA': 'Delete WA',
            'DELETE_TS_EVENTS': 'Delete TS Events',
            'TRIM_CHECKOUT': 'Trim Checkout',
            'TRIM_CHECKIN': 'Trim Checkin',
            'MANUAL_REVIEW': 'Manual Review',
            'NONE': 'None'
        };
        return actionMap[action] || action;
    }
    /**
     * Format status state for ObjectStatus
     */
    formatStatusState(status) {
        const stateMap = {
            'DETECTED': 'Warning',
            'RESOLVING': 'Information',
            'RESOLVED': 'Success',
            'FAILED': 'Error',
            'SKIPPED': 'None'
        };
        return stateMap[status] || 'None';
    }
    /**
     * Format status icon
     */
    formatStatusIcon(status) {
        const iconMap = {
            'DETECTED': 'sap-icon://warning',
            'RESOLVING': 'sap-icon://process',
            'RESOLVED': 'sap-icon://accept',
            'FAILED': 'sap-icon://error',
            'SKIPPED': 'sap-icon://decline'
        };
        return iconMap[status] || '';
    }
    /**
     * Format boolean to Yes/No
     */
    formatYesNo(value) {
        return value ? "Yes" : "No";
    }
    /**
     * Format boolean to state for ObjectStatus
     */
    formatBooleanState(value) {
        return value ? "Success" : "None";
    }
    /**
     * Format potential conflict state
     */
    formatConflictIndicatorState(value) {
        return value ? "Error" : "Success";
    }
    /**
     * Format potential conflict icon
     */
    formatConflictIndicatorIcon(value) {
        return value ? "sap-icon://warning" : "sap-icon://accept";
    }
    // Legacy detect conflicts method - redirects to new detection flow
    async onDetectConflicts() {
        this.onNewDetection();
    }
}
