import Controller from "sap/ui/core/mvc/Controller";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";
/**
 * Base Controller - Common utilities for all controllers
 * @namespace timeTracking.monitor.controller
 */
export default class BaseController extends Controller {
    /**
     * Get the component that owns this view
     */
    getOwnerComponent() {
        return super.getOwnerComponent();
    }
    /**
     * Get the router
     */
    getRouter() {
        return this.getOwnerComponent().getRouter();
    }
    /**
     * Get the app model
     */
    getAppModel() {
        return this.getOwnerComponent().getModel("app");
    }
    /**
     * Get a model by name from the view
     */
    getViewModel(name) {
        return this.getView()?.getModel(name);
    }
    /**
     * Set a model on the view
     */
    setViewModel(model, name) {
        this.getView()?.setModel(model, name);
    }
    /**
     * Get the resource bundle
     */
    getResourceBundle() {
        const i18nModel = this.getOwnerComponent().getModel("i18n");
        return i18nModel.getResourceBundle();
    }
    /**
     * Get translated text
     */
    getText(key, args) {
        return this.getResourceBundle().getText(key, args) || key;
    }
    /**
     * Navigate to a route
     */
    navTo(routeName, params, replace) {
        this.getRouter().navTo(routeName, params, undefined, replace);
    }
    /**
     * Navigate back
     */
    navBack() {
        const history = sap.ui.core.routing.History.getInstance();
        const previousHash = history.getPreviousHash();
        if (previousHash !== undefined) {
            window.history.go(-1);
        }
        else {
            this.navTo("RouteHome", {}, true);
        }
    }
    /**
     * Show error message box
     */
    showError(message, title) {
        MessageBox.error(message, {
            title: title || "Error"
        });
    }
    /**
     * Show success message box
     */
    showSuccess(message, title) {
        MessageBox.success(message, {
            title: title || "Success"
        });
    }
    /**
     * Show info message toast
     */
    showMessageToast(message) {
        MessageToast.show(message);
    }
    /**
     * Set busy state
     */
    setBusy(busy) {
        this.getAppModel().setProperty("/busy", busy);
    }
    /**
     * Check if user has a specific role
     */
    hasRole(role) {
        const roles = this.getAppModel().getProperty("/roles");
        return roles && roles.includes(role);
    }
    /**
     * Check if user is admin
     */
    isAdmin() {
        return this.hasRole("ADMIN");
    }
    /**
     * Check if user is manager
     */
    isManager() {
        return this.hasRole("MANAGER") || this.hasRole("ADMIN");
    }
}
