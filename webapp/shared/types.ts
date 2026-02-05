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
    eventDate: string;
    startTime?: string;
    endTime?: string;
    timeType?: string;
    timeTypeDescription?: string;
    approvalStatus: string;
    sfFetchedAt?: string;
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

// ============ Conflict Resolution Interfaces ============

export interface DetectedConflict {
    conflictId: string;
    workAssignmentId: string;
    employeeId: string;
    employeeName: string;
    waDate: string;
    waStartTime: string;
    waEndTime: string;
    checkInTime: string;
    checkOutTime: string;
    conflictType: 'WA_INSIDE_TS' | 'TS_INSIDE_WA' | 'PARTIAL_CHECKOUT_OVERLAP' | 'PARTIAL_CHECKIN_OVERLAP' | 'COMPLEX_OVERLAP' | 'NO_OVERLAP';
    proposedAction: 'DELETE_WA' | 'DELETE_TS_EVENTS' | 'TRIM_CHECKOUT' | 'TRIM_CHECKIN' | 'MANUAL_REVIEW' | 'NONE';
    overlapMinutes: number;
    status: 'DETECTED' | 'RESOLVING' | 'RESOLVED' | 'FAILED' | 'SKIPPED';
    detectedAt: string;
}

export interface ConflictDetails extends DetectedConflict {
    checkInSFEventId?: string;
    checkOutSFEventId?: string;
    proposedActionDetails?: string;
    overlapStartTime?: string;
    overlapEndTime?: string;
    resolvedAt?: string;
    cpiResponseBody?: string;
    errorMessage?: string;
}

export interface ConflictDetectionBatch {
    batchId: string;
    batchNumber: number;
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
    dateFrom: string;
    dateTo: string;
    workAssignmentsScanned: number;
    timesheetsScanned: number;
    conflictsFound: number;
    conflictsResolved: number;
    conflictsFailed: number;
    startedAt: string;
    completedAt?: string;
    errorMessage?: string;
}

export interface ConflictResolutionResult {
    success: boolean;
    conflictId: string;
    action: string;
    message: string;
    cpiResponse?: string;
}

export interface BatchResolutionResult {
    success: boolean;
    totalProcessed: number;
    succeeded: number;
    failed: number;
    results: ConflictResolutionResult[];
}

// ============ Conflict Detection Preview Interfaces ============

export interface PreviewWorkAssignment {
    ID: string;
    sfAssignmentId: string;
    employeeId: string;
    employeeName: string;
    startDate: string;
    endDate?: string;
    startTime: string;
    endTime: string;
}

export interface DailyConflictCheck {
    waId: string;
    employeeId: string;
    employeeName: string;
    date: string;
    waStartTime: string;
    waEndTime: string;
    hasTimesheet: boolean;
    timesheetCheckIn?: string;
    timesheetCheckOut?: string;
    hasPotentialConflict: boolean;
}

// ============ Direct Conflict Resolution Interfaces ============

export interface DirectConflict {
    employeeId: string;
    employeeName: string;
    sfAssignmentId: string;
    waDate: string;
    waStartTime: string;
    waEndTime: string;
    waTimeType?: string;           // Leave type code (9000, 1100, etc.)
    waTimeTypeDescription?: string; // Leave type description
    checkInTime: string;
    checkOutTime: string;
    checkInSFEventId: string;
    checkOutSFEventId: string;
    conflictType: 'WA_INSIDE_TS' | 'TS_INSIDE_WA' | 'PARTIAL_CHECKOUT_OVERLAP' | 'PARTIAL_CHECKIN_OVERLAP' | 'FULL_LEAVE_OVERLAP' | 'COMPLEX_OVERLAP';
    proposedAction: 'DELETE_WA' | 'DELETE_TS_EVENTS' | 'TRIM_WA_START' | 'TRIM_WA_END' | 'MANUAL_REVIEW';
    proposedActionDetails?: string;
    overlapMinutes: number;
}

export interface DirectResolutionResult {
    succeeded: number;
    failed: number;
    results: Array<{
        employeeId: string;
        waDate: string;
        success: boolean;
        message: string;
    }>;
}

// ============ Parked Timesheet Interfaces ============

export interface ParkedTimesheet {
    ID: string;
    employeeId: string;
    eventDate: string;
    checkType: string;  // 'In' or 'Out'
    checkedTime: string;
    deviceName: string;
    deviceLocation: string;
    parkedReason: string;
    parkedAt: string;
    overlappingWAId: string;
    overlappingWATimeType: string;
    overlappingWATimeTypeName: string;
    overlappingWAStartTime: string;
    overlappingWAEndTime: string;
    parkedWAApprovalStatus: string;  // PENDING, APPROVED, REJECTED
    retryCount: number;
    lastRetryAt: string | null;
    lastRetryBatchId: string | null;
    lastRetryBatchNumber: number | null;
    status: string;  // PARKED, RETRYING, COMPLETED, FAILED
    completedAt: string | null;
    latestSyncItemId: string;
    latestSyncBatchNumber: number;
}

export interface RetryParkedResult {
    success: boolean;
    newBatchId?: string;
    batchNumber?: number;
    message: string;
}

export interface RetryAllParkedResult {
    success: boolean;
    retriedCount: number;
    newBatchId?: string;
    batchNumber?: number;
    message: string;
}

// ============ Cutoff Processing Interfaces ============

export interface CutoffSettings {
    cutoffDay: number;
}

export interface CutoffPreviewItem {
    ID: string;
    employeeId: string;
    eventDate: string;
    checkType: string;
    checkedTime: string;
    overlappingWAId: string;
    overlappingWATimeType: string;
    overlappingWATimeTypeName: string;
    parkedWAApprovalStatus: string;
    parkedAt: string;
}

export interface CutoffProcessResult {
    success: boolean;
    batchId: string | null;
    batchNumber: number | null;
    totalItems: number;
    message: string;
}

export interface CutoffProgress {
    batchId: string;
    batchNumber: number;
    status: string;
    totalItems: number;
    itemsProcessed: number;
    itemsSucceeded: number;
    itemsFailed: number;
    itemsSkipped: number;
    startedAt: string;
    completedAt: string | null;
    processedForMonth: string;
    errorMessage: string | null;
}

export interface CutoffItemDetail {
    itemId: string;
    employeeId: string;
    eventDate: string;
    checkType: string;
    checkedTime: string;
    overlappingWAId: string;
    overlappingWATimeType: string;
    status: string;
    waCancelledAt: string | null;
    waCancelCPIStatus: number | null;
    waCancelCPIResponse: string | null;
    tsPostedAt: string | null;
    tsPostCPIStatus: number | null;
    tsPostCPIResponse: string | null;
    sfTimeEventUUID: string | null;
    errorMessage: string | null;
    errorStage: string | null;
}

export interface CutoffBatchDetails extends CutoffProgress {
    items: CutoffItemDetail[];
}

export interface CutoffHistoryItem {
    batchId: string;
    batchNumber: number;
    status: string;
    processedForMonth: string;
    totalItems: number;
    itemsProcessed: number;
    itemsSucceeded: number;
    itemsFailed: number;
    itemsSkipped: number;
    startedAt: string;
    completedAt: string | null;
}
