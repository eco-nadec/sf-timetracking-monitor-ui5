/**
 * CPI API Client for Work Assignment Sync
 * @namespace timeTracking.monitor.shared
 * @description Client for calling CPI GetWorkAssignmentFull endpoint
 * Fetches work assignments from SuccessFactors via CPI integration flow
 */

import { API_ENDPOINTS } from "./constants";

/**
 * Work Assignment data from SF CPI
 */
export interface WorkAssignmentData {
    userId: string;                  // Employee ID
    userName?: string;               // Employee name
    startDate: string;               // Assignment start date (YYYY-MM-DD)
    endDate?: string;                // Assignment end date (YYYY-MM-DD)
    assignmentType?: string;         // Type of assignment
    position?: string;               // Job position
    department?: string;             // Department
    costCenter?: string;             // Cost center
    projectCode?: string;            // Project code
    projectName?: string;            // Project name
    hoursPerWeek?: number;           // Hours per week
    status?: string;                 // Assignment status (ACTIVE, COMPLETED, etc.)
    managerEmail?: string;           // Manager email
}

/**
 * Request payload for GetWorkAssignmentFull CPI endpoint
 */
export interface GetWorkAssignmentRequest {
    fromDate: string;                // Start date (YYYY-MM-DD)
    toDate: string;                  // End date (YYYY-MM-DD)
    pageSize: number;                // Records per page
    skip: number;                    // Records to skip (for pagination)
}

/**
 * Response from GetWorkAssignmentFull CPI endpoint
 */
export interface GetWorkAssignmentResponse {
    workAssignments: WorkAssignmentData[];
    totalCount?: number;             // Total records available
    pageSize?: number;               // Page size used
    skip?: number;                   // Skip value used
}

export interface WorkAssignmentSyncResult {
    success: boolean;
    message?: string;
    data?: GetWorkAssignmentResponse;
    error?: string;
}

export class WorkAssignmentCpiApi {

    /**
     * Get CPI authentication headers
     * Note: Update these credentials based on your CPI configuration
     */
    private static getCpiHeaders(): HeadersInit {
        // TODO: Replace with actual CPI credentials from environment or configuration
        // The curl example shows: Authorization: ••••••
        // You need to provide the actual base64 encoded credentials
        const username = "your-cpi-username";
        const password = "your-cpi-password";
        const basicAuth = btoa(`${username}:${password}`);

        return {
            "Content-Type": "application/json",
            "Authorization": `Basic ${basicAuth}`
        };
    }

    /**
     * Fetch work assignments from SF via CPI
     * @param request Request parameters with date range and pagination
     * @returns Promise with work assignments data
     *
     * @example
     * const result = await WorkAssignmentCpiApi.getWorkAssignments({
     *   fromDate: "2025-01-01",
     *   toDate: "2025-01-07",
     *   pageSize: 10,
     *   skip: 0
     * });
     */
    public static async getWorkAssignments(
        request: GetWorkAssignmentRequest
    ): Promise<WorkAssignmentSyncResult> {

        // Validate required parameters
        if (!request.fromDate || !request.toDate) {
            return {
                success: false,
                error: "fromDate and toDate are required"
            };
        }

        if (!request.pageSize || request.pageSize <= 0) {
            return {
                success: false,
                error: "pageSize must be greater than 0"
            };
        }

        try {
            console.log("[WorkAssignmentCpiApi] Fetching work assignments from CPI:", {
                endpoint: API_ENDPOINTS.CPI_GET_WORK_ASSIGNMENT,
                fromDate: request.fromDate,
                toDate: request.toDate,
                pageSize: request.pageSize,
                skip: request.skip || 0
            });

            const response = await fetch(API_ENDPOINTS.CPI_GET_WORK_ASSIGNMENT, {
                method: "POST",
                headers: this.getCpiHeaders(),
                body: JSON.stringify(request)
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error("[WorkAssignmentCpiApi] Fetch failed:", {
                    status: response.status,
                    statusText: response.statusText,
                    error: errorText
                });

                throw new Error(`CPI request failed: ${response.status} ${response.statusText}`);
            }

            // Parse response
            const data: GetWorkAssignmentResponse = await response.json();

            console.log("[WorkAssignmentCpiApi] Fetch successful:", {
                recordsReturned: data.workAssignments?.length || 0,
                totalCount: data.totalCount
            });

            return {
                success: true,
                message: `Successfully fetched ${data.workAssignments?.length || 0} work assignment(s)`,
                data: data
            };

        } catch (error: any) {
            console.error("[WorkAssignmentCpiApi] Fetch work assignments failed:", error);
            return {
                success: false,
                error: error.message || "Failed to fetch work assignments from CPI",
                message: "Failed to fetch work assignments. Please check CPI connection and credentials."
            };
        }
    }

    /**
     * Fetch work assignments with automatic pagination
     * Continues fetching until all records are retrieved
     * @param fromDate Start date (YYYY-MM-DD)
     * @param toDate End date (YYYY-MM-DD)
     * @param pageSize Records per page (default: 100)
     * @param onProgress Optional callback for progress updates
     * @returns Promise with all work assignments
     */
    public static async getAllWorkAssignments(
        fromDate: string,
        toDate: string,
        pageSize: number = 100,
        onProgress?: (current: number, total: number) => void
    ): Promise<WorkAssignmentSyncResult> {

        const allWorkAssignments: WorkAssignmentData[] = [];
        let skip = 0;
        let totalCount: number | undefined;

        try {
            while (true) {
                const result = await this.getWorkAssignments({
                    fromDate,
                    toDate,
                    pageSize,
                    skip
                });

                if (!result.success || !result.data) {
                    return result;
                }

                const { workAssignments, totalCount: total } = result.data;

                // First page gives us total count
                if (totalCount === undefined && total !== undefined) {
                    totalCount = total;
                }

                // Add fetched records
                if (workAssignments && workAssignments.length > 0) {
                    allWorkAssignments.push(...workAssignments);
                }

                // Progress callback
                if (onProgress && totalCount) {
                    onProgress(allWorkAssignments.length, totalCount);
                }

                // Check if we got all records
                if (!workAssignments || workAssignments.length < pageSize) {
                    break;  // Last page
                }

                if (totalCount && allWorkAssignments.length >= totalCount) {
                    break;  // Got all records
                }

                // Move to next page
                skip += pageSize;

                // Rate limiting: wait 1 second between requests
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            return {
                success: true,
                message: `Successfully fetched ${allWorkAssignments.length} work assignment(s)`,
                data: {
                    workAssignments: allWorkAssignments,
                    totalCount: totalCount || allWorkAssignments.length,
                    pageSize,
                    skip: 0
                }
            };

        } catch (error: any) {
            console.error("[WorkAssignmentCpiApi] Get all work assignments failed:", error);
            return {
                success: false,
                error: error.message || "Failed to fetch all work assignments",
                message: "Failed to fetch work assignments. Please try again.",
                data: {
                    workAssignments: allWorkAssignments,  // Return partial data
                    totalCount: totalCount,
                    pageSize,
                    skip
                }
            };
        }
    }
}
