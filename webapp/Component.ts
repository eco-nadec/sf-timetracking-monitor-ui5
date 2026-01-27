import UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";
import Device from "sap/ui/Device";
import { AppModel } from "./shared/types";

/**
 * TimeTracking Monitor - Main Component
 * @namespace timeTracking.monitor
 */
export default class Component extends UIComponent {

    public static readonly APP_VERSION = "1.0.0";

    public static metadata = {
        manifest: "json",
        interfaces: ["sap.ui.core.IAsyncContentCreation"]
    };

    public init(): void {
        // Call parent init
        super.init();

        // Initialize app model
        const appModel = new JSONModel<AppModel>({
            busy: false,
            currentUser: null,
            isLoggedIn: false,
            roles: [],
            title: "TimeTracking Monitor"
        });
        this.setModel(appModel, "app");

        // Initialize device model
        const deviceModel = new JSONModel(Device);
        deviceModel.setDefaultBindingMode("OneWay");
        this.setModel(deviceModel, "device");

        // Initialize router
        this.getRouter().initialize();

        console.log(`[App] TimeTracking Monitor v${Component.APP_VERSION} initialized`);
    }

    public getAppModel(): JSONModel {
        return this.getModel("app") as JSONModel;
    }

    public destroy(): void {
        super.destroy();
    }
}
