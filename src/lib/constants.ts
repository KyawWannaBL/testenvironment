// ============================================================
// BRITIUM EXPRESS — Constants & Master Data
// ============================================================

export const BRAND = {
  name: "BRITIUM EXPRESS",
  company: "Britium Ventures Co., Ltd.",
  address: "No.277, East Dagon, Yangon, Myanmar",
  phone: "+95-9-897447711",
  web: "www.britiumventures.com",
};

// ── Process Statuses ────────────────────────────────────────
export const PROCESS_STATUSES = [
  // PICKUP
  { code: "PICKUP_REQUESTED",     label: "Pickup Requested",        group: "Pickup",     type: "PICKUP",    final: false, color: "blue" },
  { code: "PICKUP_ASSIGNED",      label: "Pickup Assigned",         group: "Pickup",     type: "PICKUP",    final: false, color: "blue" },
  { code: "RIDER_EN_ROUTE_PICKUP",label: "Rider En Route",          group: "Pickup",     type: "PICKUP",    final: false, color: "blue" },
  { code: "ARRIVED_AT_PICKUP",    label: "Arrived at Pickup",       group: "Pickup",     type: "PICKUP",    final: false, color: "blue" },
  { code: "PICKUP_COMPLETED",     label: "Pickup Completed",        group: "Pickup",     type: "PICKUP",    final: false, color: "green" },
  { code: "PICKUP_FAILED",        label: "Pickup Failed",           group: "Exception",  type: "PICKUP",    final: false, color: "red" },
  { code: "PICKUP_RESCHEDULED",   label: "Pickup Rescheduled",      group: "Exception",  type: "PICKUP",    final: false, color: "amber" },
  { code: "PICKUP_CANCELLED",     label: "Pickup Cancelled",        group: "Exception",  type: "PICKUP",    final: true,  color: "red" },
  // WAREHOUSE
  { code: "RECEIVED_AT_ORIGIN",   label: "Received at Origin",      group: "Warehouse",  type: "WAREHOUSE", final: false, color: "purple" },
  { code: "SORTING",              label: "Sorting",                  group: "Warehouse",  type: "WAREHOUSE", final: false, color: "purple" },
  { code: "READY_FOR_DISPATCH",   label: "Ready for Dispatch",      group: "Warehouse",  type: "WAREHOUSE", final: false, color: "purple" },
  { code: "IN_TRANSIT_TO_HUB",    label: "In Transit to Hub",       group: "In Transit", type: "WAREHOUSE", final: false, color: "blue" },
  { code: "RECEIVED_AT_DESTINATION","label": "Received at Destination", group: "Warehouse", type: "WAREHOUSE", final: false, color: "purple" },
  { code: "WAREHOUSE_HOLD",       label: "Warehouse Hold",          group: "Exception",  type: "WAREHOUSE", final: false, color: "amber" },
  { code: "DAMAGED",              label: "Damaged",                  group: "Exception",  type: "WAREHOUSE", final: false, color: "red" },
  { code: "LOST",                 label: "Lost",                     group: "Exception",  type: "WAREHOUSE", final: true,  color: "red" },
  // DELIVERY
  { code: "READY_FOR_DELIVERY",   label: "Ready for Delivery",      group: "Delivery",   type: "DELIVERY",  final: false, color: "cyan" },
  { code: "DELIVERY_ASSIGNED",    label: "Delivery Assigned",       group: "Delivery",   type: "DELIVERY",  final: false, color: "cyan" },
  { code: "OUT_FOR_DELIVERY",     label: "Out for Delivery",        group: "Delivery",   type: "DELIVERY",  final: false, color: "cyan" },
  { code: "DELIVERY_ATTEMPTED",   label: "Delivery Attempted",      group: "Exception",  type: "DELIVERY",  final: false, color: "amber" },
  { code: "DELIVERED",            label: "Delivered",                group: "Delivery",   type: "DELIVERY",  final: true,  color: "green" },
  { code: "DELIVERY_FAILED",      label: "Delivery Failed",         group: "Exception",  type: "DELIVERY",  final: false, color: "red" },
  { code: "DELIVERY_RESCHEDULED", label: "Delivery Rescheduled",    group: "Exception",  type: "DELIVERY",  final: false, color: "amber" },
  // RETURN
  { code: "RTO_INITIATED",        label: "RTO Initiated",           group: "Return",     type: "RETURN",    final: false, color: "orange" },
  { code: "RETURNED_TO_SENDER",   label: "Returned to Sender",      group: "Return",     type: "RETURN",    final: true,  color: "orange" },
];

// ── Exception Codes ─────────────────────────────────────────
export const PICKUP_EXCEPTIONS = [
  { code: "CUSTOMER_NOT_AVAILABLE", label: "Customer Not Available",  status: "PICKUP_FAILED",               action: "RESCHEDULE_PICKUP",   severity: "Low",    photo: false, callLog: true,  remark: true  },
  { code: "MERCHANT_CLOSED",        label: "Merchant Closed",          status: "PICKUP_FAILED",               action: "RESCHEDULE_PICKUP",   severity: "Low",    photo: false, callLog: true,  remark: true  },
  { code: "PARCEL_NOT_READY",       label: "Parcel Not Ready",         status: "PICKUP_FAILED",               action: "RESCHEDULE_PICKUP",   severity: "Low",    photo: false, callLog: false, remark: true  },
  { code: "WRONG_PICKUP_ADDRESS",   label: "Wrong Pickup Address",     status: "ADDRESS_CORRECTION_REQUIRED", action: "CS_ADDRESS_REVIEW",   severity: "Medium", photo: true,  callLog: false, remark: true  },
  { code: "PAYMENT_ISSUE",          label: "Payment Issue",            status: "PICKUP_ON_HOLD",              action: "FINANCE_REVIEW",      severity: "High",   photo: false, callLog: true,  remark: true  },
  { code: "OVERSIZED_PARCEL",       label: "Oversized Parcel",         status: "SPECIAL_HANDLING_REQUIRED",   action: "REASSIGN_VEHICLE",    severity: "Medium", photo: true,  callLog: false, remark: true  },
  { code: "RESTRICTED_ITEM",        label: "Restricted Item",          status: "PICKUP_REJECTED",             action: "COMPLIANCE_REVIEW",   severity: "High",   photo: true,  callLog: false, remark: true  },
  { code: "DUPLICATE_REQUEST",      label: "Duplicate Request",        status: "PICKUP_CANCELLED",            action: "CANCEL_DUPLICATE",    severity: "Low",    photo: false, callLog: false, remark: true  },
];

export const WAREHOUSE_EXCEPTIONS = [
  { code: "WAYBILL_MISMATCH",           label: "Waybill Mismatch",           status: "WAREHOUSE_HOLD",  hold: true,  team: "Operations",       action: "DATA_CORRECTION"         },
  { code: "WEIGHT_MISMATCH",            label: "Weight Mismatch",            status: "QC_FAILED",       hold: true,  team: "QC",               action: "RECALCULATE_TARIFF"       },
  { code: "DAMAGED_PARCEL",             label: "Damaged Parcel",             status: "DAMAGED",         hold: true,  team: "Operations",       action: "DAMAGE_REVIEW"            },
  { code: "MISSING_INVOICE",            label: "Missing Invoice",            status: "DOCUMENT_REQUIRED",hold: true, team: "Finance",          action: "REQUEST_DOCUMENT"         },
  { code: "UNIDENTIFIED_PARCEL",        label: "Unidentified Parcel",        status: "WAREHOUSE_HOLD",  hold: true,  team: "Operations",       action: "MANUAL_INVESTIGATION"     },
  { code: "WRONG_DESTINATION",          label: "Wrong Destination",          status: "MISROUTED",       hold: true,  team: "Dispatch",         action: "REROUTE"                  },
  { code: "DUPLICATE_SCAN",             label: "Duplicate Scan",             status: "SCAN_WARNING",    hold: false, team: "Operations",       action: "IGNORE_OR_REVIEW"         },
  { code: "RESTRICTED_ITEM",            label: "Restricted Item",            status: "WAREHOUSE_HOLD",  hold: true,  team: "Compliance",       action: "COMPLIANCE_REVIEW"        },
  { code: "HOLD_BY_FINANCE",            label: "Hold by Finance",            status: "FINANCE_HOLD",    hold: true,  team: "Finance",          action: "FINANCE_RELEASE_REQUIRED" },
  { code: "HOLD_BY_CUSTOMER_SERVICE",   label: "Hold by Customer Service",   status: "CS_HOLD",         hold: true,  team: "Customer Service", action: "CS_RELEASE_REQUIRED"      },
];

export const DELIVERY_EXCEPTIONS = [
  { code: "CUSTOMER_NOT_AVAILABLE",       label: "Customer Not Available",      status: "DELIVERY_ATTEMPTED",  action: "RESCHEDULE_DELIVERY",      maxAttempt: "Attempt 3 → CS/RTO" },
  { code: "CUSTOMER_REFUSED",             label: "Customer Refused",            status: "CUSTOMER_REFUSED",    action: "CS_REVIEW_OR_RTO",         maxAttempt: "Immediate CS Review" },
  { code: "WRONG_ADDRESS",                label: "Wrong Address",               status: "ADDRESS_ISSUE",       action: "CS_ADDRESS_REVIEW",        maxAttempt: "Hold until resolved" },
  { code: "PHONE_UNREACHABLE",            label: "Phone Unreachable",           status: "DELIVERY_ATTEMPTED",  action: "RETRY_OR_CS_FOLLOWUP",     maxAttempt: "Attempt 3 → CS/RTO" },
  { code: "COD_NOT_READY",                label: "COD Not Ready",               status: "DELIVERY_RESCHEDULED",action: "RESCHEDULE_DELIVERY",      maxAttempt: "3 attempts max"      },
  { code: "CUSTOMER_REQUESTED_RESCHEDULE",label: "Customer Requested Reschedule",status:"DELIVERY_RESCHEDULED",action: "SET_NEXT_ATTEMPT_DATE",    maxAttempt: "N/A"                 },
  { code: "NO_ACCESS_TO_BUILDING",        label: "No Access to Building",       status: "DELIVERY_ATTEMPTED",  action: "CUSTOMER_ACCESS_REQUIRED", maxAttempt: "Attempt 3 → CS/RTO" },
  { code: "PARCEL_DAMAGED",               label: "Parcel Damaged",              status: "DAMAGED",             action: "DAMAGE_REVIEW",            maxAttempt: "Immediate hold"      },
  { code: "WEATHER_TRAFFIC_ISSUE",        label: "Weather / Traffic Issue",     status: "DELIVERY_DELAY",      action: "AUTO_RESCHEDULE",          maxAttempt: "Auto-reschedule"     },
  { code: "RTO_REQUESTED",                label: "RTO Requested",               status: "RTO_INITIATED",       action: "INITIATE_RTO",             maxAttempt: "N/A"                 },
];

// ── RBAC Roles ──────────────────────────────────────────────
export const ROLES = [
  { id: 1,  code: "SUPER_ADMIN",         label: "Super Admin",             dept: "IT",             permissions: 58 },
  { id: 2,  code: "OPERATIONS_MANAGER",  label: "Operations Manager",      dept: "Operations",     permissions: 42 },
  { id: 3,  code: "DISPATCH_SUPERVISOR", label: "Dispatch Supervisor",     dept: "Operations",     permissions: 35 },
  { id: 4,  code: "DISPATCHER",          label: "Dispatcher",              dept: "Operations",     permissions: 28 },
  { id: 5,  code: "CS_MANAGER",          label: "CS Manager",              dept: "Customer Service",permissions: 32 },
  { id: 6,  code: "CS_AGENT",            label: "CS Agent",                dept: "Customer Service",permissions: 20 },
  { id: 7,  code: "WAREHOUSE_MANAGER",   label: "Warehouse Manager",       dept: "Warehouse",      permissions: 38 },
  { id: 8,  code: "WAREHOUSE_STAFF",     label: "Warehouse Staff",         dept: "Warehouse",      permissions: 18 },
  { id: 9,  code: "FINANCE_MANAGER",     label: "Finance Manager",         dept: "Finance",        permissions: 30 },
  { id: 10, code: "FINANCE_STAFF",       label: "Finance Staff",           dept: "Finance",        permissions: 15 },
  { id: 11, code: "RIDER",               label: "Rider",                   dept: "Field",          permissions: 12 },
  { id: 12, code: "DRIVER",              label: "Driver",                  dept: "Field",          permissions: 12 },
  { id: 13, code: "HELPER",              label: "Helper",                  dept: "Field",          permissions: 8  },
  { id: 14, code: "MERCHANT",            label: "Merchant",                dept: "External",       permissions: 10 },
];

// ── Commission Rates ─────────────────────────────────────────
export const COMMISSION = {
  PICKUP:   { rider: 150, driver: 75, helper: 75 },
  DELIVERY: { rider: 300, driver: 150, helper: 150 },
};

// ── Dropdown Values ──────────────────────────────────────────
export const VEHICLE_TYPES = ["Motorcycle", "Van", "Mini Truck", "Box Truck", "HWY Van"];
export const ZONE_LIST     = ["Dagon", "East Dagon", "North Dagon", "South Dagon", "Dagon Seikkan", "Thaketa", "Mingaladon", "Hlaing", "Tamwe", "Yankin", "Ahlone", "Kamayut", "Mayangone", "Insein", "Hlegu", "Aung Mingalar HWY", "Dagon Thiri HWY"];
export const DEPARTMENTS   = ["Operations", "Customer Service", "Finance", "Warehouse", "Dispatch", "IT", "HR", "Marketing"];
export const BUSINESS_TYPES= ["Online Shop", "Retail Store", "F&B", "Fashion", "Electronics", "Pharmacy", "Cosmetics", "General Merchandise"];
export const EMPLOYMENT_TYPES = ["Permanent", "Contract", "Part-time"];
export const FLEET_STATUSES   = ["Available", "Assigned", "Maintenance", "Inactive"];
export const RECORD_STATUSES  = ["Active", "Inactive", "Suspended"];
export const SEVERITY_LEVELS  = ["Low", "Medium", "High", "Critical"];
