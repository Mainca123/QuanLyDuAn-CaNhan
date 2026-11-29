import 'package:intl/intl.dart';

typedef JsonMap = Map<String, dynamic>;

JsonMap asJsonMap(dynamic value) => value is Map<String, dynamic>
    ? value
    : value is Map
        ? value.map((key, item) => MapEntry(key.toString(), item))
        : <String, dynamic>{};

List<dynamic> asJsonList(dynamic value) => value is List ? value : const [];

String stringValue(dynamic value, [String fallback = '']) =>
    value == null ? fallback : value.toString();

double doubleValue(dynamic value) => value is num
    ? value.toDouble()
    : double.tryParse(value?.toString() ?? '') ?? 0;

int intValue(dynamic value) => value is num
    ? value.toInt()
    : int.tryParse(value?.toString() ?? '') ?? 0;

bool boolValue(dynamic value) => value == true;

class AuthUser {
  const AuthUser({
    required this.id,
    required this.username,
    required this.name,
    required this.phone,
    required this.role,
  });

  final String id;
  final String username;
  final String name;
  final String phone;
  final String role;

  factory AuthUser.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return AuthUser(
      id: stringValue(data['id']),
      username: stringValue(data['username']),
      name: stringValue(data['name']),
      phone: stringValue(data['phone']),
      role: stringValue(data['role']),
    );
  }
}

class Project {
  const Project({
    required this.id,
    required this.ownerId,
    required this.name,
    required this.place,
    required this.budget,
    required this.startDate,
    required this.endDate,
    required this.settled,
    required this.settledAt,
    required this.workerIds,
  });

  final String id;
  final String ownerId;
  final String name;
  final String place;
  final int budget;
  final String startDate;
  final String endDate;
  final bool settled;
  final String settledAt;
  final List<String> workerIds;

  factory Project.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return Project(
      id: stringValue(data['id']),
      ownerId: stringValue(data['ownerId']),
      name: stringValue(data['name'], 'Công trình'),
      place: stringValue(data['place']),
      budget: intValue(data['budget']),
      startDate: stringValue(data['startDate']),
      endDate: stringValue(data['endDate']),
      settled: boolValue(data['settled']),
      settledAt: stringValue(data['settledAt']),
      workerIds: asJsonList(data['workerIds']).map((e) => e.toString()).toList(),
    );
  }
}

class Worker {
  const Worker({
    required this.id,
    required this.ownerId,
    required this.name,
    required this.role,
    required this.phone,
    required this.avatarUrl,
    required this.projectIds,
  });

  final String id;
  final String ownerId;
  final String name;
  final String role;
  final String phone;
  final String avatarUrl;
  final List<String> projectIds;

  factory Worker.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return Worker(
      id: stringValue(data['id']),
      ownerId: stringValue(data['ownerId']),
      name: stringValue(data['name'], 'Nhân công'),
      role: stringValue(data['role']),
      phone: stringValue(data['phone']),
      avatarUrl: stringValue(data['avatarUrl']),
      projectIds: asJsonList(data['projectIds']).map((e) => e.toString()).toList(),
    );
  }
}

class AttendanceRecord {
  const AttendanceRecord({
    required this.id,
    required this.ownerId,
    required this.projectId,
    required this.workerId,
    required this.workDate,
    required this.units,
    required this.note,
    required this.createdBy,
  });

  final String id;
  final String ownerId;
  final String projectId;
  final String workerId;
  final String workDate;
  final double units;
  final String note;
  final String createdBy;

  factory AttendanceRecord.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return AttendanceRecord(
      id: stringValue(data['id']),
      ownerId: stringValue(data['ownerId']),
      projectId: stringValue(data['projectId']),
      workerId: stringValue(data['workerId']),
      workDate: stringValue(data['workDate']),
      units: doubleValue(data['units']),
      note: stringValue(data['note']),
      createdBy: stringValue(data['createdBy']),
    );
  }
}

class LedgerEntry {
  const LedgerEntry({
    required this.id,
    required this.ownerId,
    required this.projectId,
    required this.type,
    required this.title,
    required this.amount,
    required this.entryDate,
    required this.categoryId,
    required this.workerId,
    required this.paidAt,
    required this.receiptUrl,
    required this.note,
    required this.createdBy,
  });

  final String id;
  final String ownerId;
  final String projectId;
  final String type;
  final String title;
  final int amount;
  final String entryDate;
  final String? categoryId;
  final String? workerId;
  final String paidAt;
  final String receiptUrl;
  final String note;
  final String createdBy;

  factory LedgerEntry.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return LedgerEntry(
      id: stringValue(data['id']),
      ownerId: stringValue(data['ownerId']),
      projectId: stringValue(data['projectId']),
      type: stringValue(data['type']),
      title: stringValue(data['title']),
      amount: intValue(data['amount']),
      entryDate: stringValue(data['entryDate']),
      categoryId: data['categoryId']?.toString(),
      workerId: data['workerId']?.toString(),
      paidAt: stringValue(data['paidAt']),
      receiptUrl: stringValue(data['receiptUrl']),
      note: stringValue(data['note']),
      createdBy: stringValue(data['createdBy']),
    );
  }
}

class ExpenseCategory {
  const ExpenseCategory({required this.id, required this.ownerId, required this.name});

  final String id;
  final String ownerId;
  final String name;

  factory ExpenseCategory.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return ExpenseCategory(
      id: stringValue(data['id']),
      ownerId: stringValue(data['ownerId']),
      name: stringValue(data['name'], 'Khác'),
    );
  }
}

class ProjectStats {
  const ProjectStats({
    required this.budget,
    required this.expenses,
    required this.advances,
    required this.reimbursed,
    required this.pending,
    this.laborCost = 0,
    this.laborRemaining = 0,
    required this.spent,
    required this.balance,
    required this.available,
    required this.units,
    required this.people,
  });

  final int budget;
  final int expenses;
  final int advances;
  final int reimbursed;
  final int pending;
  final int laborCost;
  final int laborRemaining;
  final int spent;
  final int balance;
  final int available;
  final double units;
  final int people;

  factory ProjectStats.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return ProjectStats(
      budget: intValue(data['budget']),
      expenses: intValue(data['expenses']),
      advances: intValue(data['advances']),
      reimbursed: intValue(data['reimbursed']),
      pending: intValue(data['pending']),
      laborCost: intValue(data['laborCost']),
      laborRemaining: intValue(data['laborRemaining']),
      spent: intValue(data['spent']),
      balance: intValue(data['balance']),
      available: intValue(data['available']),
      units: doubleValue(data['units']),
      people: intValue(data['people']),
    );
  }
}

class ProjectSummary {
  const ProjectSummary({required this.project, required this.stats, required this.entries, required this.shifts});

  final Project project;
  final ProjectStats stats;
  final List<LedgerEntry> entries;
  final List<AttendanceRecord> shifts;

  factory ProjectSummary.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return ProjectSummary(
      project: Project.fromJson(data['project']),
      stats: ProjectStats.fromJson(data['stats']),
      entries: asJsonList(data['entries']).map(LedgerEntry.fromJson).toList(),
      shifts: asJsonList(data['shifts']).map(AttendanceRecord.fromJson).toList(),
    );
  }
}

class WorkerProjectSummary {
  const WorkerProjectSummary({
    required this.id,
    required this.name,
    required this.settled,
    required this.settledAt,
    required this.units,
    this.dailyRate = 0,
  });

  final String id;
  final String name;
  final bool settled;
  final String settledAt;
  final double units;
  final int dailyRate;

  factory WorkerProjectSummary.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return WorkerProjectSummary(
      id: stringValue(data['id']),
      name: stringValue(data['name']),
      settled: boolValue(data['settled']),
      settledAt: stringValue(data['settledAt']),
      units: doubleValue(data['units']),
      dailyRate: intValue(data['dailyRate']),
    );
  }
}

class WorkerDetail {
  const WorkerDetail({required this.worker, required this.projects, required this.shifts});

  final Worker worker;
  final List<WorkerProjectSummary> projects;
  final List<AttendanceRecord> shifts;

  factory WorkerDetail.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return WorkerDetail(
      worker: Worker.fromJson(data['worker']),
      projects: asJsonList(data['projects']).map(WorkerProjectSummary.fromJson).toList(),
      shifts: asJsonList(data['shifts']).map(AttendanceRecord.fromJson).toList(),
    );
  }
}

class SettlementRow {
  const SettlementRow({
    required this.worker,
    required this.units,
    required this.advances,
    required this.unpaidOutlays,
    required this.dailyRate,
    required this.wage,
    required this.net,
    required this.salaryPaid,
    required this.salaryPaidAt,
  });

  final Worker worker;
  final double units;
  final int advances;
  final int unpaidOutlays;
  final int dailyRate;
  final int wage;
  final int net;
  final bool salaryPaid;
  final String salaryPaidAt;

  factory SettlementRow.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return SettlementRow(
      worker: Worker.fromJson(data['worker']),
      units: doubleValue(data['units']),
      advances: intValue(data['advances']),
      unpaidOutlays: intValue(data['unpaidOutlays']),
      dailyRate: intValue(data['dailyRate']),
      wage: intValue(data['wage']),
      net: intValue(data['net']),
      salaryPaid: boolValue(data['salaryPaid']),
      salaryPaidAt: stringValue(data['salaryPaidAt']),
    );
  }
}

class SettlementData {
  const SettlementData({required this.project, required this.rows});

  final Project project;
  final List<SettlementRow> rows;

  factory SettlementData.fromJson(dynamic json) {
    final data = asJsonMap(json);
    return SettlementData(
      project: Project.fromJson(data['project']),
      rows: asJsonList(data['rows']).map(SettlementRow.fromJson).toList(),
    );
  }
}

String formatMoney(num value) => NumberFormat.decimalPattern('vi_VN').format(value.round());

String formatDate(String value) {
  final date = DateTime.tryParse(value);
  if (date == null) return value.isEmpty ? '—' : value;
  return DateFormat('dd/MM/yyyy').format(date);
}

String dayKey(DateTime date) =>
    '${date.year.toString().padLeft(4, '0')}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';

String formatUnits(double units) => units == units.roundToDouble()
    ? units.toInt().toString()
    : units.toStringAsFixed(1);
