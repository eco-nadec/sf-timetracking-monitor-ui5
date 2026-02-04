import { API_ENDPOINTS } from "./constants";

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
}

export interface MatrixSyncBatch {
    batchId: string;
    batchNumber: number;
    status: string;
    progressPercent?: number;
    eventsProcessed: number;
    totalEvents: number;
    eventsSucceeded: number;
    eventsFailed: number;
    eventsSkipped?: number;
    eventsTrimmed?: number;
    eventsParked?: number;
    startedAt: string;
    completedAt?: string;
    errorMessage?: string;
    canResume?: boolean;
    matrixSource?: string;
}

export interface MatrixSyncProgress {
    batchId: string;
    batchNumber: number;
    status: string;
    progressPercent: number;
    eventsProcessed: number;
    totalEvents: number;
    eventsSucceeded: number;
    eventsFailed: number;
    startedAt: string;
    completedAt?: string;
    errorMessage?: string;
    canResume: boolean;
}

/**
 * Matrix Sync API wrapper for Matrix-to-SF sync operations
 * @namespace timetrackingmonitor.shared
 */
export default class MatrixSyncAPI {
    private static baseURL = API_ENDPOINTS.TIMETRACKING;

    /**
     * Get active Matrix syncs
     */
    public static async getActiveMatrixSyncs(): Promise<ApiResponse<MatrixSyncBatch[]>> {
        try {
            const url = `${this.baseURL}/getActiveMatrixSyncs()`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data: data.value || [] };

        } catch (error) {
            console.error("[MatrixSyncAPI] getActiveMatrixSyncs failed:", error);
            return { success: false, error: String(error) };
        }
    }

    /**
     * Get Matrix sync history
     */
    public static async getMatrixSyncHistory(limit: number = 20): Promise<ApiResponse<MatrixSyncBatch[]>> {
        try {
            const url = `${this.baseURL}/getMatrixSyncHistory(limit=${limit})`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data: data.value || [] };

        } catch (error) {
            console.error("[MatrixSyncAPI] getMatrixSyncHistory failed:", error);
            return { success: false, error: String(error) };
        }
    }

    /**
     * Get Matrix sync progress for a specific batch
     */
    public static async getMatrixSyncProgress(batchId: string): Promise<ApiResponse<MatrixSyncProgress>> {
        try {
            const url = `${this.baseURL}/getMatrixSyncProgress(batchId='${batchId}')`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data: data };

        } catch (error) {
            console.error("[MatrixSyncAPI] getMatrixSyncProgress failed:", error);
            return { success: false, error: String(error) };
        }
    }

    /**
     * Resume failed Matrix sync
     */
    public static async resumeMatrixSync(batchId: string): Promise<ApiResponse<any>> {
        try {
            const url = `${this.baseURL}/resumeMatrixSync`;
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ batchId })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data: data };

        } catch (error) {
            console.error("[MatrixSyncAPI] resumeMatrixSync failed:", error);
            return { success: false, error: String(error) };
        }
    }

    /**
     * Get Matrix sync batch details with all events
     */
    public static async getMatrixSyncBatchDetails(batchId: string): Promise<ApiResponse<any>> {
        try {
            const url = `${this.baseURL}/getMatrixSyncBatchDetails(batchId='${batchId}')`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data: data };

        } catch (error) {
            console.error("[MatrixSyncAPI] getMatrixSyncBatchDetails failed:", error);
            return { success: false, error: String(error) };
        }
    }

    /**
     * Receive Matrix attendance data (for testing purposes)
     */
    public static async receiveMatrixAttendance(attendanceData: any[]): Promise<ApiResponse<any>> {
        try {
            const url = `${this.baseURL}/receiveMatrixAttendance`;
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ attendanceData })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data: data };

        } catch (error) {
            console.error("[MatrixSyncAPI] receiveMatrixAttendance failed:", error);
            return { success: false, error: String(error) };
        }
    }

    /**
     * Retry parked Matrix items - called when WA approval status may have changed
     * @param batchId - Optional: specific batch to retry. If not provided, retries all parked items.
     */
    public static async retryParkedItems(batchId?: string): Promise<ApiResponse<{
        success: boolean;
        retriedCount: number;
        newBatchId: string;
        message: string;
    }>> {
        try {
            const url = `${this.baseURL}/retryParkedMatrixItems`;
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ batchId: batchId || null })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data: data };

        } catch (error) {
            console.error("[MatrixSyncAPI] retryParkedItems failed:", error);
            return { success: false, error: String(error) };
        }
    }

    /**
     * Get all Matrix sync items across all batches for the report view
     * This method fetches items with their parent batch info and matrix event details
     */
    public static async getMatrixSyncReport(): Promise<ApiResponse<any[]>> {
        try {
            // Query MatrixSyncItems with $expand to get batch info and matrix event details
            const url = `${this.baseURL}/MatrixSyncItems?$expand=syncBatch($select=batchNumber),matrixEvent($select=empId,checkType,checkedTime,originalRequestJson)&$orderby=createdAt desc`;

            console.log("[MatrixSyncAPI] getMatrixSyncReport URL:", url);

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            const items = data.value || [];

            // Flatten the batch and event info into each item for easier display
            const enrichedItems = items.map((item: any) => ({
                ...item,
                batchId: item.syncBatch_ID,
                batchNumber: item.syncBatch?.batchNumber || 0,
                employeeId: item.matrixEvent?.empId || "",
                checkType: item.matrixEvent?.checkType || "",
                checkedTime: item.matrixEvent?.checkedTime || "",
                eventDateTime: item.matrixEvent?.checkedTime || "",
                originalRequestJson: item.matrixEvent?.originalRequestJson || item.originalRequestJson || ""
            }));

            return { success: true, data: enrichedItems };

        } catch (error) {
            console.error("[MatrixSyncAPI] getMatrixSyncReport failed:", error);
            return { success: false, error: String(error) };
        }
    }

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
    public static async postJSONToSF(events: any[]): Promise<ApiResponse<MatrixSyncBatch>> {
        try {
            const url = `${this.baseURL}/postJSONToSF`;
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ events })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: response.statusText }));
                throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data: data };

        } catch (error) {
            console.error("[MatrixSyncAPI] postJSONToSF failed:", error);
            return { success: false, error: String(error) };
        }
    }
}
