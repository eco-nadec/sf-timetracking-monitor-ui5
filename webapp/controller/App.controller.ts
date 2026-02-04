import BaseController from "./BaseController.controller";
import Event from "sap/ui/base/Event";
import NavigationListItem from "sap/tnt/NavigationListItem";
import { Apis } from "../shared/apis";

/**
 * App Controller - Main navigation and shell management
 * @namespace timeTracking.monitor.controller
 */
export default class AppController extends BaseController {

    public onInit(): void {
        // Initialize side navigation state
        this.getAppModel().setProperty("/sideExpanded", true);

        // Check authentication on every route
        this.getRouter().attachRouteMatched(this.onRouteMatched, this);
    }

    private onRouteMatched(event: Event): void {
        const routeName = (event.getParameter("name") as string);

        // Allow Login route without authentication
        if (routeName === "RouteLogin") {
            return;
        }

        // Check if user is authenticated
        if (!Apis.isAuthenticated()) {
            this.navTo("RouteLogin");
            return;
        }

        // Load user info if not already loaded
        const appModel = this.getAppModel();
        if (!appModel.getProperty("/currentUser")) {
            const userInfo = Apis.getStoredUserInfo();
            if (userInfo) {
                // Generate initials from name (e.g., "John Doe" -> "JD")
                const initials = this.generateInitials(userInfo.name || "User");
                appModel.setProperty("/currentUser", {
                    ...userInfo,
                    initials
                });
                appModel.setProperty("/isLoggedIn", true);
                appModel.setProperty("/roles", userInfo.roles || []);
            }
        }
    }

    /**
     * Generate initials from name
     */
    private generateInitials(name: string): string {
        if (!name) return "U";

        const parts = name.trim().split(/\s+/);
        if (parts.length === 1) {
            return parts[0].substring(0, 2).toUpperCase();
        }

        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    public onMenuButtonPress(): void {
        const appModel = this.getAppModel();
        const expanded = appModel.getProperty("/sideExpanded");
        appModel.setProperty("/sideExpanded", !expanded);
    }

    public onNavItemSelect(event: Event): void {
        const item = event.getParameter("item") as NavigationListItem;
        const key = item.getKey();

        // Ignore section headers (they don't have keys or are disabled)
        if (!key || !item.getEnabled()) {
            return;
        }

        switch (key) {
            case "Home":
                this.navTo("RouteHome");
                break;
            case "WorkAssignment":
                this.navTo("RouteWorkAssignment");
                break;
            case "TimeSheet":
                this.navTo("RouteTimeSheet");
                break;
            case "Conflicts":
                this.navTo("RouteConflicts");
                break;
            case "SyncMonitor":
                this.navTo("RouteSyncMonitor");
                break;
            case "DeleteTimesheet":
                this.navTo("RouteDeleteTimesheet");
                break;
            case "MatrixSyncMonitor":
                this.navTo("RouteMatrixSyncMonitor");
                break;
            case "CreateMatrixRequest":
                this.navTo("RouteCreateMatrixRequest");
                break;
            case "ParkedTimesheet":
                this.navTo("RouteParkedTimesheet");
                break;
            case "MatrixSyncReport":
                this.navTo("RouteMatrixSyncReport");
                break;
            default:
                break;
        }
    }

    public onTitlePress(): void {
        // Navigate to home when title is clicked
        this.navTo("RouteHome");
    }

    public onProfilePress(): void {
        // TODO: Navigate to profile page when implemented
        // For now, just show user info
        const user = this.getAppModel().getProperty("/currentUser");
        this.showMessageToast(`Logged in as: ${user?.name || "Unknown"}`);
    }

    public onLogout(): void {
        Apis.logout();
        this.getAppModel().setProperty("/currentUser", null);
        this.getAppModel().setProperty("/isLoggedIn", false);
        this.getAppModel().setProperty("/roles", []);
        this.navTo("RouteLogin");
    }
}
