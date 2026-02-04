"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
var constants_1 = require("./constants");
/**
 * Matrix Sync API wrapper for Matrix-to-SF sync operations
 * @namespace timetrackingmonitor.shared
 */
var MatrixSyncAPI = /** @class */ (function () {
    function MatrixSyncAPI() {
    }
    /**
     * Get active Matrix syncs
     */
    MatrixSyncAPI.getActiveMatrixSyncs = function () {
        return __awaiter(this, void 0, void 0, function () {
            var url, response, data, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        url = "".concat(this.baseURL, "/getActiveMatrixSyncs()");
                        return [4 /*yield*/, fetch(url)];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("HTTP ".concat(response.status, ": ").concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        return [2 /*return*/, { success: true, data: data.value || [] }];
                    case 3:
                        error_1 = _a.sent();
                        console.error("[MatrixSyncAPI] getActiveMatrixSyncs failed:", error_1);
                        return [2 /*return*/, { success: false, error: String(error_1) }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get Matrix sync history
     */
    MatrixSyncAPI.getMatrixSyncHistory = function () {
        return __awaiter(this, arguments, void 0, function (limit) {
            var url, response, data, error_2;
            if (limit === void 0) { limit = 20; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        url = "".concat(this.baseURL, "/getMatrixSyncHistory(limit=").concat(limit, ")");
                        return [4 /*yield*/, fetch(url)];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("HTTP ".concat(response.status, ": ").concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        return [2 /*return*/, { success: true, data: data.value || [] }];
                    case 3:
                        error_2 = _a.sent();
                        console.error("[MatrixSyncAPI] getMatrixSyncHistory failed:", error_2);
                        return [2 /*return*/, { success: false, error: String(error_2) }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get Matrix sync progress for a specific batch
     */
    MatrixSyncAPI.getMatrixSyncProgress = function (batchId) {
        return __awaiter(this, void 0, void 0, function () {
            var url, response, data, error_3;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        url = "".concat(this.baseURL, "/getMatrixSyncProgress(batchId='").concat(batchId, "')");
                        return [4 /*yield*/, fetch(url)];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("HTTP ".concat(response.status, ": ").concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        return [2 /*return*/, { success: true, data: data }];
                    case 3:
                        error_3 = _a.sent();
                        console.error("[MatrixSyncAPI] getMatrixSyncProgress failed:", error_3);
                        return [2 /*return*/, { success: false, error: String(error_3) }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Resume failed Matrix sync
     */
    MatrixSyncAPI.resumeMatrixSync = function (batchId) {
        return __awaiter(this, void 0, void 0, function () {
            var url, response, data, error_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        url = "".concat(this.baseURL, "/resumeMatrixSync");
                        return [4 /*yield*/, fetch(url, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ batchId: batchId })
                            })];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("HTTP ".concat(response.status, ": ").concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        return [2 /*return*/, { success: true, data: data }];
                    case 3:
                        error_4 = _a.sent();
                        console.error("[MatrixSyncAPI] resumeMatrixSync failed:", error_4);
                        return [2 /*return*/, { success: false, error: String(error_4) }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get Matrix sync batch details with all events
     */
    MatrixSyncAPI.getMatrixSyncBatchDetails = function (batchId) {
        return __awaiter(this, void 0, void 0, function () {
            var url, response, data, error_5;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        url = "".concat(this.baseURL, "/getMatrixSyncBatchDetails(batchId='").concat(batchId, "')");
                        return [4 /*yield*/, fetch(url)];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("HTTP ".concat(response.status, ": ").concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        return [2 /*return*/, { success: true, data: data }];
                    case 3:
                        error_5 = _a.sent();
                        console.error("[MatrixSyncAPI] getMatrixSyncBatchDetails failed:", error_5);
                        return [2 /*return*/, { success: false, error: String(error_5) }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Receive Matrix attendance data (for testing purposes)
     */
    MatrixSyncAPI.receiveMatrixAttendance = function (attendanceData) {
        return __awaiter(this, void 0, void 0, function () {
            var url, response, data, error_6;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        url = "".concat(this.baseURL, "/receiveMatrixAttendance");
                        return [4 /*yield*/, fetch(url, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ attendanceData: attendanceData })
                            })];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("HTTP ".concat(response.status, ": ").concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        return [2 /*return*/, { success: true, data: data }];
                    case 3:
                        error_6 = _a.sent();
                        console.error("[MatrixSyncAPI] receiveMatrixAttendance failed:", error_6);
                        return [2 /*return*/, { success: false, error: String(error_6) }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Retry parked Matrix items - called when WA approval status may have changed
     * @param batchId - Optional: specific batch to retry. If not provided, retries all parked items.
     */
    MatrixSyncAPI.retryParkedItems = function (batchId) {
        return __awaiter(this, void 0, void 0, function () {
            var url, response, data, error_7;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        url = "".concat(this.baseURL, "/retryParkedMatrixItems");
                        return [4 /*yield*/, fetch(url, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ batchId: batchId || null })
                            })];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("HTTP ".concat(response.status, ": ").concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        return [2 /*return*/, { success: true, data: data }];
                    case 3:
                        error_7 = _a.sent();
                        console.error("[MatrixSyncAPI] retryParkedItems failed:", error_7);
                        return [2 /*return*/, { success: false, error: String(error_7) }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get all Matrix sync items across all batches for the report view
     * This method fetches items with their parent batch info and matrix event details
     */
    MatrixSyncAPI.getMatrixSyncReport = function () {
        return __awaiter(this, void 0, void 0, function () {
            var url, response, data, items, enrichedItems, error_8;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        url = "".concat(this.baseURL, "/MatrixSyncItems?$expand=syncBatch($select=batchNumber),matrixEvent($select=empId,checkType,checkedTime,originalRequestJson)&$orderby=createdAt desc");
                        console.log("[MatrixSyncAPI] getMatrixSyncReport URL:", url);
                        return [4 /*yield*/, fetch(url)];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("HTTP ".concat(response.status, ": ").concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        items = data.value || [];
                        enrichedItems = items.map(function (item) {
                            var _a, _b, _c, _d, _e, _f;
                            return (__assign(__assign({}, item), { batchId: item.syncBatch_ID, batchNumber: ((_a = item.syncBatch) === null || _a === void 0 ? void 0 : _a.batchNumber) || 0, employeeId: ((_b = item.matrixEvent) === null || _b === void 0 ? void 0 : _b.empId) || "", checkType: ((_c = item.matrixEvent) === null || _c === void 0 ? void 0 : _c.checkType) || "", checkedTime: ((_d = item.matrixEvent) === null || _d === void 0 ? void 0 : _d.checkedTime) || "", eventDateTime: ((_e = item.matrixEvent) === null || _e === void 0 ? void 0 : _e.checkedTime) || "", originalRequestJson: ((_f = item.matrixEvent) === null || _f === void 0 ? void 0 : _f.originalRequestJson) || item.originalRequestJson || "" }));
                        });
                        return [2 /*return*/, { success: true, data: enrichedItems }];
                    case 3:
                        error_8 = _a.sent();
                        console.error("[MatrixSyncAPI] getMatrixSyncReport failed:", error_8);
                        return [2 /*return*/, { success: false, error: String(error_8) }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Post JSON time events directly to SuccessFactors
     * This method accepts an array of time events and posts them to SF
     *
     * @param events - Array of time events with required fields:
     *                 - externalId: Unique event ID
     *                 - workAssignmentId: Employee ID
     *                 - timeEventTypeCode: 'IN' or 'OUT'
     *                 - timestampUTC: ISO 8601 format timestamp
     */
    MatrixSyncAPI.postJSONToSF = function (events) {
        return __awaiter(this, void 0, void 0, function () {
            var url, response_1, errorData, data, error_9;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 5, , 6]);
                        url = "".concat(this.baseURL, "/postJSONToSF");
                        return [4 /*yield*/, fetch(url, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ events: events })
                            })];
                    case 1:
                        response_1 = _a.sent();
                        if (!!response_1.ok) return [3 /*break*/, 3];
                        return [4 /*yield*/, response_1.json().catch(function () { return ({ error: response_1.statusText }); })];
                    case 2:
                        errorData = _a.sent();
                        throw new Error(errorData.error || "HTTP ".concat(response_1.status, ": ").concat(response_1.statusText));
                    case 3: return [4 /*yield*/, response_1.json()];
                    case 4:
                        data = _a.sent();
                        return [2 /*return*/, { success: true, data: data }];
                    case 5:
                        error_9 = _a.sent();
                        console.error("[MatrixSyncAPI] postJSONToSF failed:", error_9);
                        return [2 /*return*/, { success: false, error: String(error_9) }];
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    MatrixSyncAPI.baseURL = constants_1.API_ENDPOINTS.TIMETRACKING;
    return MatrixSyncAPI;
}());
exports.default = MatrixSyncAPI;
