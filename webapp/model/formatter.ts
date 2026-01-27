/**
 * Formatters for SF TimeTracking Monitor
 * @namespace timeTracking.monitor.model
 */
export default {

    /**
     * Format date to locale string
     */
    formatDate(date: string | Date | null): string {
        if (!date) return "";
        const d = typeof date === "string" ? new Date(date) : date;
        return d.toLocaleDateString();
    },

    /**
     * Format datetime to locale string
     */
    formatDateTime(date: string | Date | null): string {
        if (!date) return "";
        const d = typeof date === "string" ? new Date(date) : date;
        return d.toLocaleString();
    },

    /**
     * Format hours with decimal
     */
    formatHours(hours: number | null): string {
        if (hours === null || hours === undefined) return "0.00";
        return hours.toFixed(2);
    },

    /**
     * Get status state for ObjectStatus
     */
    getStatusState(status: string): string {
        switch (status?.toUpperCase()) {
            case "ACTIVE":
            case "APPROVED":
            case "RESOLVED":
                return "Success";
            case "PENDING":
            case "SUBMITTED":
            case "IN_REVIEW":
            case "DRAFT":
                return "Warning";
            case "CANCELLED":
            case "REJECTED":
            case "OPEN":
                return "Error";
            case "COMPLETED":
            case "ON_HOLD":
            case "IGNORED":
            case "AUTO_RESOLVED":
                return "Information";
            default:
                return "None";
        }
    },

    /**
     * Get severity icon
     */
    getSeverityIcon(severity: string): string {
        switch (severity?.toUpperCase()) {
            case "HIGH":
                return "sap-icon://error";
            case "MEDIUM":
                return "sap-icon://warning";
            case "LOW":
                return "sap-icon://information";
            default:
                return "sap-icon://hint";
        }
    },

    /**
     * Get severity color
     */
    getSeverityColor(severity: string): string {
        switch (severity?.toUpperCase()) {
            case "HIGH":
                return "Error";
            case "MEDIUM":
                return "Critical";
            case "LOW":
                return "Neutral";
            default:
                return "None";
        }
    },

    /**
     * Format conflict type for display
     */
    formatConflictType(type: string): string {
        switch (type?.toUpperCase()) {
            case "OVERLAP":
                return "Overlapping Hours";
            case "EXCEEDS_ASSIGNMENT":
                return "Exceeds Assignment";
            case "MISSING_ASSIGNMENT":
                return "Missing Assignment";
            case "INVALID_PROJECT":
                return "Invalid Project";
            case "DUPLICATE_ENTRY":
                return "Duplicate Entry";
            case "EXCEEDS_DAILY_LIMIT":
                return "Exceeds Daily Limit";
            case "MISMATCH_PERIOD":
                return "Period Mismatch";
            default:
                return type || "Unknown";
        }
    }
};
