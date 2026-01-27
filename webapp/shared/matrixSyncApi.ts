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
    startedAt: string;
    completedAt?: string;
    errorMessage?: string;
    canResume?: boolean;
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
}
