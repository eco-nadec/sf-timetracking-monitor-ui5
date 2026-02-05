import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";
import MessageBox from "sap/m/MessageBox";

interface SettingsModel {
    cutoffDay: number;
    originalCutoffDay: number;
    targetMonth: string;
    isCutoffActive: boolean;
    eligibleItemsCount: number;
    isLoading: boolean;
    hasUnsavedChanges: boolean;
}

/**
 * Settings Controller
 * Manages application settings including cutoff day configuration
 * @namespace timeTracking.monitor.app.Settings
 */
export default class SettingsController extends BaseController {

    public onInit(): void {
        const settingsModel = new JSONModel({
            cutoffDay: 15,
            originalCutoffDay: 15,
            targetMonth: "",
            isCutoffActive: false,
            eligibleItemsCount: 0,
            isLoading: false,
            hasUnsavedChanges: false
        });
        this.setViewModel(settingsModel, "settings");

        // Load data when route is matched
        this.getRouter().getRoute("RouteSettings")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private async onRouteMatched(): Promise<void> {
        console.log("[Settings] Route matched, loading settings...");
        await this.loadSettings();
    }

    private async loadSettings(): Promise<void> {
        const model = this.getViewModel("settings");

        try {
            model.setProperty("/isLoading", true);

            // Load cutoff settings
            const result = await Apis.getCutoffSettings();

            if (result.success && result.data) {
                const cutoffDay = result.data.cutoffDay;
                model.setProperty("/cutoffDay", cutoffDay);
                model.setProperty("/originalCutoffDay", cutoffDay);

                // Calculate target month and cutoff status
                this.updateCutoffStatus(cutoffDay);
            } else {
                console.warn("[Settings] Failed to load cutoff settings:", result.message);
                // Use default
                model.setProperty("/cutoffDay", 15);
                model.setProperty("/originalCutoffDay", 15);
                this.updateCutoffStatus(15);
            }

            // Load eligible items count
            await this.loadEligibleItemsCount();

            model.setProperty("/hasUnsavedChanges", false);

        } catch (error) {
            console.error("[Settings] Error loading settings:", error);
            this.showError("Failed to load settings");
        } finally {
            model.setProperty("/isLoading", false);
        }
    }

    private updateCutoffStatus(cutoffDay: number): void {
        const model = this.getViewModel("settings");
        const today = new Date();
        const currentDay = today.getDate();

        // Calculate target month (previous month)
        let targetMonth = today.getMonth(); // 0-11
        let targetYear = today.getFullYear();

        // Always process previous month
        targetMonth -= 1;
        if (targetMonth < 0) {
            targetMonth = 11;
            targetYear -= 1;
        }

        const monthNames = ["January", "February", "March", "April", "May", "June",
                          "July", "August", "September", "October", "November", "December"];

        model.setProperty("/targetMonth", `${monthNames[targetMonth]} ${targetYear}`);
        model.setProperty("/isCutoffActive", currentDay >= cutoffDay);
    }

    private async loadEligibleItemsCount(): Promise<void> {
        const model = this.getViewModel("settings");

        try {
            const result = await Apis.previewCutoffItems();

            if (result.success && result.data) {
                model.setProperty("/eligibleItemsCount", result.data.length);
            } else {
                model.setProperty("/eligibleItemsCount", 0);
            }
        } catch (error) {
            console.error("[Settings] Error loading eligible items:", error);
            model.setProperty("/eligibleItemsCount", 0);
        }
    }

    public async onSaveSettings(): Promise<void> {
        const model = this.getViewModel("settings");
        const cutoffDay = model.getProperty("/cutoffDay") as number;

        // Validate
        if (cutoffDay < 1 || cutoffDay > 28) {
            this.showError("Cutoff day must be between 1 and 28");
            return;
        }

        try {
            this.setBusy(true);

            const result = await Apis.updateCutoffDay(cutoffDay);

            if (result.success && result.data?.success) {
                model.setProperty("/originalCutoffDay", cutoffDay);
                model.setProperty("/hasUnsavedChanges", false);
                this.updateCutoffStatus(cutoffDay);

                this.showMessageToast("Settings saved successfully");
            } else {
                this.showError(result.data?.message || result.message || "Failed to save settings");
            }
        } catch (error) {
            console.error("[Settings] Error saving settings:", error);
            this.showError("Failed to save settings");
        } finally {
            this.setBusy(false);
        }
    }

    public async onRefreshStatus(): Promise<void> {
        const model = this.getViewModel("settings");
        const cutoffDay = model.getProperty("/cutoffDay") as number;

        this.updateCutoffStatus(cutoffDay);
        await this.loadEligibleItemsCount();

        this.showMessageToast("Status refreshed");
    }

    public onNavBack(): void {
        const model = this.getViewModel("settings");
        const cutoffDay = model.getProperty("/cutoffDay") as number;
        const originalCutoffDay = model.getProperty("/originalCutoffDay") as number;

        if (cutoffDay !== originalCutoffDay) {
            MessageBox.confirm(
                "You have unsaved changes. Do you want to discard them?",
                {
                    title: "Unsaved Changes",
                    onClose: (action: string | null) => {
                        if (action === "OK") {
                            this.navTo("RouteHome");
                        }
                    }
                }
            );
        } else {
            this.navTo("RouteHome");
        }
    }
}
