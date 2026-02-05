/**
 * API wrapper for SF TimeTracking Monitor
 * @namespace timeTracking.monitor.shared
 * @updated 2026-01-26 - Fixed SF time events filtering
 */

import { STORAGE_KEYS, API_ENDPOINTS } from "./constants";
import {
    UserInfo, LoginResponse, ApiResponse, Statistics, SyncResult, SyncProgress, SyncBatch, SyncHistoryItem,
    DetectedConflict, ConflictDetails, ConflictDetectionBatch, ConflictResolutionResult, BatchResolutionResult,
    WorkAssignment, EmployeeTimeTracking, DirectConflict, DirectResolutionResult,
    ParkedTimesheet, RetryParkedResult, RetryAllParkedResult,
    CutoffSettings, CutoffPreviewItem, CutoffProcessResult, CutoffProgress, CutoffBatchDetails, CutoffHistoryItem
} from "./types";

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
     * Sync work assignments from SuccessFactors via CPI
     * @param fromDate Start date (YYYY-MM-DD)
     * @param toDate End date (YYYY-MM-DD)
     * @param pageSize Records per page (default: 100)
     * @param syncMode Sync mode: UPSERT or REPLACE_ALL
     */
    public static async syncWorkAssignments(
        fromDate?: string,
        toDate?: string,
        pageSize?: number,
        syncMode?: string
    ): Promise<ApiResponse<SyncResult>> {
        try {
            const payload: any = {};

            if (fromDate) payload.fromDate = fromDate;
            if (toDate) payload.toDate = toDate;
            if (pageSize) payload.pageSize = pageSize;
            if (syncMode) payload.syncMode = syncMode;

            const response = await this.request<SyncResult>(
                `${API_ENDPOINTS.TIMETRACKING}/syncWorkAssignments`,
                "POST",
                payload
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
     * Get work assignments / leave records from database
     */
    public static async getWorkAssignments(): Promise<ApiResponse<any>> {
        try {
            const response = await fetch(
                `${API_ENDPOINTS.TIMETRACKING}/WorkAssignments?$orderby=eventDate desc`
            );

            if (!response.ok) {
                throw new Error(`Failed to fetch work assignments: ${response.statusText}`);
            }

            const data = await response.json();
            return {
                success: true,
                data: data
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get work assignments"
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

    // ============ Conflict Resolution APIs ============

    /**
     * Detect conflicts between Work Assignments and Timesheets
     * @param dateFrom - Start date (YYYY-MM-DD)
     * @param dateTo - End date (YYYY-MM-DD)
     * @param employeeId - Optional: filter by specific employee
     */
    public static async detectWAConflicts(
        dateFrom: string,
        dateTo: string,
        employeeId?: string
    ): Promise<ApiResponse<{ batchId: string; batchNumber: number; conflictsFound: number; message: string }>> {
        try {
            const payload: any = { dateFrom, dateTo };
            if (employeeId) payload.employeeId = employeeId;

            const response = await this.request<{
                success: boolean;
                batchId: string;
                batchNumber: number;
                conflictsFound: number;
                message: string;
            }>(
                `${API_ENDPOINTS.TIMETRACKING}/detectWAConflicts`,
                "POST",
                payload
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
     * Resolve a single conflict
     * @param conflictId - ID of the conflict to resolve
     */
    public static async resolveWAConflict(conflictId: string): Promise<ApiResponse<ConflictResolutionResult>> {
        try {
            const response = await this.request<ConflictResolutionResult>(
                `${API_ENDPOINTS.TIMETRACKING}/resolveWAConflict`,
                "POST",
                { conflictId }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to resolve conflict"
            };
        }
    }

    /**
     * Resolve multiple conflicts in batch
     * @param conflictIds - Array of conflict IDs to resolve
     */
    public static async resolveWAConflictsBatch(conflictIds: string[]): Promise<ApiResponse<BatchResolutionResult>> {
        try {
            const response = await this.request<BatchResolutionResult>(
                `${API_ENDPOINTS.TIMETRACKING}/resolveWAConflictsBatch`,
                "POST",
                { conflictIds }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to resolve conflicts batch"
            };
        }
    }

    /**
     * Skip a conflict (mark as skipped)
     * @param conflictId - ID of the conflict to skip
     * @param reason - Reason for skipping
     */
    public static async skipWAConflict(conflictId: string, reason: string): Promise<ApiResponse<{ message: string }>> {
        try {
            const response = await this.request<{ success: boolean; message: string }>(
                `${API_ENDPOINTS.TIMETRACKING}/skipWAConflict`,
                "POST",
                { conflictId, reason }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to skip conflict"
            };
        }
    }

    /**
     * Get conflict detection progress
     * @param batchId - Detection batch ID
     */
    public static async getConflictDetectionProgress(batchId: string): Promise<ApiResponse<ConflictDetectionBatch>> {
        try {
            const response = await this.request<ConflictDetectionBatch>(
                `${API_ENDPOINTS.TIMETRACKING}/getConflictDetectionProgress(batchId='${batchId}')`
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get detection progress"
            };
        }
    }

    /**
     * Get detected conflicts list
     * @param filters - Optional filters
     */
    public static async getDetectedConflicts(filters?: {
        batchId?: string;
        status?: string;
        conflictType?: string;
        employeeId?: string;
        limit?: number;
    }): Promise<ApiResponse<DetectedConflict[]>> {
        try {
            // OData function requires all parameters - use empty string for null
            const batchId = filters?.batchId || '';
            const status = filters?.status || '';
            const conflictType = filters?.conflictType || '';
            const employeeId = filters?.employeeId || '';
            const limit = filters?.limit || 200;

            const url = `${API_ENDPOINTS.TIMETRACKING}/getDetectedConflicts(batchId='${batchId}',status='${status}',conflictType='${conflictType}',employeeId='${employeeId}',limit=${limit})`;

            const response = await this.request<any>(url);

            // Handle both array response and { value: [] } response
            const data = Array.isArray(response) ? response : (response.value || []);

            return {
                success: true,
                data: data as DetectedConflict[]
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get detected conflicts"
            };
        }
    }

    /**
     * Get conflict details
     * @param conflictId - Conflict ID
     */
    public static async getConflictDetails(conflictId: string): Promise<ApiResponse<ConflictDetails>> {
        try {
            const response = await this.request<ConflictDetails>(
                `${API_ENDPOINTS.TIMETRACKING}/getConflictDetails(conflictId='${conflictId}')`
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get conflict details"
            };
        }
    }

    /**
     * Get conflict detection history
     * @param limit - Number of records to return
     */
    public static async getConflictDetectionHistory(limit: number = 20): Promise<ApiResponse<ConflictDetectionBatch[]>> {
        try {
            const response = await this.request<any>(
                `${API_ENDPOINTS.TIMETRACKING}/getConflictDetectionHistory(limit=${limit})`
            );

            // Handle both array response and { value: [] } response
            const data = Array.isArray(response) ? response : (response.value || []);

            return {
                success: true,
                data: data as ConflictDetectionBatch[]
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get detection history"
            };
        }
    }

    // ============ Conflict Detection Preview APIs ============

    /**
     * Get work assignments / leave records for a specific period (for preview)
     * @param fromDate - Start date (YYYY-MM-DD)
     * @param toDate - End date (YYYY-MM-DD)
     * @param employeeId - Optional employee ID filter
     */
    public static async getWorkAssignmentsForPeriod(
        fromDate: string,
        toDate: string,
        employeeId?: string
    ): Promise<ApiResponse<WorkAssignment[]>> {
        try {
            let url = `${API_ENDPOINTS.TIMETRACKING}/WorkAssignments`;

            const filterParts: string[] = [];
            // Filter by eventDate within the period
            filterParts.push(`eventDate ge ${fromDate}`);
            filterParts.push(`eventDate le ${toDate}`);

            if (employeeId) {
                filterParts.push(`employeeId eq '${employeeId}'`);
            }

            url += `?$filter=${filterParts.join(' and ')}&$orderby=eventDate desc`;

            const response = await this.request<{ value: WorkAssignment[] }>(url);

            return {
                success: true,
                data: response.value || []
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get work assignments"
            };
        }
    }

    /**
     * Get employee time tracking records for a specific period (for preview)
     * @param fromDate - Start date (YYYY-MM-DD)
     * @param toDate - End date (YYYY-MM-DD)
     * @param employeeId - Optional employee ID filter
     */
    public static async getTimesheetsForPeriod(
        fromDate: string,
        toDate: string,
        employeeId?: string
    ): Promise<ApiResponse<EmployeeTimeTracking[]>> {
        try {
            let url = `${API_ENDPOINTS.TIMETRACKING}/EmployeeTimeTracking`;

            const filterParts: string[] = [];
            filterParts.push(`eventDate ge ${fromDate}`);
            filterParts.push(`eventDate le ${toDate}`);

            if (employeeId) {
                filterParts.push(`employeeId eq '${employeeId}'`);
            }

            url += `?$filter=${filterParts.join(' and ')}&$orderby=eventDate desc`;

            const response = await this.request<{ value: EmployeeTimeTracking[] }>(url);

            return {
                success: true,
                data: response.value || []
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get timesheets"
            };
        }
    }

    // ============ Direct Conflict Resolution APIs (No Batch Storage) ============

    /**
     * Get conflicts directly without creating batch records
     * Returns conflicts in-memory for immediate UI display
     * @param dateFrom - Start date (YYYY-MM-DD)
     * @param dateTo - End date (YYYY-MM-DD)
     * @param employeeId - Optional: filter by specific employee
     */
    public static async getWAConflictsDirect(
        dateFrom: string,
        dateTo: string,
        employeeId?: string
    ): Promise<ApiResponse<DirectConflict[]>> {
        try {
            const empId = employeeId || '';
            const url = `${API_ENDPOINTS.TIMETRACKING}/getWAConflictsDirect(dateFrom=${dateFrom},dateTo=${dateTo},employeeId='${empId}')`;

            const response = await this.request<any>(url);

            // Handle both array response and { value: [] } response
            const data = Array.isArray(response) ? response : (response.value || []);

            return {
                success: true,
                data: data as DirectConflict[]
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get conflicts directly"
            };
        }
    }

    /**
     * Resolve conflicts directly (receives conflict details, not IDs)
     * Executes CPI calls based on proposedAction without storing in database
     * @param conflicts - Array of conflict objects with resolution details
     */
    public static async resolveWAConflictsDirect(
        conflicts: DirectConflict[]
    ): Promise<ApiResponse<DirectResolutionResult>> {
        try {
            const response = await this.request<DirectResolutionResult>(
                `${API_ENDPOINTS.TIMETRACKING}/resolveWAConflictsDirect`,
                "POST",
                { conflicts }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to resolve conflicts directly"
            };
        }
    }

    // ============ Parked Timesheet APIs ============

    /**
     * Get parked timesheets
     * @param includeCompleted - Whether to include COMPLETED status records (default: false)
     */
    public static async getParkedTimesheets(includeCompleted: boolean = false): Promise<ApiResponse<ParkedTimesheet[]>> {
        try {
            let url = `${API_ENDPOINTS.TIMETRACKING}/ParkedTimesheets?$orderby=parkedAt desc`;

            if (!includeCompleted) {
                url += `&$filter=status eq 'PARKED'`;
            }

            const response = await this.request<{ value: ParkedTimesheet[] }>(url);

            return {
                success: true,
                data: response.value || []
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get parked timesheets"
            };
        }
    }

    /**
     * Get parked timesheets count (only PARKED status)
     */
    public static async getParkedTimesheetsCount(): Promise<ApiResponse<number>> {
        try {
            const url = `${API_ENDPOINTS.TIMETRACKING}/ParkedTimesheets/$count?$filter=status eq 'PARKED'`;

            const response = await fetch(url, {
                method: "GET",
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`Failed to get count: ${response.status}`);
            }

            const count = await response.text();

            return {
                success: true,
                data: parseInt(count, 10) || 0
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get parked count",
                data: 0
            };
        }
    }

    /**
     * Retry a single parked timesheet
     * @param employeeId - Employee ID
     * @param eventDate - Event date (YYYY-MM-DD)
     * @param checkType - Check type (In or Out)
     */
    public static async retryParkedTimesheet(
        employeeId: string,
        eventDate: string,
        checkType: string
    ): Promise<ApiResponse<RetryParkedResult>> {
        try {
            const response = await this.request<RetryParkedResult>(
                `${API_ENDPOINTS.TIMETRACKING}/retryParkedTimesheet`,
                "POST",
                { employeeId, eventDate, checkType }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to retry parked timesheet"
            };
        }
    }

    /**
     * Retry all parked timesheets
     */
    public static async retryAllParkedTimesheets(): Promise<ApiResponse<RetryAllParkedResult>> {
        try {
            const response = await this.request<RetryAllParkedResult>(
                `${API_ENDPOINTS.TIMETRACKING}/retryAllParkedTimesheets`,
                "POST"
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to retry all parked timesheets"
            };
        }
    }

    // ============ Cutoff Processing APIs ============

    /**
     * Get cutoff settings (cutoff day)
     */
    public static async getCutoffSettings(): Promise<ApiResponse<CutoffSettings>> {
        try {
            const response = await this.request<CutoffSettings>(
                `${API_ENDPOINTS.TIMETRACKING}/getCutoffSettings()`
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get cutoff settings"
            };
        }
    }

    /**
     * Update cutoff day setting
     * @param day - Cutoff day (1-28)
     */
    public static async updateCutoffDay(day: number): Promise<ApiResponse<{ success: boolean; message: string }>> {
        try {
            const response = await this.request<{ success: boolean; message: string }>(
                `${API_ENDPOINTS.TIMETRACKING}/updateCutoffDay`,
                "POST",
                { day }
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to update cutoff day"
            };
        }
    }

    /**
     * Preview items that would be processed in cutoff
     */
    public static async previewCutoffItems(): Promise<ApiResponse<CutoffPreviewItem[]>> {
        try {
            const response = await this.request<any>(
                `${API_ENDPOINTS.TIMETRACKING}/previewCutoffItems()`
            );

            // Handle both array response and { value: [] } response
            const data = Array.isArray(response) ? response : (response.value || []);

            return {
                success: true,
                data: data as CutoffPreviewItem[]
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to preview cutoff items"
            };
        }
    }

    /**
     * Process cutoff items (cancel WAs and post timesheets)
     */
    public static async processCutoffItems(): Promise<ApiResponse<CutoffProcessResult>> {
        try {
            const response = await this.request<CutoffProcessResult>(
                `${API_ENDPOINTS.TIMETRACKING}/processCutoffItems`,
                "POST"
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to process cutoff items"
            };
        }
    }

    /**
     * Get cutoff processing progress
     * @param batchId - Cutoff batch ID
     */
    public static async getCutoffProcessingProgress(batchId: string): Promise<ApiResponse<CutoffProgress>> {
        try {
            const response = await this.request<CutoffProgress>(
                `${API_ENDPOINTS.TIMETRACKING}/getCutoffProcessingProgress(batchId='${batchId}')`
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get cutoff progress"
            };
        }
    }

    /**
     * Get cutoff batch details with items
     * @param batchId - Cutoff batch ID
     */
    public static async getCutoffBatchDetails(batchId: string): Promise<ApiResponse<CutoffBatchDetails>> {
        try {
            const response = await this.request<CutoffBatchDetails>(
                `${API_ENDPOINTS.TIMETRACKING}/getCutoffBatchDetails(batchId='${batchId}')`
            );

            return {
                success: true,
                data: response
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get cutoff batch details"
            };
        }
    }

    /**
     * Get cutoff processing history
     * @param limit - Number of records to return
     */
    public static async getCutoffHistory(limit: number = 20): Promise<ApiResponse<CutoffHistoryItem[]>> {
        try {
            const response = await this.request<any>(
                `${API_ENDPOINTS.TIMETRACKING}/getCutoffHistory(limit=${limit})`
            );

            // Handle both array response and { value: [] } response
            const data = Array.isArray(response) ? response : (response.value || []);

            return {
                success: true,
                data: data as CutoffHistoryItem[]
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get cutoff history"
            };
        }
    }
}
