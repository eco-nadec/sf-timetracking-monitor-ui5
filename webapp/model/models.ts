import JSONModel from "sap/ui/model/json/JSONModel";
import Device from "sap/ui/Device";

/**
 * Model utilities for SF TimeTracking Monitor
 * @namespace timeTracking.monitor.model
 */
export default {

    /**
     * Create device model
     */
    createDeviceModel(): JSONModel {
        const model = new JSONModel(Device);
        model.setDefaultBindingMode("OneWay");
        return model;
    },

    /**
     * Create a JSON model with default data
     */
    createJSONModel<T>(data: T): JSONModel {
        return new JSONModel(data);
    }
};
