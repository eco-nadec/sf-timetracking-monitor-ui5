import Controller from "sap/ui/core/mvc/Controller";
import UIComponent from "sap/ui/core/UIComponent";
import Router from "sap/m/routing/Router";
import JSONModel from "sap/ui/model/json/JSONModel";
import ResourceModel from "sap/ui/model/resource/ResourceModel";
import ResourceBundle from "sap/base/i18n/ResourceBundle";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";

/**
 * Base Controller - Common utilities for all controllers
 * @namespace timeTracking.monitor.controller
 */
export default abstract class BaseController extends Controller {

    /**
     * Get the component that owns this view
     */
    public getOwnerComponent(): UIComponent {
        return super.getOwnerComponent() as UIComponent;
    }

    /**
     * Get the router
     */
    public getRouter(): Router {
        return this.getOwnerComponent().getRouter() as Router;
    }

    /**
     * Get the app model
     */
    public getAppModel(): JSONModel {
        return this.getOwnerComponent().getModel("app") as JSONModel;
    }

    /**
     * Get a model by name from the view
     */
    public getViewModel(name?: string): JSONModel {
        return this.getView()?.getModel(name) as JSONModel;
    }

    /**
     * Set a model on the view
     */
    public setViewModel(model: JSONModel, name?: string): void {
        this.getView()?.setModel(model, name);
    }

    /**
     * Get the resource bundle
     */
    public getResourceBundle(): ResourceBundle {
        const i18nModel = this.getOwnerComponent().getModel("i18n") as ResourceModel;
        return i18nModel.getResourceBundle() as ResourceBundle;
    }

    /**
     * Get translated text
     */
    public getText(key: string, args?: string[]): string {
        return this.getResourceBundle().getText(key, args) || key;
    }

    /**
     * Navigate to a route
     */
    public navTo(routeName: string, params?: object, replace?: boolean): void {
        this.getRouter().navTo(routeName, params, undefined, replace);
    }

    /**
     * Navigate back
     */
    public navBack(): void {
        const history = sap.ui.core.routing.History.getInstance();
        const previousHash = history.getPreviousHash();

        if (previousHash !== undefined) {
            window.history.go(-1);
        } else {
            this.navTo("RouteHome", {}, true);
        }
    }

    /**
     * Show error message box
     */
    public showError(message: string, title?: string): void {
        MessageBox.error(message, {
            title: title || "Error"
        });
    }

    /**
     * Show success message box
     */
    public showSuccess(message: string, title?: string): void {
        MessageBox.success(message, {
            title: title || "Success"
        });
    }

    /**
     * Show info message toast
     */
    public showMessageToast(message: string): void {
        MessageToast.show(message);
    }

    /**
     * Set busy state
     */
    public setBusy(busy: boolean): void {
        this.getAppModel().setProperty("/busy", busy);
    }

    /**
     * Check if user has a specific role
     */
    public hasRole(role: string): boolean {
        const roles = this.getAppModel().getProperty("/roles") as string[];
        return roles && roles.includes(role);
    }

    /**
     * Check if user is admin
     */
    public isAdmin(): boolean {
        return this.hasRole("ADMIN");
    }

    /**
     * Check if user is manager
     */
    public isManager(): boolean {
        return this.hasRole("MANAGER") || this.hasRole("ADMIN");
    }
}
