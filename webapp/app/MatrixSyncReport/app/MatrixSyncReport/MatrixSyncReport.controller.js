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
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
var BaseController_controller_1 = __importDefault(require("../../controller/BaseController.controller"));
var JSONModel_1 = __importDefault(require("sap/ui/model/json/JSONModel"));
var matrixSyncApi_1 = __importDefault(require("../../shared/matrixSyncApi"));
var Fragment_1 = __importDefault(require("sap/ui/core/Fragment"));
/**
 * Matrix Sync Report Controller
 * Shows all Matrix Sync Items across all batches with filtering capabilities
 * @namespace timeTracking.monitor.app.MatrixSyncReport
 */
var MatrixSyncReportController = /** @class */ (function (_super) {
    __extends(MatrixSyncReportController, _super);
    function MatrixSyncReportController() {
        var _this = _super !== null && _super.apply(this, arguments) || this;
        _this.jsonDialog = null;
        _this.detailsDialog = null;
        _this.employeeSearchTimer = null;
        return _this;
    }
    MatrixSyncReportController.prototype.onInit = function () {
        var _a;
        var reportModel = new JSONModel_1.default({
            items: [],
            allItems: [],
            statusOptions: [
                { key: "SUCCESS", text: "Success" },
                { key: "FAILED", text: "Failed" },
                { key: "SKIPPED", text: "Skipped" },
                { key: "TRIMMED", text: "Trimmed" },
                { key: "PARKED", text: "Parked" }
            ],
            filters: {
                status: [],
                employeeId: "",
                batchNumber: null,
                dateFrom: null,
                dateTo: null
            },
            isLoading: false,
            resultsSummary: "",
            totalCount: 0,
            currentPage: 1,
            totalPages: 1,
            pageSize: 100
        });
        this.setViewModel(reportModel, "report");
        // Load data when route is matched
        (_a = this.getRouter().getRoute("RouteMatrixSyncReport")) === null || _a === void 0 ? void 0 : _a.attachPatternMatched(this.onRouteMatched, this);
    };
    MatrixSyncReportController.prototype.onRouteMatched = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        console.log("[MatrixSyncReport] Route matched, loading data...");
                        return [4 /*yield*/, this.loadData()];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncReportController.prototype.loadData = function () {
        return __awaiter(this, void 0, void 0, function () {
            var model, result, items, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        model = this.getViewModel("report");
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 3, 4, 5]);
                        model.setProperty("/isLoading", true);
                        return [4 /*yield*/, matrixSyncApi_1.default.getMatrixSyncReport()];
                    case 2:
                        result = _a.sent();
                        if (result.success && result.data) {
                            items = result.data;
                            model.setProperty("/allItems", items);
                            model.setProperty("/totalCount", items.length);
                            // Apply initial filters (none)
                            this.applyFilters();
                            console.log("[MatrixSyncReport] Loaded", items.length, "items");
                        }
                        else {
                            console.error("[MatrixSyncReport] Failed to load data:", result.error);
                            this.showError("Failed to load sync report data");
                        }
                        return [3 /*break*/, 5];
                    case 3:
                        error_1 = _a.sent();
                        console.error("[MatrixSyncReport] Error loading data:", error_1);
                        this.showError("Failed to load sync report data");
                        return [3 /*break*/, 5];
                    case 4:
                        model.setProperty("/isLoading", false);
                        return [7 /*endfinally*/];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncReportController.prototype.applyFilters = function () {
        var _a;
        var model = this.getViewModel("report");
        var allItems = model.getProperty("/allItems");
        // Get filter values from controls
        var statusSelect = this.byId("idStatusFilter");
        var employeeInput = this.byId("idEmployeeFilter");
        var datePicker = this.byId("idDateFilter");
        var selectedStatus = (statusSelect === null || statusSelect === void 0 ? void 0 : statusSelect.getSelectedKey()) || "";
        var employeeId = ((_a = employeeInput === null || employeeInput === void 0 ? void 0 : employeeInput.getValue()) === null || _a === void 0 ? void 0 : _a.trim().toLowerCase()) || "";
        var selectedDate = (datePicker === null || datePicker === void 0 ? void 0 : datePicker.getValue()) || "";
        // Filter items
        var filtered = allItems.filter(function (item) {
            var _a;
            // Status filter
            if (selectedStatus) {
                var itemStatus = item.status;
                var waStatus = item.waValidationStatus;
                var matchesStatus = false;
                if (selectedStatus === "TRIMMED")
                    matchesStatus = waStatus === "TRIMMED";
                else if (selectedStatus === "SKIPPED")
                    matchesStatus = waStatus === "SKIPPED" || itemStatus === "SKIPPED";
                else if (selectedStatus === "PARKED")
                    matchesStatus = waStatus === "PARKED" || itemStatus === "PARKED";
                else
                    matchesStatus = itemStatus === selectedStatus;
                if (!matchesStatus)
                    return false;
            }
            // Employee ID filter
            if (employeeId && !((_a = item.employeeId) === null || _a === void 0 ? void 0 : _a.toLowerCase().includes(employeeId))) {
                return false;
            }
            // Date filter
            if (selectedDate) {
                var eventDate = item.eventDateTime ? item.eventDateTime.split('T')[0] : null;
                if (!eventDate || eventDate !== selectedDate)
                    return false;
            }
            return true;
        });
        // Sort by createdAt descending (latest first)
        filtered.sort(function (a, b) {
            var dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            var dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return dateB - dateA;
        });
        // Pagination
        var pageSize = model.getProperty("/pageSize");
        var totalCount = filtered.length;
        var totalPages = Math.ceil(totalCount / pageSize) || 1;
        var currentPage = model.getProperty("/currentPage");
        // Reset to page 1 if current page exceeds total
        if (currentPage > totalPages) {
            currentPage = 1;
            model.setProperty("/currentPage", 1);
        }
        var startIndex = (currentPage - 1) * pageSize;
        var pagedItems = filtered.slice(startIndex, startIndex + pageSize);
        model.setProperty("/items", pagedItems);
        model.setProperty("/totalCount", totalCount);
        model.setProperty("/totalPages", totalPages);
        // Update summary
        var summary = "Showing ".concat(pagedItems.length, " of ").concat(totalCount, " items");
        model.setProperty("/resultsSummary", summary);
    };
    MatrixSyncReportController.prototype.onFilterChange = function () {
        // Reset to page 1 when filters change
        var model = this.getViewModel("report");
        model.setProperty("/currentPage", 1);
        this.applyFilters();
    };
    MatrixSyncReportController.prototype.onEmployeeLiveChange = function () {
        var _this = this;
        // Debounce the search
        if (this.employeeSearchTimer) {
            clearTimeout(this.employeeSearchTimer);
        }
        this.employeeSearchTimer = setTimeout(function () {
            _this.onFilterChange();
        }, 300);
    };
    MatrixSyncReportController.prototype.onApplyFilters = function () {
        this.applyFilters();
        this.showMessageToast("Filters applied");
    };
    MatrixSyncReportController.prototype.onClearFilters = function () {
        var statusSelect = this.byId("idStatusFilter");
        var employeeInput = this.byId("idEmployeeFilter");
        var datePicker = this.byId("idDateFilter");
        statusSelect === null || statusSelect === void 0 ? void 0 : statusSelect.setSelectedKey("");
        employeeInput === null || employeeInput === void 0 ? void 0 : employeeInput.setValue("");
        datePicker === null || datePicker === void 0 ? void 0 : datePicker.setValue("");
        var model = this.getViewModel("report");
        model.setProperty("/currentPage", 1);
        this.applyFilters();
        this.showMessageToast("Filters cleared");
    };
    MatrixSyncReportController.prototype.onRefresh = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.loadData()];
                    case 1:
                        _a.sent();
                        this.showMessageToast("Data refreshed");
                        return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncReportController.prototype.onNavBack = function () {
        this.navTo("RouteHome");
    };
    MatrixSyncReportController.prototype.onNavToBatch = function (event) {
        var source = event.getSource();
        var context = source.getBindingContext("report");
        var batchId = context === null || context === void 0 ? void 0 : context.getProperty("batchId");
        if (batchId) {
            this.navTo("RouteMatrixSyncDetails", { batchId: batchId });
        }
    };
    MatrixSyncReportController.prototype.onItemPress = function (event) {
        // Navigate to batch details when row is clicked
        var source = event.getSource();
        var context = source.getBindingContext("report");
        var batchId = context === null || context === void 0 ? void 0 : context.getProperty("batchId");
        if (batchId) {
            this.navTo("RouteMatrixSyncDetails", { batchId: batchId });
        }
    };
    MatrixSyncReportController.prototype.onPreviousPage = function () {
        var model = this.getViewModel("report");
        var currentPage = model.getProperty("/currentPage");
        if (currentPage > 1) {
            model.setProperty("/currentPage", currentPage - 1);
            this.applyFilters();
        }
    };
    MatrixSyncReportController.prototype.onNextPage = function () {
        var model = this.getViewModel("report");
        var currentPage = model.getProperty("/currentPage");
        var totalPages = model.getProperty("/totalPages");
        if (currentPage < totalPages) {
            model.setProperty("/currentPage", currentPage + 1);
            this.applyFilters();
        }
    };
    MatrixSyncReportController.prototype.onViewRequest = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var source, jsonData;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        source = event.getSource();
                        jsonData = source.data("jsonData");
                        if (!jsonData) {
                            this.showMessageToast("No request data available");
                            return [2 /*return*/];
                        }
                        return [4 /*yield*/, this.showJSONDialog("CPI Request Payload", jsonData)];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncReportController.prototype.onViewResponse = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var source, jsonData;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        source = event.getSource();
                        jsonData = source.data("jsonData");
                        if (!jsonData) {
                            this.showMessageToast("No response data available");
                            return [2 /*return*/];
                        }
                        return [4 /*yield*/, this.showJSONDialog("CPI Response", jsonData)];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncReportController.prototype.onViewDetails = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var source, context, item;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        source = event.getSource();
                        context = source.getBindingContext("report");
                        item = context === null || context === void 0 ? void 0 : context.getObject();
                        if (!item) {
                            this.showMessageToast("No item selected");
                            return [2 /*return*/];
                        }
                        return [4 /*yield*/, this.showDetailsDialog(item)];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncReportController.prototype.showJSONDialog = function (title, jsonData) {
        return __awaiter(this, void 0, void 0, function () {
            var formatted, parsed, jsonViewModel, _a, error_2;
            var _b, _c;
            return __generator(this, function (_d) {
                switch (_d.label) {
                    case 0:
                        _d.trys.push([0, 3, , 4]);
                        formatted = void 0;
                        try {
                            parsed = JSON.parse(jsonData);
                            formatted = JSON.stringify(parsed, null, 2);
                        }
                        catch (_e) {
                            formatted = jsonData;
                        }
                        jsonViewModel = new JSONModel_1.default({
                            title: title,
                            formattedJson: formatted,
                            rawJson: jsonData
                        });
                        if (!!this.jsonDialog) return [3 /*break*/, 2];
                        _a = this;
                        return [4 /*yield*/, Fragment_1.default.load({
                                id: (_b = this.getView()) === null || _b === void 0 ? void 0 : _b.getId(),
                                name: "timeTracking.monitor.app.MatrixSyncReport.JSONViewDialog",
                                controller: this
                            })];
                    case 1:
                        _a.jsonDialog = (_d.sent());
                        (_c = this.getView()) === null || _c === void 0 ? void 0 : _c.addDependent(this.jsonDialog);
                        _d.label = 2;
                    case 2:
                        this.jsonDialog.setModel(jsonViewModel, "jsonView");
                        this.jsonDialog.open();
                        return [3 /*break*/, 4];
                    case 3:
                        error_2 = _d.sent();
                        console.error("[MatrixSyncReport] Failed to show JSON dialog:", error_2);
                        this.showError("Failed to display JSON data");
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncReportController.prototype.showDetailsDialog = function (item) {
        return __awaiter(this, void 0, void 0, function () {
            var originalData, detailsModel, _a, error_3;
            var _b, _c;
            return __generator(this, function (_d) {
                switch (_d.label) {
                    case 0:
                        _d.trys.push([0, 3, , 4]);
                        originalData = {};
                        try {
                            if (item.originalRequestJson) {
                                originalData = JSON.parse(item.originalRequestJson);
                            }
                        }
                        catch (e) {
                            console.warn("[MatrixSyncReport] Failed to parse originalRequestJson:", e);
                        }
                        detailsModel = new JSONModel_1.default(__assign(__assign({}, item), { originalData: originalData, hasWAInfo: !!item.overlappingWAId, hasParkedInfo: !!item.parkedReason }));
                        if (!!this.detailsDialog) return [3 /*break*/, 2];
                        _a = this;
                        return [4 /*yield*/, Fragment_1.default.load({
                                id: (_b = this.getView()) === null || _b === void 0 ? void 0 : _b.getId(),
                                name: "timeTracking.monitor.app.MatrixSyncReport.ItemDetailsDialog",
                                controller: this
                            })];
                    case 1:
                        _a.detailsDialog = (_d.sent());
                        (_c = this.getView()) === null || _c === void 0 ? void 0 : _c.addDependent(this.detailsDialog);
                        _d.label = 2;
                    case 2:
                        this.detailsDialog.setModel(detailsModel, "itemDetails");
                        this.detailsDialog.open();
                        return [3 /*break*/, 4];
                    case 3:
                        error_3 = _d.sent();
                        console.error("[MatrixSyncReport] Failed to show details dialog:", error_3);
                        this.showError("Failed to display item details");
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncReportController.prototype.onCopyJSON = function () {
        var _this = this;
        var _a;
        var jsonModel = (_a = this.jsonDialog) === null || _a === void 0 ? void 0 : _a.getModel("jsonView");
        var jsonData = jsonModel === null || jsonModel === void 0 ? void 0 : jsonModel.getProperty("/formattedJson");
        if (jsonData) {
            navigator.clipboard.writeText(jsonData).then(function () {
                _this.showMessageToast("JSON copied to clipboard");
            }).catch(function (err) {
                console.error("[MatrixSyncReport] Failed to copy JSON:", err);
                _this.showError("Failed to copy to clipboard");
            });
        }
    };
    MatrixSyncReportController.prototype.onCloseJSONDialog = function () {
        if (this.jsonDialog) {
            this.jsonDialog.close();
        }
    };
    MatrixSyncReportController.prototype.onCloseDetailsDialog = function () {
        if (this.detailsDialog) {
            this.detailsDialog.close();
        }
    };
    MatrixSyncReportController.prototype.onExit = function () {
        if (this.jsonDialog) {
            this.jsonDialog.destroy();
            this.jsonDialog = null;
        }
        if (this.detailsDialog) {
            this.detailsDialog.destroy();
            this.detailsDialog = null;
        }
    };
    // Formatters
    MatrixSyncReportController.prototype.formatStatusState = function (status) {
        switch (status) {
            case "SUCCESS":
                return "Success";
            case "FAILED":
                return "Error";
            case "SKIPPED":
            case "PARKED":
                return "Warning";
            default:
                return "None";
        }
    };
    MatrixSyncReportController.prototype.formatWAStatusState = function (waStatus) {
        switch (waStatus) {
            case "TRIMMED":
                return "Information";
            case "SKIPPED":
                return "Warning";
            case "PARKED":
                return "Warning";
            default:
                return "None";
        }
    };
    MatrixSyncReportController.prototype.formatEventDateTime = function (eventDateTime) {
        if (!eventDateTime)
            return "";
        try {
            var _a = eventDateTime.split('T'), datePart = _a[0], timePart = _a[1];
            var _b = datePart.split('-'), year = _b[0], month = _b[1], day = _b[2];
            var time = (timePart === null || timePart === void 0 ? void 0 : timePart.split('.')[0]) || "";
            var date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
            var dateStr = date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric"
            });
            if (time) {
                var _c = time.split(':'), hours = _c[0], minutes = _c[1];
                return "".concat(dateStr, " ").concat(hours, ":").concat(minutes);
            }
            return dateStr;
        }
        catch (_d) {
            return eventDateTime;
        }
    };
    MatrixSyncReportController.prototype.formatDateTime = function (timestamp) {
        if (!timestamp)
            return "";
        var date = new Date(timestamp);
        return date.toLocaleString();
    };
    MatrixSyncReportController.prototype.formatDate = function (timestamp) {
        if (!timestamp)
            return "";
        var date = new Date(timestamp);
        return date.toLocaleDateString();
    };
    MatrixSyncReportController.prototype.formatTime = function (timestamp) {
        if (!timestamp)
            return "";
        var date = new Date(timestamp);
        return date.toLocaleTimeString();
    };
    return MatrixSyncReportController;
}(BaseController_controller_1.default));
exports.default = MatrixSyncReportController;
