/**
 * Constants for SF TimeTracking Monitor
 * @namespace timeTracking.monitor.shared
 */

export const STORAGE_KEYS = {
    AUTH_TOKEN: "sf-timetracking-token",
    USER_INFO: "sf-timetracking-user",
    ROLES: "sf-timetracking-roles",
    EMPLOYEE_ID: "sf-timetracking-employee-id",
    LAST_SYNC_TIME: "sf-timetracking-last-sync"
} as const;

export const API_ENDPOINTS = {
    AUTH: "/odata/v4/auth",
    TIMETRACKING: "/odata/v4/timetracking",
    CPI_DELETE_WORK_ASSIGNMENT: "/http/deleteWAList",  // CPI endpoint for deleting work assignments (legacy)
    CPI_GET_WORK_ASSIGNMENT: "https://e650100-iflmap.hcisbt.sa1.hana.ondemand.com/http/BTP/GetWorkAssignmentFull",  // CPI endpoint for fetching work assignments
    CPI_INSERT_TIMESHEET: "/http/insertTimesheet"   // CPI endpoint for inserting timesheet events
    // Note: Delete timesheet is now handled via backend action: deleteTimesheetBatch
} as const;

export const ROLES = {
    ADMIN: "ADMIN",
    MANAGER: "MANAGER",
    EMPLOYEE: "EMPLOYEE",
    APPROVER: "APPROVER",
    VIEWER: "VIEWER"
} as const;

export const WORK_ASSIGNMENT_STATUSES = {
    ACTIVE: "ACTIVE",
    COMPLETED: "COMPLETED",
    CANCELLED: "CANCELLED",
    ON_HOLD: "ON_HOLD",
    PENDING: "PENDING"
} as const;

export const TIMESHEET_STATUSES = {
    DRAFT: "DRAFT",
    SUBMITTED: "SUBMITTED",
    APPROVED: "APPROVED",
    REJECTED: "REJECTED",
    PENDING: "PENDING"
} as const;

export const CONFLICT_TYPES = {
    OVERLAP: "OVERLAP",
    EXCEEDS_ASSIGNMENT: "EXCEEDS_ASSIGNMENT",
    MISSING_ASSIGNMENT: "MISSING_ASSIGNMENT",
    INVALID_PROJECT: "INVALID_PROJECT",
    DUPLICATE_ENTRY: "DUPLICATE_ENTRY",
    EXCEEDS_DAILY_LIMIT: "EXCEEDS_DAILY_LIMIT",
    MISMATCH_PERIOD: "MISMATCH_PERIOD"
} as const;

export const CONFLICT_SEVERITIES = {
    HIGH: "HIGH",
    MEDIUM: "MEDIUM",
    LOW: "LOW"
} as const;

export const CONFLICT_STATUSES = {
    OPEN: "OPEN",
    IN_REVIEW: "IN_REVIEW",
    RESOLVED: "RESOLVED",
    IGNORED: "IGNORED",
    AUTO_RESOLVED: "AUTO_RESOLVED"
} as const;

// WA-TS Conflict Types (Work Assignment vs Timesheet)
export const WA_CONFLICT_TYPES = {
    WA_INSIDE_TS: "WA_INSIDE_TS",           // WA fully inside TS → Delete WA
    TS_INSIDE_WA: "TS_INSIDE_WA",           // TS fully inside WA → Delete TS events
    PARTIAL_CHECKOUT_OVERLAP: "PARTIAL_CHECKOUT_OVERLAP",  // TS checkout overlaps WA start → Trim checkout
    PARTIAL_CHECKIN_OVERLAP: "PARTIAL_CHECKIN_OVERLAP",    // TS checkin overlaps WA end → Trim checkin
    COMPLEX_OVERLAP: "COMPLEX_OVERLAP",     // Complex overlap requiring manual review
    NO_OVERLAP: "NO_OVERLAP"                // No conflict
} as const;

// WA-TS Resolution Actions
export const WA_RESOLUTION_ACTIONS = {
    DELETE_WA: "DELETE_WA",                 // Delete work assignment
    DELETE_TS_EVENTS: "DELETE_TS_EVENTS",   // Delete both C10 and C20 events
    TRIM_CHECKOUT: "TRIM_CHECKOUT",         // Delete old C20 and insert new one
    TRIM_CHECKIN: "TRIM_CHECKIN",           // Delete old C10 and insert new one
    MANUAL_REVIEW: "MANUAL_REVIEW",         // Requires manual review
    NONE: "NONE"                            // No action needed
} as const;

// WA-TS Conflict Detection Status
export const WA_CONFLICT_STATUS = {
    DETECTED: "DETECTED",
    RESOLVING: "RESOLVING",
    RESOLVED: "RESOLVED",
    FAILED: "FAILED",
    SKIPPED: "SKIPPED"
} as const;
