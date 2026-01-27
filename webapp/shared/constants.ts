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
    TIMETRACKING: "/odata/v4/timetracking"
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
