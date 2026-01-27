import BaseController from "../../controller/BaseController.controller";
import { Apis } from "../../shared/apis";

/**
 * WorkAssignment Controller
 * @namespace timeTracking.monitor.app.WorkAssignment
 */
export default class WorkAssignmentController extends BaseController {

    public onInit(): void {
        this.getRouter().getRoute("RouteWorkAssignment")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private onRouteMatched(): void {
        // Load work assignments when implemented
        console.log("[WorkAssignment] Route matched");
    }

    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    public async onSync(): Promise<void> {
        try {
            this.setBusy(true);
            this.showMessageToast("Syncing work assignments...");

            const result = await Apis.syncWorkAssignments();

            if (result.success) {
                this.showMessageToast(result.data?.message || "Sync completed");
            } else {
                this.showError(result.message || "Sync failed");
            }
        } catch (error) {
            console.error("[WorkAssignment] Sync failed:", error);
            this.showError("Sync failed. Please try again.");
        } finally {
            this.setBusy(false);
        }
    }
}
