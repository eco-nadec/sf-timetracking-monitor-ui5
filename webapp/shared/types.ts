/**
 * Type definitions for SF TimeTracking Monitor
 * @namespace timeTracking.monitor.shared
 */

export interface AppModel {
    busy: boolean;
    currentUser: UserInfo | null;
    isLoggedIn: boolean;
    roles: string[];
    title: string;
    sideExpanded?: boolean;
}

export interface UserInfo {
    email: string;
    name: string;
    employeeId: string;
    position?: string;
    department?: string;
    roles: string[];
}

export interface LoginResponse {
    success: boolean;
    message?: string;
    token?: string;
    user?: UserInfo;
}

export interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
}

export interface Statistics {
    totalWorkAssignments: number;
    activeWorkAssignments: number;
    totalTimeSheets: number;
    pendingTimeSheets: number;
    openConflicts: number;
    resolvedConflicts: number;
    lastSyncTime: string | null;
}

export interface SyncResult {
    success: boolean;
    recordsProcessed: number;
    recordsCreated: number;
    recordsUpdated: number;
    conflictsFound?: number;
    message: string;
}

export interface WorkAssignment {
    ID: string;
    sfAssignmentId: string;
    employeeId: string;
    employeeName: string;
    department: string;
    position: string;
    assignmentType: string;
    startDate: string;
    endDate: string;
    status_ID: string;
    hoursPerWeek: number;
    costCenter: string;
    projectCode: string;
    projectName: string;
    managerEmail: string;
    notes: string;
}

export interface TimeSheet {
    ID: string;
    sfTimesheetId: string;
    employeeId: string;
    employeeName: string;
    periodStart: string;
    periodEnd: string;
    status_ID: string;
    totalHours: number;
    regularHours: number;
    overtimeHours: number;
    approverEmail: string;
    approvedAt: string;
    submittedAt: string;
}

export interface TimeSheetEntry {
    ID: string;
    timeSheet_ID: string;
    entryDate: string;
    projectCode: string;
    projectName: string;
    taskCode: string;
    taskName: string;
    hours: number;
    entryType: string;
    comment: string;
}

export interface TimeSheetConflict {
    ID: string;
    timeSheet_ID: string;
    conflictType_ID: string;
    severity_ID: string;
    status_ID: string;
    description: string;
    affectedDate: string;
    affectedHours: number;
    expectedHours: number;
    workAssignment_ID: string;
    resolvedBy: string;
    resolvedAt: string;
    resolutionNote: string;
    autoResolved: boolean;
}

// ============ SF Time Tracking Sync Interfaces ============

export interface SyncBatch {
    ID: string;
    batchNumber: number;
    syncType: string;
    status: 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'RESUMED';
    fromDate: string;
    toDate: string;
    syncMode: 'UPSERT' | 'REPLACE_ALL';
    startedAt: string;
    completedAt?: string;
    currentPage: number;
    totalPages: number;
    totalRecords: number;
    recordsProcessed: number;
    recordsCreated: number;
    recordsUpdated: number;
    errorMessage?: string;
    canResume?: boolean;
    lastSuccessfulPage?: number;
    resumeCount?: number;
}

export interface SyncProgress {
    batchId: string;
    batchNumber: number;
    status: string;
    progressPercent: number;
    currentPage: number;
    totalPages: number;
    recordsProcessed: number;
    totalRecords: number;
    recordsCreated: number;
    recordsUpdated: number;
    startedAt: string;
    completedAt?: string;
    errorMessage?: string;
    canResume?: boolean;
    lastSuccessfulPage?: number;
}

export interface SyncHistoryItem {
    batchId: string;
    batchNumber: number;
    status: string;
    fromDate: string;
    toDate: string;
    recordsProcessed: number;
    startedAt: string;
    completedAt?: string;
    canResume?: boolean;
}

export interface SFTimeEvent {
    ID: string;
    externalId: string;
    workAssignmentId: string;
    timeEventTypeCode: string;  // C10 (check-in), C20 (check-out)
    timestampUTC: string;
    timeZoneOffset: string;
    approvalStatusCode: string;
    pairingStatusCode: string;
    validationStatusCode: string;
    comments?: string;
    syncBatch_ID: string;
}

export interface EmployeeTimeTracking {
    ID: string;
    employeeId: string;
    employeeName: string;
    eventDate: string;
    checkInTime?: string;
    checkInStatus?: string;
    checkInSource?: string;
    checkOutTime?: string;
    checkOutStatus?: string;
    checkOutSource?: string;
    totalHoursWorked: number;
    isPaired: boolean;
    hasConflicts: boolean;
    relatedEvents: string;
    syncBatch_ID: string;
}
