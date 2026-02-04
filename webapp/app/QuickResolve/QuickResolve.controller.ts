import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";
import { DirectConflict } from "../../shared/types";
import MessageBox from "sap/m/MessageBox";

interface QuickResolveModel {
    fromDate: string;
    toDate: string;
    isLoading: boolean;
    isResolving: boolean;
    conflicts: DirectConflict[];
    conflictCount: number;
    hasDetected: boolean;
    statistics: {
        total: number;
    };
}

/**
 * Quick Resolve Controller
 * Simplified conflict detection and batch resolution
 * @namespace timeTracking.monitor.app.QuickResolve
 */
export default class QuickResolveController extends BaseController {

    public onInit(): void {
        // Calculate default dates (current month)
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        const defaultFromDate = firstDay.toISOString().split('T')[0];
        const defaultToDate = lastDay.toISOString().split('T')[0];

        // Initialize model
        const quickResolveModel = new JSONModel<QuickResolveModel>({
            fromDate: defaultFromDate,
            toDate: defaultToDate,
            isLoading: false,
            isResolving: false,
            conflicts: [],
            conflictCount: 0,
            hasDetected: false,
            statistics: {
                total: 0
            }
        });
        this.setViewModel(quickResolveModel, "quickResolve");

        this.getRouter().getRoute("RouteQuickResolve")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private onRouteMatched(): void {
        console.log("[QuickResolve] Route matched");
    }

    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    /**
     * Refresh - reload conflicts using direct API
     */
    public async onRefresh(): Promise<void> {
        const model = this.getViewModel("quickResolve");
        const hasDetected = model.getProperty("/hasDetected");

        if (hasDetected) {
            await this.onDetectConflicts();
            this.showMessageToast("Conflicts refreshed");
        }
    }

    /**
     * Detect conflicts for the selected date range using direct API (no batch storage)
     */
    public async onDetectConflicts(): Promise<void> {
        const model = this.getViewModel("quickResolve");
        const fromDate = model.getProperty("/fromDate");
        const toDate = model.getProperty("/toDate");

        // Validation
        if (!fromDate || !toDate) {
            this.showError("Please select both From and To dates");
            return;
        }

        if (new Date(fromDate) > new Date(toDate)) {
            this.showError("From date must be before To date");
            return;
        }

        try {
            model.setProperty("/isLoading", true);
            model.setProperty("/hasDetected", false);

            console.log(`[QuickResolve] Detecting conflicts directly from ${fromDate} to ${toDate}`);

            // Single API call - get conflicts directly (no batch created)
            const result = await Apis.getWAConflictsDirect(fromDate, toDate);

            if (!result.success) {
                this.showError(result.message || "Failed to detect conflicts");
                return;
            }

            const conflicts = result.data || [];

            console.log(`[QuickResolve] Direct detection complete. Found ${conflicts.length} conflicts`);

            // Update model with conflicts
            model.setProperty("/conflicts", conflicts);
            model.setProperty("/conflictCount", conflicts.length);
            model.setProperty("/statistics", { total: conflicts.length });
            model.setProperty("/hasDetected", true);

            if (conflicts.length > 0) {
                this.showMessageToast(`Found ${conflicts.length} conflict(s)`);
            } else {
                this.showMessageToast("No conflicts found for the selected period");
            }

        } catch (error) {
            console.error("[QuickResolve] Direct detection failed:", error);
            this.showError("Conflict detection failed");
        } finally {
            model.setProperty("/isLoading", false);
        }
    }

    /**
     * Resolve all conflicts using direct API (no batch storage)
     */
    public async onResolveAll(): Promise<void> {
        const model = this.getViewModel("quickResolve");
        const conflicts = model.getProperty("/conflicts") as DirectConflict[];

        if (conflicts.length === 0) {
            this.showError("No conflicts to resolve");
            return;
        }

        MessageBox.confirm(
            `Are you sure you want to resolve all ${conflicts.length} conflict(s)?\n\nThis will execute the proposed actions via CPI.`,
            {
                title: "Confirm Batch Resolution",
                onClose: async (action: string) => {
                    if (action === MessageBox.Action.OK) {
                        await this.resolveConflictsDirect(conflicts);
                    }
                }
            }
        );
    }

    /**
     * Execute direct resolution (no batch storage)
     */
    private async resolveConflictsDirect(conflicts: DirectConflict[]): Promise<void> {
        const model = this.getViewModel("quickResolve");

        try {
            model.setProperty("/isResolving", true);
            this.showMessageToast(`Resolving ${conflicts.length} conflict(s)...`);

            // Call direct resolution API (passes conflict details, not IDs)
            const result = await Apis.resolveWAConflictsDirect(conflicts);

            if (result.success && result.data) {
                const succeeded = result.data.succeeded || 0;
                const failed = result.data.failed || 0;

                if (failed === 0) {
                    this.showSuccess(
                        `Successfully resolved all ${succeeded} conflict(s)`,
                        "Resolution Complete"
                    );
                    // Clear conflicts since they're all resolved
                    model.setProperty("/conflicts", []);
                    model.setProperty("/conflictCount", 0);
                    model.setProperty("/statistics", { total: 0 });
                } else {
                    this.showMessageToast(
                        `Resolution complete: ${succeeded} succeeded, ${failed} failed`
                    );
                    // Refresh to get updated conflict list
                    await this.onDetectConflicts();
                }
            } else {
                this.showError(result.message || "Resolution failed");
            }
        } catch (error) {
            console.error("[QuickResolve] Direct resolution failed:", error);
            this.showError("Resolution failed");
        } finally {
            model.setProperty("/isResolving", false);
        }
    }

    // ============ Formatters ============

    // Leave types that allow WA trimming (trimmable/partial leave types)
    private readonly TRIMMABLE_TYPES = ['9000', '11000', 'TOIL VAC'];

    /**
     * Format timestamp to time string
     */
    public formatTime(timestamp: string): string {
        if (!timestamp) return "-";
        try {
            const date = new Date(timestamp);
            if (isNaN(date.getTime())) return "-";
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch {
            return "-";
        }
    }

    /**
     * Format leave type code to display text
     */
    public formatLeaveType(typeCode: string): string {
        if (!typeCode) return "-";

        const typeMap: { [key: string]: string } = {
            '9000': 'Work Assignment',
            '11000': 'Personal Time Off',
            'TOIL VAC': 'Days In Lieu',
            '5000': 'Annual Leave',
            '5005': 'Sick Leave',
            '1100': 'Annual Leave',
            '1110': 'Unpaid Leave',
            '1105': 'Sick Leave',
            '1145': 'Child Birth Leave',
            '1115': 'Leave w/o Permission',
            '1155': 'Death Leave',
            '1130': 'Marriage Leave',
            '7000': 'Annual Leave',
            '1150': 'Examination Leave',
            '1505': 'On Training',
            '1135': 'Maternity Leave',
            '4040': 'Child Birth Leave',
            '4000': 'Annual Leave',
            '2000': 'Annual Leave'
        };
        return typeMap[typeCode] || typeCode;
    }

    /**
     * Format leave type state - trimmable types are Success, non-trimmable are Error
     */
    public formatLeaveTypeState(typeCode: string): string {
        if (!typeCode) return "None";
        return this.TRIMMABLE_TYPES.includes(typeCode) ? "Success" : "Error";
    }

    /**
     * Format conflict type for display
     */
    public formatConflictType(type: string): string {
        const typeMap: { [key: string]: string } = {
            'WA_INSIDE_TS': 'WA Inside TS',
            'TS_INSIDE_WA': 'TS Inside WA',
            'PARTIAL_CHECKOUT_OVERLAP': 'Checkout Overlap',
            'PARTIAL_CHECKIN_OVERLAP': 'Checkin Overlap',
            'FULL_LEAVE_OVERLAP': 'Full Leave Overlap',
            'COMPLEX_OVERLAP': 'Complex Overlap',
            'NO_OVERLAP': 'No Overlap'
        };
        return typeMap[type] || type;
    }

    /**
     * Format conflict type state for ObjectStatus
     */
    public formatConflictTypeState(type: string): string {
        const stateMap: { [key: string]: string } = {
            'WA_INSIDE_TS': 'Warning',
            'TS_INSIDE_WA': 'Error',
            'PARTIAL_CHECKOUT_OVERLAP': 'Warning',
            'PARTIAL_CHECKIN_OVERLAP': 'Warning',
            'FULL_LEAVE_OVERLAP': 'Error',
            'COMPLEX_OVERLAP': 'Error',
            'NO_OVERLAP': 'Success'
        };
        return stateMap[type] || 'None';
    }

    /**
     * Format proposed action for display
     */
    public formatProposedAction(action: string): string {
        const actionMap: { [key: string]: string } = {
            'DELETE_WA': 'Delete WA',
            'DELETE_TS_EVENTS': 'Delete TS',
            'TRIM_WA_START': 'Trim WA Start',
            'TRIM_WA_END': 'Trim WA End',
            'MANUAL_REVIEW': 'Manual Review',
            'NONE': 'None'
        };
        return actionMap[action] || action;
    }
}
