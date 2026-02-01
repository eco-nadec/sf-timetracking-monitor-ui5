/**
 * API wrapper for SF TimeTracking Monitor
 * @namespace timeTracking.monitor.shared
 * @updated 2026-01-26 - Fixed SF time events filtering
 */
import { STORAGE_KEYS, API_ENDPOINTS } from "./constants";
export class Apis {
    /**
     * Get the stored auth token
     */
    static getToken() {
        return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    }
    /**
     * Get headers with authorization
     */
    static getHeaders() {
        const headers = {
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
    static async request(endpoint, method = "GET", body) {
        const options = {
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
    static async login(email, password) {
        try {
            const response = await this.request(`${API_ENDPOINTS.AUTH}/login`, "POST", { email, password });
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
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Login failed"
            };
        }
    }
    /**
     * Logout - clear stored data
     */
    static logout() {
        localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER_INFO);
        localStorage.removeItem(STORAGE_KEYS.ROLES);
        localStorage.removeItem(STORAGE_KEYS.EMPLOYEE_ID);
        localStorage.removeItem(STORAGE_KEYS.LAST_SYNC_TIME);
    }
    /**
     * Check if user is authenticated
     */
    static isAuthenticated() {
        return !!this.getToken();
    }
    /**
     * Get stored user info
     */
    static getStoredUserInfo() {
        const userJson = localStorage.getItem(STORAGE_KEYS.USER_INFO);
        if (userJson) {
            try {
                return JSON.parse(userJson);
            }
            catch {
                return null;
            }
        }
        return null;
    }
    /**
     * Get stored roles
     */
    static getStoredRoles() {
        const rolesJson = localStorage.getItem(STORAGE_KEYS.ROLES);
        if (rolesJson) {
            try {
                return JSON.parse(rolesJson);
            }
            catch {
                return [];
            }
        }
        return [];
    }
    /**
     * Get statistics
     */
    static async getStatistics() {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/getStatistics()`);
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async syncWorkAssignments(fromDate, toDate, pageSize, syncMode) {
        try {
            const payload = {};
            if (fromDate)
                payload.fromDate = fromDate;
            if (toDate)
                payload.toDate = toDate;
            if (pageSize)
                payload.pageSize = pageSize;
            if (syncMode)
                payload.syncMode = syncMode;
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/syncWorkAssignments`, "POST", payload);
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to sync work assignments"
            };
        }
    }
    /**
     * Get work assignments from database
     */
    static async getWorkAssignments() {
        try {
            const response = await fetch(`${API_ENDPOINTS.TIMETRACKING}/WorkAssignments?$orderby=startDate desc`);
            if (!response.ok) {
                throw new Error(`Failed to fetch work assignments: ${response.statusText}`);
            }
            const data = await response.json();
            return {
                success: true,
                data: data
            };
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get work assignments"
            };
        }
    }
    /**
     * Sync timesheets from SuccessFactors
     */
    static async syncTimeSheets() {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/syncTimeSheets`, "POST");
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to sync timesheets"
            };
        }
    }
    /**
     * Resolve a conflict
     */
    static async resolveConflict(conflictId, resolutionNote) {
        try {
            await this.request(`${API_ENDPOINTS.TIMETRACKING}/resolveConflict`, "POST", { conflictId, resolutionNote });
            return { success: true };
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to resolve conflict"
            };
        }
    }
    /**
     * Detect conflicts
     */
    static async detectConflicts() {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/detectConflicts`, "POST");
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to detect conflicts"
            };
        }
    }
    /**
     * Get sync status
     */
    static async getSyncStatus() {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/getSyncStatus()`);
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async syncTimeEvents(fromDate, toDate, syncMode) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/syncTimeEvents`, "POST", { fromDate, toDate, syncMode });
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async getSyncProgress(batchId) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/getSyncProgress(batchId='${batchId}')`);
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async cancelSync(batchId) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/cancelSync`, "POST", { batchId });
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async resumeSync(batchId) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/resumeSync`, "POST", { batchId });
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to resume sync"
            };
        }
    }
    /**
     * Get all active sync batches
     */
    static async getActiveSyncBatches() {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/getActiveSyncBatches()`);
            return {
                success: true,
                data: response.value || []
            };
        }
        catch (error) {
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
    static async getSyncHistory(limit = 10) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/getSyncHistory(limit=${limit})`);
            return {
                success: true,
                data: response.value || []
            };
        }
        catch (error) {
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
    static async getEmployeeTimeTracking(filters) {
        try {
            let url = `${API_ENDPOINTS.TIMETRACKING}/EmployeeTimeTracking?$expand=syncBatch&$orderby=eventDate desc`;
            const filterParts = [];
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
            const response = await this.request(url);
            return {
                success: true,
                data: response.value || []
            };
        }
        catch (error) {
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
    static async getSFTimeEvents(employeeId, eventDate) {
        try {
            // Filter by employee ID only, then filter by date on client side
            // because timestampUTC is stored as string and OData filtering on date part is complex
            const url = `${API_ENDPOINTS.TIMETRACKING}/SFTimeEvents?$filter=workAssignmentId eq '${employeeId}'&$orderby=timestampUTC asc`;
            const response = await this.request(url);
            // Filter events to match the specific date (client-side filtering)
            const filteredEvents = (response.value || []).filter((event) => {
                if (!event.timestampUTC)
                    return false;
                const eventDatePart = event.timestampUTC.split('T')[0];
                return eventDatePart === eventDate;
            });
            return {
                success: true,
                data: filteredEvents
            };
        }
        catch (error) {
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
    static async detectWAConflicts(dateFrom, dateTo, employeeId) {
        try {
            const payload = { dateFrom, dateTo };
            if (employeeId)
                payload.employeeId = employeeId;
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/detectWAConflicts`, "POST", payload);
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async resolveWAConflict(conflictId) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/resolveWAConflict`, "POST", { conflictId });
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async resolveWAConflictsBatch(conflictIds) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/resolveWAConflictsBatch`, "POST", { conflictIds });
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async skipWAConflict(conflictId, reason) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/skipWAConflict`, "POST", { conflictId, reason });
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async getConflictDetectionProgress(batchId) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/getConflictDetectionProgress(batchId='${batchId}')`);
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async getDetectedConflicts(filters) {
        try {
            // OData function requires all parameters - use empty string for null
            const batchId = filters?.batchId || '';
            const status = filters?.status || '';
            const conflictType = filters?.conflictType || '';
            const employeeId = filters?.employeeId || '';
            const limit = filters?.limit || 200;
            const url = `${API_ENDPOINTS.TIMETRACKING}/getDetectedConflicts(batchId='${batchId}',status='${status}',conflictType='${conflictType}',employeeId='${employeeId}',limit=${limit})`;
            const response = await this.request(url);
            // Handle both array response and { value: [] } response
            const data = Array.isArray(response) ? response : (response.value || []);
            return {
                success: true,
                data: data
            };
        }
        catch (error) {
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
    static async getConflictDetails(conflictId) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/getConflictDetails(conflictId='${conflictId}')`);
            return {
                success: true,
                data: response
            };
        }
        catch (error) {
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
    static async getConflictDetectionHistory(limit = 20) {
        try {
            const response = await this.request(`${API_ENDPOINTS.TIMETRACKING}/getConflictDetectionHistory(limit=${limit})`);
            // Handle both array response and { value: [] } response
            const data = Array.isArray(response) ? response : (response.value || []);
            return {
                success: true,
                data: data
            };
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get detection history"
            };
        }
    }
    // ============ Conflict Detection Preview APIs ============
    /**
     * Get work assignments for a specific period (for preview)
     * @param fromDate - Start date (YYYY-MM-DD)
     * @param toDate - End date (YYYY-MM-DD)
     * @param employeeId - Optional employee ID filter
     */
    static async getWorkAssignmentsForPeriod(fromDate, toDate, employeeId) {
        try {
            let url = `${API_ENDPOINTS.TIMETRACKING}/WorkAssignments`;
            const filterParts = [];
            // Filter WAs that start before or during the period
            filterParts.push(`startDate le ${toDate}`);
            // Handle NULL endDate (ongoing assignments) - fetch all and filter client-side
            // OData doesn't handle NULL comparisons well, so we skip endDate filter
            if (employeeId) {
                filterParts.push(`employeeId eq '${employeeId}'`);
            }
            url += `?$filter=${filterParts.join(' and ')}&$orderby=startDate desc`;
            const response = await this.request(url);
            // Client-side filter: WA must overlap with the selected period
            // A WA overlaps if: startDate <= toDate AND (endDate >= fromDate OR endDate is null with startDate >= fromDate)
            const filteredData = (response.value || []).filter((wa) => {
                if (!wa.endDate) {
                    // No end date - only include if startDate is within the selected period
                    return wa.startDate >= fromDate && wa.startDate <= toDate;
                }
                // Has end date - check if it overlaps with the period
                return wa.startDate <= toDate && wa.endDate >= fromDate;
            });
            return {
                success: true,
                data: filteredData
            };
        }
        catch (error) {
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
    static async getTimesheetsForPeriod(fromDate, toDate, employeeId) {
        try {
            let url = `${API_ENDPOINTS.TIMETRACKING}/EmployeeTimeTracking`;
            const filterParts = [];
            filterParts.push(`eventDate ge ${fromDate}`);
            filterParts.push(`eventDate le ${toDate}`);
            if (employeeId) {
                filterParts.push(`employeeId eq '${employeeId}'`);
            }
            url += `?$filter=${filterParts.join(' and ')}&$orderby=eventDate desc`;
            const response = await this.request(url);
            return {
                success: true,
                data: response.value || []
            };
        }
        catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Failed to get timesheets"
            };
        }
    }
}
