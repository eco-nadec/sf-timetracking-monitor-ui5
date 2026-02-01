import UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";
import Device from "sap/ui/Device";
/**
 * TimeTracking Monitor - Main Component
 * @namespace timeTracking.monitor
 */
export default class Component extends UIComponent {
    static APP_VERSION = "1.0.0";
    static metadata = {
        manifest: "json",
        interfaces: ["sap.ui.core.IAsyncContentCreation"]
    };
    init() {
        // Call parent init
        super.init();
        // Initialize app model
        const appModel = new JSONModel({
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
    getAppModel() {
        return this.getModel("app");
    }
    destroy() {
        super.destroy();
    }
}
