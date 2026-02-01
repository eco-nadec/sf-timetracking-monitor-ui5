/**
 * CPI API Client for Delete Work Assignment and Timesheet
 * @namespace timeTracking.monitor.shared
 * @description Client for calling CPI Delete Work Assignment and Delete Timesheet endpoints
 * Integrates with SF-timeTracking-CPI flows
 */
import { API_ENDPOINTS } from "./constants";
export class CpiApi {
    /**
     * Get CPI authentication headers
     * Note: Update these credentials based on your CPI configuration
     */
    static getCpiHeaders() {
        // TODO: Replace with actual CPI credentials from environment or configuration
        const username = "your-cpi-username";
        const password = "your-cpi-password";
        const basicAuth = btoa(`${username}:${password}`);
        return {
            "Content-Type": "application/json",
            "Authorization": `Basic ${basicAuth}`
        };
    }
    /**
     * Delete work assignments via CPI
     * @param records Array of work assignment records to delete
     * @returns Promise with deletion result
     *
     * @example
     * const result = await CpiApi.deleteWorkAssignments([
     *   { userId: "user123", startDate: "2025-01-01", seqNumber: "0" },
     *   { userId: "user456", startDate: "2025-01-01", seqNumber: "0" }
     * ]);
     */
    static async deleteWorkAssignments(records) {
        if (!records || records.length === 0) {
            return {
                success: false,
                message: "No records provided for deletion"
            };
        }
        try {
            // Prepare payload in CPI expected format
            const payload = {
                value: records
            };
            console.log("[CpiApi] Sending delete request to CPI:", {
                endpoint: API_ENDPOINTS.CPI_DELETE_WORK_ASSIGNMENT,
                recordCount: records.length
            });
            const response = await fetch(API_ENDPOINTS.CPI_DELETE_WORK_ASSIGNMENT, {
                method: "POST",
                headers: this.getCpiHeaders(),
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                const errorText = await response.text();
                console.error("[CpiApi] Delete failed:", {
                    status: response.status,
                    statusText: response.statusText,
                    error: errorText
                });
                throw new Error(`CPI request failed: ${response.status} ${response.statusText}`);
            }
            // CPI returns concatenated responses as plain text
            const responseText = await response.text();
            console.log("[CpiApi] Delete successful:", {
                deletedCount: records.length,
                responseLength: responseText.length
            });
            return {
                success: true,
                message: `Successfully deleted ${records.length} work assignment(s)`,
                deletedCount: records.length,
                responses: responseText
            };
        }
        catch (error) {
            console.error("[CpiApi] Delete work assignments failed:", error);
            return {
                success: false,
                message: error.message || "Failed to delete work assignments via CPI"
            };
        }
    }
    /**
     * Delete a single work assignment
     * @param record Work assignment record to delete
     * @returns Promise with deletion result
     */
    static async deleteWorkAssignment(record) {
        return this.deleteWorkAssignments([record]);
    }
    /**
     * Build delete request from EmployeeTimeTracking record
     * Extracts userId, startDate, and seqNumber from tracking record
     */
    static buildDeleteRequestFromTracking(tracking) {
        return {
            userId: tracking.checkInSFEventId || tracking.employeeId,
            startDate: tracking.eventDate,
            seqNumber: "0" // Default sequence number
        };
    }
    /**
     * Delete timesheets via CPI using externalCode (SF Event ID)
     * @param externalCodes Array of SF Event IDs to delete
     * @returns Promise with deletion result
     *
     * @example
     * const result = await CpiApi.deleteTimesheets([
     *   "acd8749bf6694cf7938f422c9af9db8d",
     *   "bcd9850cg7795dg8049g533d0bg0ec9e"
     * ]);
     */
    static async deleteTimesheets(externalCodes) {
        if (!externalCodes || externalCodes.length === 0) {
            return {
                success: false,
                message: "No external codes provided for deletion"
            };
        }
        try {
            // Prepare payload in CPI expected format
            const payload = {
                value: externalCodes.map(code => ({ externalCode: code }))
            };
            console.log("[CpiApi] Sending delete timesheet request to CPI:", {
                endpoint: API_ENDPOINTS.CPI_DELETE_TIMESHEET,
                recordCount: externalCodes.length,
                externalCodes: externalCodes
            });
            const response = await fetch(API_ENDPOINTS.CPI_DELETE_TIMESHEET, {
                method: "POST",
                headers: this.getCpiHeaders(),
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                const errorText = await response.text();
                console.error("[CpiApi] Delete timesheet failed:", {
                    status: response.status,
                    statusText: response.statusText,
                    error: errorText
                });
                throw new Error(`CPI request failed: ${response.status} ${response.statusText}`);
            }
            // Parse JSON response from CPI
            const responseData = await response.json();
            console.log("[CpiApi] Delete timesheet response:", responseData);
            // Map CPI response to our interface
            const isSuccess = responseData.status === "success";
            return {
                success: isSuccess,
                status: responseData.status,
                message: responseData.message || (isSuccess
                    ? `Successfully deleted ${responseData.deletedCount || externalCodes.length} timesheet(s)`
                    : "Failed to delete timesheets"),
                deletedCount: responseData.deletedCount || 0,
                failedTimeEvents: responseData.failedTimeEvents || []
            };
        }
        catch (error) {
            console.error("[CpiApi] Delete timesheets failed:", error);
            return {
                success: false,
                message: error.message || "Failed to delete timesheets via CPI"
            };
        }
    }
    /**
     * Delete a single timesheet by externalCode
     * @param externalCode SF Event ID to delete
     * @returns Promise with deletion result
     */
    static async deleteTimesheet(externalCode) {
        return this.deleteTimesheets([externalCode]);
    }
}
