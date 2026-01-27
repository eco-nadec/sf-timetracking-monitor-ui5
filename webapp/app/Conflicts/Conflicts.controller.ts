import BaseController from "../../controller/BaseController.controller";
import { Apis } from "../../shared/apis";

/**
 * Conflicts Controller
 * @namespace timeTracking.monitor.app.Conflicts
 */
export default class ConflictsController extends BaseController {

    public onInit(): void {
        this.getRouter().getRoute("RouteConflicts")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private onRouteMatched(): void {
        // Load conflicts when implemented
        console.log("[Conflicts] Route matched");
    }

    public onNavBack(): void {
        this.navTo("RouteHome");
    }

    public async onDetectConflicts(): Promise<void> {
        try {
            this.setBusy(true);
            this.showMessageToast("Detecting conflicts...");

            const result = await Apis.detectConflicts();

            if (result.success) {
                const count = result.data?.conflictsFound || 0;
                this.showMessageToast(`Detection complete. ${count} conflict(s) found.`);
            } else {
                this.showError(result.message || "Detection failed");
            }
        } catch (error) {
            console.error("[Conflicts] Detection failed:", error);
            this.showError("Conflict detection failed. Please try again.");
        } finally {
            this.setBusy(false);
        }
    }
}
