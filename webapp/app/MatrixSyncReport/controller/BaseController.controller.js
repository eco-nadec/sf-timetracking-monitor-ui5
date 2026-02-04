"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
var Controller_1 = __importDefault(require("sap/ui/core/mvc/Controller"));
var MessageBox_1 = __importDefault(require("sap/m/MessageBox"));
var MessageToast_1 = __importDefault(require("sap/m/MessageToast"));
/**
 * Base Controller - Common utilities for all controllers
 * @namespace timeTracking.monitor.controller
 */
var BaseController = /** @class */ (function (_super) {
    __extends(BaseController, _super);
    function BaseController() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    /**
     * Get the component that owns this view
     */
    BaseController.prototype.getOwnerComponent = function () {
        return _super.prototype.getOwnerComponent.call(this);
    };
    /**
     * Get the router
     */
    BaseController.prototype.getRouter = function () {
        return this.getOwnerComponent().getRouter();
    };
    /**
     * Get the app model
     */
    BaseController.prototype.getAppModel = function () {
        return this.getOwnerComponent().getModel("app");
    };
    /**
     * Get a model by name from the view
     */
    BaseController.prototype.getViewModel = function (name) {
        var _a;
        return (_a = this.getView()) === null || _a === void 0 ? void 0 : _a.getModel(name);
    };
    /**
     * Set a model on the view
     */
    BaseController.prototype.setViewModel = function (model, name) {
        var _a;
        (_a = this.getView()) === null || _a === void 0 ? void 0 : _a.setModel(model, name);
    };
    /**
     * Get the resource bundle
     */
    BaseController.prototype.getResourceBundle = function () {
        var i18nModel = this.getOwnerComponent().getModel("i18n");
        return i18nModel.getResourceBundle();
    };
    /**
     * Get translated text
     */
    BaseController.prototype.getText = function (key, args) {
        return this.getResourceBundle().getText(key, args) || key;
    };
    /**
     * Navigate to a route
     */
    BaseController.prototype.navTo = function (routeName, params, replace) {
        this.getRouter().navTo(routeName, params, undefined, replace);
    };
    /**
     * Navigate back
     */
    BaseController.prototype.navBack = function () {
        var history = sap.ui.core.routing.History.getInstance();
        var previousHash = history.getPreviousHash();
        if (previousHash !== undefined) {
            window.history.go(-1);
        }
        else {
            this.navTo("RouteHome", {}, true);
        }
    };
    /**
     * Show error message box
     */
    BaseController.prototype.showError = function (message, title) {
        MessageBox_1.default.error(message, {
            title: title || "Error"
        });
    };
    /**
     * Show success message box
     */
    BaseController.prototype.showSuccess = function (message, title) {
        MessageBox_1.default.success(message, {
            title: title || "Success"
        });
    };
    /**
     * Show info message toast
     */
    BaseController.prototype.showMessageToast = function (message) {
        MessageToast_1.default.show(message);
    };
    /**
     * Set busy state
     */
    BaseController.prototype.setBusy = function (busy) {
        this.getAppModel().setProperty("/busy", busy);
    };
    /**
     * Check if user has a specific role
     */
    BaseController.prototype.hasRole = function (role) {
        var roles = this.getAppModel().getProperty("/roles");
        return roles && roles.includes(role);
    };
    /**
     * Check if user is admin
     */
    BaseController.prototype.isAdmin = function () {
        return this.hasRole("ADMIN");
    };
    /**
     * Check if user is manager
     */
    BaseController.prototype.isManager = function () {
        return this.hasRole("MANAGER") || this.hasRole("ADMIN");
    };
    return BaseController;
}(Controller_1.default));
exports.default = BaseController;
