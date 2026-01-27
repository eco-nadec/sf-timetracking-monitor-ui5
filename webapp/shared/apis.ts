/**
 * API wrapper for SF TimeTracking Monitor
 * @namespace timeTracking.monitor.shared
 * @updated 2026-01-26 - Fixed SF time events filtering
 */

import { STORAGE_KEYS, API_ENDPOINTS } from "./constants";
import { UserInfo, LoginResponse, ApiResponse, Statistics, SyncResult, SyncProgress, SyncBatch, SyncHistoryItem } from "./types";

export class Apis {

    /**
     * Get the stored auth token
     */
    private static getToken(): string | null {
        return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    }

    /**
     * Get headers with authorization
     */
    private static getHeaders(): HeadersInit {
        const headers: HeadersInit = {
            "Content-Type": "application/json"
        };

        const token = this.getToken();
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        return headers;
    }

    /**
     * Make an API request
     */
    private static async request<T>(
        endpoint: string,
        method: string = "GET",
        body?: object
    ): Promise<T> {
        const options: RequestInit = {
            method,
            headers: this.getHeaders()
        };

        if (body) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(endpoint, options);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `Request failed with status ${response.status}`);
        }

        return response.json();
    }

    /**
     * Login with email and password
     */
    public static async login(email: string, password: string): Promise<LoginResponse> {
        try {
            const response = await this.request<{ token: string; user: UserInfo }>(
                `${API_ENDPOINTS.AUTH}/login`,
                "POST",
                { email, password }
            );

            const { token, user } = response;

            // Store token and user info
            localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
            localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(user));
            localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify(user.roles));
            if (user.employeeId) {
                localStorage.setItem(STORAGE_KEYS.EMPLOYEE_ID, user.employeeId);
            }

            return {
                success: true,
                token,
                user
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Login failed"
            };
        }
    }

    /**
     * Logout - clear stored data
     */
    public static logout(): void {
        localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER_INFO);
        localStorage.removeItem(STORAGE_KEYS.ROLES);
        localStorage.removeItem(STORAGE_KEYS.EMPLOYEE_ID);
        localStorage.removeItem(STORAGE_KEYS.LAST_SYNC_TIME);
    }

    /**
     * Check if user is authenticated
     */
    public static isAuthenticated(): boolean {
        return !!this.getToken();
    }

    /**
     * Get stored user info
     */
    public static getStoredUserInfo(): UserInfo | null {
        const userJson = localStorage.getItem(STORAGE_KEYS.USER_INFO);
        if (userJson) {
            try {
                return JSON.parse(userJson);
            } catch {
                return null;
            }
        }
        return null;
    }

    /**
     * Get stored roles
     */
    public static getStoredRoles(): string[] {
        const rolesJson = localStorage.getItem(STORAGE_KEYS.ROLES);
        if (rolesJson) {
            try {
                return JSON.parse(rolesJson);
            } catch {
                return [];
            }
        }
        return [];
    }

    /**
     * Get statistics
     */
    public static async getStatistics(): Promise<ApiResponse<Statistics>> {
        try {
            const response = await this.request<Statistics>(
                `${API_ENDPOINTS.TIMETRACKING}/getStatistics()`
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get statistics"
            };
        }
    }

    /**
     * Sync work assignments from SuccessFactors
     */
    public static async syncWorkAssignments(): Promise<ApiResponse<SyncResult>> {
        try {
            const response = await this.request<SyncResult>(
                `${API_ENDPOINTS.TIMETRACKING}/syncWorkAssignments`,
                "POST"
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to sync work assignments"
            };
        }
    }

    /**
     * Sync timesheets from SuccessFactors
     */
    public static async syncTimeSheets(): Promise<ApiResponse<SyncResult>> {
        try {
            const response = await this.request<SyncResult>(
                `${API_ENDPOINTS.TIMETRACKING}/syncTimeSheets`,
                "POST"
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to sync timesheets"
            };
        }
    }

    /**
     * Resolve a conflict
     */
    public static async resolveConflict(conflictId: string, resolutionNote: string): Promise<ApiResponse<void>> {
        try {
            await this.request(
                `${API_ENDPOINTS.TIMETRACKING}/resolveConflict`,
                "POST",
                { conflictId, resolutionNote }
            );

            return { success: true };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to resolve conflict"
            };
        }
    }

    /**
     * Detect conflicts
     */
    public static async detectConflicts(): Promise<ApiResponse<{ conflictsFound: number }>> {
        try {
            const response = await this.request<{ conflictsFound: number }>(
                `${API_ENDPOINTS.TIMETRACKING}/detectConflicts`,
                "POST"
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to detect conflicts"
            };
        }
    }

    /**
     * Get sync status
     */
    public static async getSyncStatus(): Promise<ApiResponse<{
        lastSyncAt: string | null;
        lastSyncType: string | null;
        lastSyncStatus: string | null;
        totalRecordsSynced: number;
    }>> {
        try {
            const response = await this.request<{
                lastSyncAt: string | null;
                lastSyncType: string | null;
                lastSyncStatus: string | null;
                totalRecordsSynced: number;
            }>(
                `${API_ENDPOINTS.TIMETRACKING}/getSyncStatus()`
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get sync status"
            };
        }
    }

    // ============ SF Time Tracking Sync APIs ============

    /**
     * Start SF time events sync
     * @param fromDate - Start date (YYYY-MM-DD)
     * @param toDate - End date (YYYY-MM-DD)
     * @param syncMode - UPSERT or REPLACE_ALL
     */
    public static async syncTimeEvents(
        fromDate: string,
        toDate: string,
        syncMode: 'UPSERT' | 'REPLACE_ALL'
    ): Promise<ApiResponse<{ batchId: string; batchNumber: number; message: string }>> {
        try {
            const response = await this.request<{
                success: boolean;
                batchId: string;
                batchNumber: number;
                message: string
            }>(
                `${API_ENDPOINTS.TIMETRACKING}/syncTimeEvents`,
                "POST",
                { fromDate, toDate, syncMode }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to start sync"
            };
        }
    }

    /**
     * Get sync progress for a specific batch
     * @param batchId - Sync batch ID
     */
    public static async getSyncProgress(batchId: string): Promise<ApiResponse<SyncProgress>> {
        try {
            const response = await this.request<SyncProgress>(
                `${API_ENDPOINTS.TIMETRACKING}/getSyncProgress(batchId='${batchId}')`
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get sync progress"
            };
        }
    }

    /**
     * Cancel an in-progress sync
     * @param batchId - Sync batch ID to cancel
     */
    public static async cancelSync(batchId: string): Promise<ApiResponse<{ message: string }>> {
        try {
            const response = await this.request<{ success: boolean; message: string }>(
                `${API_ENDPOINTS.TIMETRACKING}/cancelSync`,
                "POST",
                { batchId }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to cancel sync"
            };
        }
    }

    /**
     * Resume a failed sync from last successful page
     * @param batchId - Original batch ID to resume
     */
    public static async resumeSync(batchId: string): Promise<ApiResponse<{ newBatchId: string; message: string }>> {
        try {
            const response = await this.request<{ success: boolean; newBatchId: string; message: string }>(
                `${API_ENDPOINTS.TIMETRACKING}/resumeSync`,
                "POST",
                { batchId }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to resume sync"
            };
        }
    }

    /**
     * Get all active sync batches
     */
    public static async getActiveSyncBatches(): Promise<ApiResponse<SyncBatch[]>> {
        try {
            const response = await this.request<{ value: SyncBatch[] }>(
                `${API_ENDPOINTS.TIMETRACKING}/getActiveSyncBatches()`
            );

            return {
                success: true,
                data: response.value || []
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get active syncs"
            };
        }
    }

    /**
     * Get sync history
     * @param limit - Number of historical syncs to retrieve
     */
    public static async getSyncHistory(limit: number = 10): Promise<ApiResponse<SyncHistoryItem[]>> {
        try {
            const response = await this.request<{ value: SyncHistoryItem[] }>(
                `${API_ENDPOINTS.TIMETRACKING}/getSyncHistory(limit=${limit})`
            );

            return {
                success: true,
                data: response.value || []
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get sync history"
            };
        }
    }

    /**
     * Get employee time tracking records
     * @param filters - Optional filters (employeeId, fromDate, toDate)
     */
    public static async getEmployeeTimeTracking(filters?: {
        employeeId?: string;
        fromDate?: string;
        toDate?: string;
    }): Promise<ApiResponse<any[]>> {
        try {
            let url = `${API_ENDPOINTS.TIMETRACKING}/EmployeeTimeTracking?$expand=syncBatch&$orderby=eventDate desc`;

            const filterParts: string[] = [];
            if (filters?.employeeId) {
                filterParts.push(`employeeId eq '${filters.employeeId}'`);
            }
            if (filters?.fromDate) {
                filterParts.push(`eventDate ge ${filters.fromDate}`);
            }
            if (filters?.toDate) {
                filterParts.push(`eventDate le ${filters.toDate}`);
            }

            if (filterParts.length > 0) {
                url += `&$filter=${filterParts.join(' and ')}`;
            }

            const response = await this.request<{ value: any[] }>(url);

            return {
                success: true,
                data: response.value || []
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get employee time tracking"
            };
        }
    }

    /**
     * Get SF time events for a specific employee and date
     * @param employeeId - Employee ID
     * @param eventDate - Event date
     */
    public static async getSFTimeEvents(employeeId: string, eventDate: string): Promise<ApiResponse<any[]>> {
        try {
            // Filter by employee ID only, then filter by date on client side
            // because timestampUTC is stored as string and OData filtering on date part is complex
            const url = `${API_ENDPOINTS.TIMETRACKING}/SFTimeEvents?$filter=workAssignmentId eq '${employeeId}'&$orderby=timestampUTC asc`;

            const response = await this.request<{ value: any[] }>(url);

            // Filter events to match the specific date (client-side filtering)
            const filteredEvents = (response.value || []).filter((event: any) => {
                if (!event.timestampUTC) return false;
                const eventDatePart = event.timestampUTC.split('T')[0];
                return eventDatePart === eventDate;
            });

            return {
                success: true,
                data: filteredEvents
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get SF time events"
            };
        }
    }
}
