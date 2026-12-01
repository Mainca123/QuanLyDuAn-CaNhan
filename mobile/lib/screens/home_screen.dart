import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../widgets/common.dart';
import 'attendance_screen.dart';
import 'finance_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, required this.state, required this.onNavigate});
  final AppState state;
  final ValueChanged<int> onNavigate;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  ProjectSummary? _summary;
  SettlementData? _settlement;
  bool _loading = false;
  String? _error;
  bool _ratesConfigured = false;
  String? _loadedProjectId;
  int _seenRevision = -1;

  @override
  void initState() {
    super.initState();
    widget.state.addListener(_onStateChanged);
    _onStateChanged();
  }

  @override
  void dispose() {
    widget.state.removeListener(_onStateChanged);
    super.dispose();
  }

  void _onStateChanged() {
    final id = widget.state.selectedProject?.id;
    if (id != _loadedProjectId || _seenRevision != widget.state.dataRevision) {
      _loadedProjectId = id;
      _seenRevision = widget.state.dataRevision;
      _load();
    }
  }

  Future<void> _load() async {
    final project = widget.state.selectedProject;
    if (project == null) {
      if (mounted) {
        setState(() {
          _summary = null;
          _settlement = null;
          _loading = false;
        });
      }
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final values = await Future.wait<Object>([
        widget.state.api.getProjectSummary(project.id),
        widget.state.api.getSettlement(project.id),
      ]);
      if (!mounted || widget.state.selectedProject?.id != project.id) return;
      final settlement = values[1] as SettlementData;
      setState(() {
        _summary = values[0] as ProjectSummary;
        _settlement = settlement;
        _ratesConfigured = settlement.rows.isNotEmpty && settlement.rows.every((row) => row.dailyRate > 0);
        _loading = false;
      });
    } on ApiException catch (error) {
      if (mounted) {
        setState(() {
          _error = error.message;
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _error = 'Không thể tải dữ liệu công trình.';
          _loading = false;
        });
      }
    }
  }

  Future<void> _openCreateProject() async {
    final nameCtrl = TextEditingController();
    final placeCtrl = TextEditingController();
    final budgetCtrl = TextEditingController();
    final now = DateTime.now();
    DateTime startDate = now;
    DateTime? endDate;
    final errors = <String, String>{};

    final created = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (sheetCtx) => StatefulBuilder(
        builder: (ctx, setSheetState) => SafeArea(
          child: Padding(
            padding: EdgeInsets.fromLTRB(16, 0, 16, 20 + MediaQuery.viewInsetsOf(ctx).bottom),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Tạo dự án mới', style: TextStyle(color: ink, fontSize: 19, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 12),
                  TextField(
                    controller: nameCtrl,
                    textCapitalization: TextCapitalization.sentences,
                    onChanged: (_) {
                      if (errors.containsKey('name')) setSheetState(() => errors.remove('name'));
                    },
                    decoration: InputDecoration(labelText: 'Tên công trình *', errorText: errors['name']),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: placeCtrl,
                    onChanged: (_) {
                      if (errors.containsKey('place')) setSheetState(() => errors.remove('place'));
                    },
                    decoration: InputDecoration(labelText: 'Địa điểm thi công *', errorText: errors['place']),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: budgetCtrl,
                    keyboardType: TextInputType.number,
                    inputFormatters: const [ThousandsSeparatorInputFormatter()],
                    onChanged: (_) {
                      if (errors.containsKey('budget')) setSheetState(() => errors.remove('budget'));
                    },
                    decoration: InputDecoration(
                      labelText: 'Ngân sách dự kiến (đ) *',
                      hintText: '500.000.000',
                      suffixText: 'đ',
                      errorText: errors['budget'],
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: InkWell(
                          onTap: () async {
                            final picked = await pickVietnameseDate(
                              context: ctx,
                              initialDate: startDate,
                              firstDate: DateTime(now.year - 3),
                              lastDate: DateTime(now.year + 5),
                              helpText: 'Chọn ngày bắt đầu',
                            );
                            if (picked != null) setSheetState(() => startDate = picked);
                          },
                          borderRadius: BorderRadius.circular(9),
                          child: InputDecorator(
                            decoration: const InputDecoration(labelText: 'Ngày bắt đầu *', isDense: true),
                            child: Text(formatDate(dayKey(startDate)), style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13.5)),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: InkWell(
                          onTap: () async {
                            final picked = await pickVietnameseDate(
                              context: ctx,
                              initialDate: endDate ?? startDate,
                              firstDate: DateTime(now.year - 3),
                              lastDate: DateTime(now.year + 5),
                              helpText: 'Chọn ngày kết thúc',
                            );
                            if (picked != null) {
                              setSheetState(() {
                                endDate = picked;
                                errors.remove('endDate');
                              });
                            }
                          },
                          borderRadius: BorderRadius.circular(9),
                          child: InputDecorator(
                            decoration: InputDecoration(labelText: 'Ngày kết thúc *', isDense: true, errorText: errors['endDate']),
                            child: Text(
                              endDate == null ? ' ' : formatDate(dayKey(endDate!)),
                              style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13.5),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () async {
                        final budget = int.tryParse(budgetCtrl.text.replaceAll(RegExp(r'[^0-9]'), '')) ?? 0;
                        final nextErr = <String, String>{};
                        if (nameCtrl.text.trim().isEmpty) nextErr['name'] = 'Không được bỏ trống';
                        if (placeCtrl.text.trim().isEmpty) nextErr['place'] = 'Không được bỏ trống';
                        if (budget <= 0) nextErr['budget'] = 'Không được bỏ trống';
                        if (endDate == null) nextErr['endDate'] = 'Không được bỏ trống';
                        if (nextErr.isNotEmpty) {
                          setSheetState(() {
                            errors
                              ..clear()
                              ..addAll(nextErr);
                          });
                          return;
                        }
                        try {
                          final proj = await widget.state.api.createProject(
                            name: nameCtrl.text.trim(),
                            place: placeCtrl.text.trim(),
                            budget: budget,
                            startDate: dayKey(startDate),
                            endDate: dayKey(endDate!),
                          );
                          await widget.state.refreshProjects();
                          widget.state.selectProject(proj.id);
                          widget.state.dataChanged();
                          if (sheetCtx.mounted) Navigator.pop(sheetCtx, true);
                        } on ApiException catch (e) {
                          if (mounted) _snack(e.message);
                        }
                      },
                      child: const Text('Tạo dự án'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    nameCtrl.dispose();
    placeCtrl.dispose();
    budgetCtrl.dispose();
    if (created == true && mounted) _snack('Đã tạo dự án mới.');
  }

  Future<void> _openAddWorkers(Project project) async {
    try {
      final allWorkers = await widget.state.api.getWorkers();
      if (!mounted) return;
      final available = allWorkers.where((worker) => !project.workerIds.contains(worker.id)).toList();
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        showDragHandle: true,
        backgroundColor: Colors.white,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
        builder: (sheetContext) => _AddWorkersSheet(
          state: widget.state,
          project: project,
          available: available,
          onDone: () async {
            await widget.state.refreshProjects();
            widget.state.dataChanged();
            if (sheetContext.mounted) Navigator.pop(sheetContext);
          },
        ),
      );
    } on ApiException catch (error) {
      if (mounted) _snack(error.message);
    }
  }

  Future<void> _openSettlement(Project project, {bool startAtFinalStep = false}) async {
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (context) => _SettlementSheet(
        api: widget.state.api,
        project: project,
        settlement: _settlement,
        startAtFinalStep: startAtFinalStep,
      ),
    );
    if (result == true) {
      await widget.state.refreshProjects();
      widget.state.dataChanged();
    }
  }

  Future<void> _togglePaid(Project project, SettlementRow row) async {
    try {
      await widget.state.api.updatePayroll(project.id, row.worker.id, !row.salaryPaid);
      await _load();
    } on ApiException catch (error) {
      _snack(error.message);
    }
  }

  Future<void> _openQuickAttendance(Project project) async {
    if (project.settled) return;
    try {
      final workers = await widget.state.api.getWorkers(projectId: project.id);
      if (!mounted) return;
      final today = DateTime.now();
      final saved = await showModalBottomSheet<bool>(
        context: context,
        isScrollControlled: true,
        showDragHandle: true,
        backgroundColor: Colors.white,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
        builder: (context) => AttendanceEntrySheet(
          api: widget.state.api,
          project: project,
          workers: workers,
          existing: _summary?.shifts.where((shift) => shift.workDate == dayKey(today)).toList() ?? const [],
          date: today,
        ),
      );
      if (saved == true) {
        widget.state.dataChanged();
        if (mounted) _snack('Đã lưu bảng chấm công.');
      }
    } on ApiException catch (error) {
      if (mounted) _snack(error.message);
    }
  }

  Future<void> _openQuickFinanceEntry(Project project, String type) async {
    if (project.settled) return;
    try {
      final values = await Future.wait<Object>([
        widget.state.api.getCategories(),
        widget.state.api.getWorkers(projectId: project.id),
      ]);
      if (!mounted) return;
      final categories = values[0] as List<ExpenseCategory>;
      final workers = values[1] as List<Worker>;
      final saved = await showModalBottomSheet<bool>(
        context: context,
        isScrollControlled: true,
        showDragHandle: true,
        backgroundColor: Colors.white,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
        builder: (context) => FinanceEntrySheet(
          api: widget.state.api,
          project: project,
          type: type,
          categories: categories,
          workers: workers,
        ),
      );
      if (saved == true) {
        widget.state.dataChanged();
        if (mounted) _snack('Đã lưu giao dịch.');
      }
    } on ApiException catch (error) {
      if (mounted) _snack(error.message);
    }
  }

  void _snack(String message) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message), behavior: SnackBarBehavior.floating));
  }

  @override
  Widget build(BuildContext context) {
    final project = widget.state.selectedProject;
    final summary = _summary;
    final stats = summary?.stats;

    return RefreshIndicator(
      onRefresh: _load,
      color: green,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  'Tổng quan công trình',
                  style: TextStyle(color: ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.5),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton.icon(
                onPressed: _openCreateProject,
                style: FilledButton.styleFrom(
                  minimumSize: const Size(0, 40),
                  padding: const EdgeInsets.symmetric(horizontal: 11),
                  textStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                ),
                icon: const Icon(Icons.add_rounded, size: 17),
                label: const Text('Tạo dự án'),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (project == null) ...[
            if (widget.state.projects.isNotEmpty)
              SelectProjectPrompt(state: widget.state)
            else
              const EmptyPanel(
                title: 'Chưa có công trình',
                message: 'Bấm "Tạo dự án" ở góc trên để bắt đầu quản lý công trình.',
                icon: Icons.domain_disabled_outlined,
              ),
          ] else ...[
            ProjectBanner(state: widget.state, project: project),
            StartEarlyBanner(project: project, state: widget.state),
            if (_error != null) ...[
              const SizedBox(height: 12),
              ErrorNotice(message: _error!, onRetry: _load),
            ],
            if (!project.settled) ...[
              const SizedBox(height: 12),
              // Exact Web .quick-bar 2x2 grid — opens modals directly without switching tabs
              Row(
                children: [
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: () => _openQuickAttendance(project),
                      icon: const Icon(Icons.check_rounded, size: 17),
                      label: const Text('Chấm công ngay', maxLines: 1, overflow: TextOverflow.ellipsis),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _openQuickFinanceEntry(project, 'EXPENSE'),
                      icon: const Icon(Icons.receipt_outlined, size: 17, color: green),
                      label: const Text('Chi trực tiếp', maxLines: 1, overflow: TextOverflow.ellipsis),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _openQuickFinanceEntry(project, 'ADVANCE'),
                      icon: const Icon(Icons.arrow_forward_rounded, size: 17, color: green),
                      label: const Text('Thợ ứng tiền', maxLines: 1, overflow: TextOverflow.ellipsis),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _openQuickFinanceEntry(project, 'OUTLAY'),
                      icon: const Icon(Icons.shopping_bag_outlined, size: 17, color: green),
                      label: const Text('Thợ chi hộ', maxLines: 1, overflow: TextOverflow.ellipsis),
                    ),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 14),
            if (_loading && summary == null)
              const Padding(padding: EdgeInsets.symmetric(vertical: 28), child: Center(child: CircularProgressIndicator(color: green)))
            else if (stats != null) ...[
              // Exact Web 4 KPI metrics: Ngân sách, Đã chi, Còn lại, Tổng ngày công
              KpiGrid(
                items: [
                  KpiCardData(
                    label: 'Ngân sách',
                    value: '${formatMoney(stats.budget)} đ',
                    subtitle: 'Ngân sách dự kiến',
                    icon: Icons.account_balance_wallet_outlined,
                    iconBg: mintBg,
                    iconFg: mintFg,
                  ),
                  KpiCardData(
                    label: 'Đã chi',
                    value: '${formatMoney(stats.spent)} đ',
                    subtitle: 'Gồm ${formatMoney(stats.advances)} đ ứng trước',
                    icon: Icons.receipt_long_outlined,
                    iconBg: amberBg,
                    iconFg: amberFg,
                  ),
                  KpiCardData(
                    label: 'Còn lại',
                    value: '${formatMoney(stats.balance)} đ',
                    subtitle: stats.balance < 0
                        ? 'Đã vượt ngân sách'
                        : '${((stats.balance / math.max(1, stats.budget)) * 100).round()}% ngân sách',
                    icon: Icons.pie_chart_outline_rounded,
                    iconBg: stats.balance < 0 ? redBg : mintBg,
                    iconFg: stats.balance < 0 ? red : mintFg,
                    valueColor: stats.balance < 0 ? red : ink,
                  ),
                  KpiCardData(
                    label: 'Tổng ngày công',
                    value: '${formatUnits(stats.units)} công',
                    subtitle: stats.laborCost > 0
                        ? '≈ ${formatMoney(stats.laborCost)} đ tiền công'
                        : '${stats.people} thợ có công · ${project.workerIds.length} thợ',
                    icon: Icons.schedule_rounded,
                    iconBg: blueBg,
                    iconFg: blueFg,
                  ),
                ],
              ),
              const SizedBox(height: 14),
              // Exact Web Panel: Phân bổ ngân sách (Donut + 4-row legend + balance strip)
              _BudgetDonutPanel(
                stats: stats,
                onViewFinance: () => widget.onNavigate(3),
              ),
              const SizedBox(height: 14),
              // Exact Web Panel: Chấm công tuần này (7-day bar chart)
              _WeeklyAttendancePanel(
                shifts: summary?.shifts ?? const [],
                onViewCalendar: () => widget.onNavigate(2),
              ),
            ] else if (!_loading)
              const EmptyPanel(title: 'Chưa có số liệu', message: 'Kéo xuống để tải lại dữ liệu công trình.'),
            const SizedBox(height: 14),
            // Exact Web Bottom Cards: Nhân công / Trả lương + Quyết toán dự án
            if (project.settled)
              _PayrollPanel(
                settledAt: project.settledAt,
                rows: _settlement?.rows ?? const [],
                onToggle: (row) => _togglePaid(project, row),
              )
            else
              WebPanel(
                title: 'Nhân công trong dự án',
                subtitle: 'Hiện có ${project.workerIds.length} nhân công tham gia dự án ${project.name}.',
                icon: Icons.groups_2_outlined,
                child: SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: () => _openAddWorkers(project),
                    icon: const Icon(Icons.person_add_alt_1_outlined, size: 18, color: green),
                    label: const Text('Thêm thợ vào dự án'),
                  ),
                ),
              ),
            const SizedBox(height: 12),
            WebPanel(
              title: project.settled
                  ? 'Đã quyết toán (${formatDate(project.settledAt)})'
                  : 'Kết thúc & Quyết toán dự án',
              subtitle: 'Nhập lương 1 công cho từng nhân công, hệ thống tự tính tổng lương và bù trừ chi hộ, tiền ứng.',
              icon: Icons.calculate_outlined,
              trailing: !project.settled ? StatusPill.amber(_ratesConfigured ? 'Bước 2/2' : 'Bước 1/2') : null,
              child: SizedBox(
                width: double.infinity,
                child: project.settled
                    ? OutlinedButton.icon(
                        onPressed: () => _openSettlement(project),
                        icon: const Icon(Icons.pie_chart_outline_rounded, size: 18, color: green),
                        label: const Text('Xem / Sửa quyết toán'),
                      )
                    : FilledButton.icon(
                        onPressed: () => _openSettlement(project, startAtFinalStep: _ratesConfigured),
                        icon: const Icon(Icons.pie_chart_outline_rounded, size: 18),
                        label: const Text('Quyết toán dự án'),
                      ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _BudgetDonutPanel extends StatelessWidget {
  const _BudgetDonutPanel({required this.stats, required this.onViewFinance});
  final ProjectStats stats;
  final VoidCallback onViewFinance;

  @override
  Widget build(BuildContext context) {
    final directSpend = stats.expenses + stats.reimbursed;
    final advances = stats.advances;
    final laborNet = math.max(0, stats.laborCost - advances);
    final pending = stats.pending;
    final totalUsed = directSpend + advances + laborNet + pending;
    final remaining = stats.budget - totalUsed;
    int pctOf(int v) => ((v / math.max(1, stats.budget)) * 100).round();

    return WebPanel(
      title: 'Phân bổ ngân sách',
      icon: Icons.pie_chart_outline_rounded,
      trailing: TextButton(
        onPressed: onViewFinance,
        style: TextButton.styleFrom(foregroundColor: green, visualDensity: VisualDensity.compact),
        child: const Text('Xem sổ chi', style: TextStyle(fontWeight: FontWeight.w700)),
      ),
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 4, 12, 14),
            child: Row(
              children: [
                BudgetDonutChart(
                  directSpend: directSpend,
                  advances: advances,
                  laborNet: laborNet,
                  pending: pending,
                  budget: stats.budget,
                  size: 98,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    children: [
                      _LegendLine(color: const Color(0xFF328061), label: 'Chi trực tiếp (${pctOf(directSpend)}%)', value: '${formatMoney(directSpend)} đ'),
                      const SizedBox(height: 6),
                      _LegendLine(color: const Color(0xFFD96B52), label: 'Chi hộ chưa trả (${pctOf(pending)}%)', value: '${formatMoney(pending)} đ'),
                      const SizedBox(height: 6),
                      _LegendLine(color: const Color(0xFFE7B760), label: 'Lương thợ ứng (${pctOf(advances)}%)', value: '${formatMoney(advances)} đ'),
                      const SizedBox(height: 6),
                      _LegendLine(color: const Color(0xFF4F7CAC), label: 'Lương dự kiến (${pctOf(laborNet)}%)', value: '${formatMoney(laborNet)} đ'),
                      const SizedBox(height: 6),
                      _LegendLine(color: const Color(0xFFCDDFD0), label: 'Dự kiến còn lại (${math.max(0, pctOf(remaining))}%)', value: '${formatMoney(remaining)} đ', negative: remaining < 0),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFFF4F8F3),
              border: Border(top: BorderSide(color: line)),
              borderRadius: BorderRadius.vertical(bottom: Radius.circular(15)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Tổng lương dự kiến', style: TextStyle(color: muted, fontSize: 11.5)),
                      const SizedBox(height: 2),
                      Text('${formatMoney(stats.laborCost)} đ', style: const TextStyle(color: ink, fontSize: 13.5, fontWeight: FontWeight.w800)),
                    ],
                  ),
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      const Text('Tổng chi gồm lương & chi hộ', style: TextStyle(color: muted, fontSize: 11.5)),
                      const SizedBox(height: 2),
                      Text(
                        '${formatMoney(totalUsed)} đ',
                        style: TextStyle(color: remaining < 0 ? red : ink, fontSize: 13.5, fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _WeeklyAttendancePanel extends StatelessWidget {
  const _WeeklyAttendancePanel({required this.shifts, required this.onViewCalendar});
  final List<AttendanceRecord> shifts;
  final VoidCallback onViewCalendar;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final todayStr = dayKey(now);
    final monday = now.subtract(Duration(days: (now.weekday + 6) % 7));
    const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

    final days = List.generate(7, (idx) {
      final d = monday.add(Duration(days: idx));
      final key = dayKey(d);
      final units = shifts.where((s) => s.workDate == key).fold<double>(0, (sum, s) => sum + s.units);
      return (date: d, key: key, label: labels[idx], units: units);
    });
    final maxUnits = days.fold<double>(1, (m, d) => d.units > m ? d.units : m);
    final totalWeek = days.fold<double>(0, (sum, d) => sum + d.units);

    return WebPanel(
      title: 'Chấm công tuần này',
      subtitle: '${shortDate(dayKey(monday))} – ${formatDate(dayKey(monday.add(const Duration(days: 6))))}',
      icon: Icons.calendar_today_outlined,
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 2, 12, 10),
            child: Row(
              children: days.map((d) {
                final isToday = d.key == todayStr;
                final barH = d.units > 0 ? 5.0 + (d.units / maxUnits) * 20.0 : 0.0;
                return Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 2),
                    child: InkWell(
                      onTap: onViewCalendar,
                      borderRadius: BorderRadius.circular(8),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 2),
                        decoration: BoxDecoration(
                          color: isToday ? const Color(0xFFEAF4E8) : const Color(0xFFF5F8F4),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: isToday ? const Color(0xFF93BC98) : const Color(0xFFE5ECE5)),
                        ),
                        child: Column(
                          children: [
                            Text(d.label, style: TextStyle(color: isToday ? const Color(0xFF254F38) : muted, fontSize: 11, fontWeight: FontWeight.w700)),
                            const SizedBox(height: 3),
                            Text('${d.date.day}', style: const TextStyle(color: ink, fontSize: 14, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 4),
                            SizedBox(
                              height: 25,
                              child: Align(
                                alignment: Alignment.bottomCenter,
                                child: Container(
                                  width: 14,
                                  height: barH,
                                  decoration: BoxDecoration(
                                    color: isToday ? const Color(0xFF387853) : const Color(0xFF69A582),
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(formatUnits(d.units), style: TextStyle(color: isToday ? const Color(0xFF254F38) : muted, fontSize: 11, fontWeight: FontWeight.w700)),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            decoration: const BoxDecoration(border: Border(top: BorderSide(color: line))),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                RichText(
                  text: TextSpan(
                    style: const TextStyle(color: muted, fontSize: 13),
                    children: [
                      TextSpan(text: '${formatUnits(totalWeek)} công', style: const TextStyle(color: ink, fontWeight: FontWeight.w800)),
                      const TextSpan(text: ' trong tuần'),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: onViewCalendar,
                  style: TextButton.styleFrom(foregroundColor: green, visualDensity: VisualDensity.compact),
                  child: const Text('Xem lịch', style: TextStyle(fontWeight: FontWeight.w700)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _LegendLine extends StatelessWidget {
  const _LegendLine({required this.color, required this.label, required this.value, this.negative = false});
  final Color color;
  final String label;
  final String value;
  final bool negative;

  @override
  Widget build(BuildContext context) => Row(
        children: [
          Container(width: 9, height: 9, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3))),
          const SizedBox(width: 6),
          Expanded(child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 12))),
          const SizedBox(width: 4),
          Text(value, style: TextStyle(color: negative ? red : ink, fontSize: 12.5, fontWeight: FontWeight.w700)),
        ],
      );
}

class _PayrollPanel extends StatelessWidget {
  const _PayrollPanel({required this.settledAt, required this.rows, required this.onToggle});
  final String settledAt;
  final List<SettlementRow> rows;
  final ValueChanged<SettlementRow> onToggle;

  @override
  Widget build(BuildContext context) {
    final unpaid = rows.where((row) => !row.salaryPaid).length;
    return WebPanel(
      title: 'Trả lương nhân công',
      subtitle: settledAt.isEmpty ? 'Bảng lương sau quyết toán' : 'Đã chốt ngày ${formatDate(settledAt)}',
      icon: Icons.payments_outlined,
      trailing: unpaid == 0 ? const StatusPill(label: 'Đã trả đủ') : StatusPill.amber('Còn $unpaid người'),
      padding: const EdgeInsets.only(bottom: 6),
      child: rows.isEmpty
          ? const Padding(
              padding: EdgeInsets.fromLTRB(14, 6, 14, 14),
              child: Text('Chưa có công, tạm ứng hoặc khoản chi hộ cần quyết toán.', style: TextStyle(color: muted, fontSize: 13)),
            )
          : Column(
              children: rows.asMap().entries.map((entry) {
                final idx = entry.key;
                final row = entry.value;
                return Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: const BoxDecoration(border: Border(top: BorderSide(color: line))),
                  child: Row(
                    children: [
                      AvatarBadge(name: row.worker.name, avatarUrl: row.worker.avatarUrl, index: idx, size: 38),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(row.worker.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 14)),
                            const SizedBox(height: 2),
                            Text('${formatUnits(row.units)} công · Thực nhận ${formatMoney(row.net)} đ', style: const TextStyle(color: muted, fontSize: 12)),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      row.salaryPaid
                          ? OutlinedButton(
                              onPressed: () => onToggle(row),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: green,
                                side: const BorderSide(color: Color(0xFFBFD8C6)),
                                backgroundColor: mint,
                                minimumSize: const Size(0, 34),
                                padding: const EdgeInsets.symmetric(horizontal: 10),
                                textStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                              ),
                              child: const Text('Đã trả'),
                            )
                          : FilledButton(
                              onPressed: () => onToggle(row),
                              style: FilledButton.styleFrom(
                                backgroundColor: green,
                                minimumSize: const Size(0, 34),
                                padding: const EdgeInsets.symmetric(horizontal: 10),
                                textStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                              ),
                              child: const Text('Trả lương'),
                            ),
                    ],
                  ),
                );
              }).toList(),
            ),
    );
  }
}

class _AddWorkersSheet extends StatefulWidget {
  const _AddWorkersSheet({required this.state, required this.project, required this.available, required this.onDone});
  final AppState state;
  final Project project;
  final List<Worker> available;
  final Future<void> Function() onDone;

  @override
  State<_AddWorkersSheet> createState() => _AddWorkersSheetState();
}

class _AddWorkersSheetState extends State<_AddWorkersSheet> {
  final Set<String> _selected = {};
  final Map<String, TextEditingController> _rateCtrls = {};
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    for (final c in _rateCtrls.values) {
      c.dispose();
    }
    super.dispose();
  }

  TextEditingController _ctrlFor(String workerId) =>
      _rateCtrls.putIfAbsent(workerId, () => TextEditingController());

  Future<void> _addSelected() async {
    if (_selected.isEmpty) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final rates = <String, int>{};
      for (final id in _selected) {
        final r = int.tryParse(_rateCtrls[id]?.text.replaceAll(RegExp(r'[^0-9]'), '') ?? '') ?? 0;
        if (r > 0) rates[id] = r;
      }
      await widget.state.api.addWorkersToProject(widget.project.id, _selected.toList(), rates: rates);
      await widget.onDone();
    } on ApiException catch (error) {
      setState(() {
        _error = error.message;
        _saving = false;
      });
    }
  }

  Future<void> _createNew() async {
    final name = TextEditingController();
    final role = TextEditingController();
    final phone = TextEditingController();
    final shouldCreate = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Tạo hồ sơ nhân công', style: TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 18)),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: name, textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'Họ và tên *')),
              const SizedBox(height: 10),
              TextField(controller: role, decoration: const InputDecoration(labelText: 'Vai trò / nghề')),
              const SizedBox(height: 10),
              TextField(controller: phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Số điện thoại')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Hủy')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Lưu')),
        ],
      ),
    );
    if (shouldCreate != true || name.text.trim().isEmpty) return;
    try {
      await widget.state.api.createWorker(
        name: name.text.trim(),
        role: role.text.trim(),
        phone: phone.text.trim(),
        projectId: widget.project.id,
      );
      await widget.onDone();
    } on ApiException catch (error) {
      if (mounted) setState(() => _error = error.message);
    }
  }

  @override
  Widget build(BuildContext context) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(18, 0, 18, 20 + MediaQuery.viewInsetsOf(context).bottom),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Thêm thợ vào dự án', style: TextStyle(color: ink, fontSize: 19, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              const Text('Chọn nhân công có sẵn hoặc tạo hồ sơ mới.', style: TextStyle(color: muted, fontSize: 13)),
              if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
              const SizedBox(height: 12),
              if (widget.available.isEmpty)
                const EmptyPanel(title: 'Tất cả nhân công đã có trong công trình', message: 'Bạn có thể tạo thêm hồ sơ nhân công mới bên dưới.')
              else
                ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 280),
                  child: ListView.builder(
                    shrinkWrap: true,
                    itemCount: widget.available.length,
                    itemBuilder: (context, index) {
                      final worker = widget.available[index];
                      final selected = _selected.contains(worker.id);
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: selected ? const Color(0xFFF4FAF5) : Colors.white,
                          border: Border.all(color: selected ? const Color(0xFF93BC98) : line),
                          borderRadius: BorderRadius.circular(11),
                        ),
                        child: Column(
                          children: [
                            CheckboxListTile(
                              contentPadding: EdgeInsets.zero,
                              dense: true,
                              value: selected,
                              activeColor: green,
                              controlAffinity: ListTileControlAffinity.leading,
                              secondary: AvatarBadge(name: worker.name, avatarUrl: worker.avatarUrl, index: index, size: 34),
                              title: Text(worker.name, style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 14)),
                              subtitle: Text(worker.role.isEmpty ? worker.phone : worker.role, style: const TextStyle(color: muted, fontSize: 12)),
                              onChanged: (value) => setState(() => value == true ? _selected.add(worker.id) : _selected.remove(worker.id)),
                            ),
                            if (selected) ...[
                              const SizedBox(height: 6),
                              TextField(
                                controller: _ctrlFor(worker.id),
                                keyboardType: TextInputType.number,
                                inputFormatters: const [ThousandsSeparatorInputFormatter()],
                                decoration: const InputDecoration(
                                  labelText: 'Mức tiền công / ngày (đ)',
                                  hintText: 'Ví dụ: 450.000',
                                  suffixText: 'đ',
                                  isDense: true,
                                ),
                              ),
                              const SizedBox(height: 4),
                            ],
                          ],
                        ),
                      );
                    },
                  ),
                ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _saving ? null : _createNew,
                      icon: const Icon(Icons.person_add_alt_1_outlined, size: 18, color: green),
                      label: const Text('Tạo mới'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: FilledButton(
                      onPressed: _saving || _selected.isEmpty ? null : _addSelected,
                      child: _saving
                          ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                          : Text('Thêm (${_selected.length})'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      );
}

class _SettlementSheet extends StatefulWidget {
  const _SettlementSheet({required this.api, required this.project, required this.settlement, required this.startAtFinalStep});
  final ApiService api;
  final Project project;
  final SettlementData? settlement;
  final bool startAtFinalStep;

  @override
  State<_SettlementSheet> createState() => _SettlementSheetState();
}

class _SettlementSheetState extends State<_SettlementSheet> {
  final Map<String, TextEditingController> _rates = {};
  final Map<String, String> _rateErrors = {};
  final Set<String> _selected = {};
  final TextEditingController _batchRate = TextEditingController();
  late String _step; // 'rates' or 'summary'
  bool _saving = false;
  String? _error;

  List<SettlementRow> get _rows => widget.settlement?.rows ?? const <SettlementRow>[];

  @override
  void initState() {
    super.initState();
    for (final row in _rows) {
      _rates[row.worker.id] = TextEditingController(
        text: row.dailyRate == 0 ? '' : ThousandsSeparatorInputFormatter.formatDigits('${row.dailyRate}'),
      );
      _selected.add(row.worker.id);
    }
    final allFilled = _rows.isNotEmpty && _rows.every((r) => r.units == 0 || r.dailyRate > 0);
    _step = (widget.startAtFinalStep && allFilled) ? 'summary' : 'rates';
  }

  @override
  void dispose() {
    _batchRate.dispose();
    for (final controller in _rates.values) {
      controller.dispose();
    }
    super.dispose();
  }

  int _parseRate(String workerId) =>
      int.tryParse(_rates[workerId]?.text.replaceAll(RegExp(r'[^0-9]'), '') ?? '') ?? 0;

  void _applyBatchRate() {
    final val = int.tryParse(_batchRate.text.replaceAll(RegExp(r'[^0-9]'), '')) ?? 0;
    if (val <= 0 || _selected.isEmpty) return;
    final formatted = ThousandsSeparatorInputFormatter.formatDigits('$val');
    setState(() {
      for (final id in _selected) {
        _rates[id]?.text = formatted;
        _rateErrors.remove(id);
      }
    });
  }

  void _goToSummary() {
    final errs = <String, String>{};
    for (final row in _rows) {
      if (row.units > 0 && _parseRate(row.worker.id) <= 0) {
        errs[row.worker.id] = 'Không được bỏ trống';
      }
    }
    if (errs.isNotEmpty) {
      setState(() {
        _rateErrors
          ..clear()
          ..addAll(errs);
      });
      return;
    }
    setState(() {
      _rateErrors.clear();
      _step = 'summary';
    });
  }

  List<Map<String, dynamic>> _payload() => _rows
      .map((row) => <String, dynamic>{
            'workerId': row.worker.id,
            'dailyRate': _parseRate(row.worker.id),
          })
      .toList();

  Future<void> _saveRates({required bool finalize}) async {
    if (finalize) {
      final confirm = await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: const Text('Chốt quyết toán công trình?', style: TextStyle(color: ink, fontWeight: FontWeight.w800)),
          content: const Text(
            'Sau khi chốt, chấm công và sổ chi phí của công trình sẽ bị khóa. Bạn vẫn có thể theo dõi và đánh dấu đã trả lương.',
            style: TextStyle(color: muted, fontSize: 14, height: 1.4),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Kiểm tra lại')),
            FilledButton(
              onPressed: () => Navigator.pop(context, true),
              style: FilledButton.styleFrom(backgroundColor: orange),
              child: const Text('Chốt công trình'),
            ),
          ],
        ),
      );
      if (confirm != true) return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.api.saveSettlement(widget.project.id, _payload(), markSettled: finalize);
      if (mounted) Navigator.pop(context, true);
    } on ApiException catch (error) {
      setState(() {
        _error = error.message;
        _saving = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final totalNet = _rows.fold<int>(0, (sum, row) {
      final rate = _parseRate(row.worker.id);
      final gross = (row.units * rate).round();
      return sum + (gross - row.advances + row.unpaidOutlays);
    });

    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(16, 0, 16, 20 + MediaQuery.viewInsetsOf(context).bottom),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    _step == 'rates' ? 'Bước 1 · Nhập lương 1 công' : 'Bước 2 · Tổng hợp quyết toán',
                    style: const TextStyle(color: ink, fontSize: 18, fontWeight: FontWeight.w800),
                  ),
                ),
                StatusPill.amber(_step == 'rates' ? '1 / 2' : '2 / 2'),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              _step == 'rates'
                  ? 'Áp dụng nhanh mức lương chung hoặc nhập riêng từng nhân công.'
                  : 'Kiểm tra tổng lương, bù trừ ứng tiền & chi hộ trước khi chốt.',
              style: const TextStyle(color: muted, fontSize: 12.5),
            ),
            if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
            const SizedBox(height: 12),
            if (_rows.isEmpty) ...[
              const EmptyPanel(
                title: 'Chưa có dữ liệu cần quyết toán',
                message: 'Công trình chưa có nhân công phát sinh công, tạm ứng hoặc khoản chi hộ.',
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: _saving ? null : () => _saveRates(finalize: true),
                  icon: const Icon(Icons.lock_outline_rounded, size: 18),
                  label: const Text('Chốt công trình không phát sinh'),
                ),
              ),
            ] else if (_step == 'rates') ...[
              Container(
                padding: const EdgeInsets.all(11),
                decoration: BoxDecoration(
                  color: const Color(0xFFF3F8F3),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFD4E5D7)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Áp dụng chung (${_selected.length}/${_rows.length} người)',
                            style: const TextStyle(color: ink, fontSize: 12.5, fontWeight: FontWeight.w700),
                          ),
                        ),
                        TextButton(
                          onPressed: () => setState(() {
                            if (_selected.length == _rows.length) {
                              _selected.clear();
                            } else {
                              _selected.addAll(_rows.map((r) => r.worker.id));
                            }
                          }),
                          style: TextButton.styleFrom(foregroundColor: green, visualDensity: VisualDensity.compact),
                          child: Text(_selected.length == _rows.length ? 'Bỏ chọn' : 'Chọn hết', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _batchRate,
                            keyboardType: TextInputType.number,
                            inputFormatters: const [ThousandsSeparatorInputFormatter()],
                            decoration: const InputDecoration(hintText: 'Ví dụ: 450.000', suffixText: 'đ', isDense: true),
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton(
                          onPressed: _applyBatchRate,
                          style: FilledButton.styleFrom(minimumSize: const Size(0, 40), padding: const EdgeInsets.symmetric(horizontal: 12)),
                          child: const Text('Áp dụng'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              ConstrainedBox(
                constraints: const BoxConstraints(maxHeight: 280),
                child: ListView.builder(
                  shrinkWrap: true,
                  itemCount: _rows.length,
                  itemBuilder: (context, idx) {
                    final row = _rows[idx];
                    final checked = _selected.contains(row.worker.id);
                    return Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(color: canvas, borderRadius: BorderRadius.circular(12), border: Border.all(color: line)),
                      child: Row(
                        children: [
                          Checkbox(
                            value: checked,
                            activeColor: green,
                            visualDensity: VisualDensity.compact,
                            onChanged: (v) => setState(() => v == true ? _selected.add(row.worker.id) : _selected.remove(row.worker.id)),
                          ),
                          AvatarBadge(name: row.worker.name, avatarUrl: row.worker.avatarUrl, index: idx, size: 34),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(row.worker.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 13.5)),
                                Text('${formatUnits(row.units)} công · Ứng ${formatMoney(row.advances)} đ', style: const TextStyle(color: muted, fontSize: 11.5)),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          SizedBox(
                            width: 120,
                            child: TextField(
                              controller: _rates[row.worker.id],
                              keyboardType: TextInputType.number,
                              inputFormatters: const [ThousandsSeparatorInputFormatter()],
                              onChanged: (_) {
                                if (_rateErrors.containsKey(row.worker.id)) {
                                  setState(() => _rateErrors.remove(row.worker.id));
                                }
                              },
                              decoration: InputDecoration(
                                hintText: '0',
                                suffixText: 'đ',
                                isDense: true,
                                errorText: _rateErrors[row.worker.id],
                              ),
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: _saving ? null : _goToSummary,
                  icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                  label: const Text('Tiếp tục xem tổng hợp'),
                ),
              ),
            ] else ...[
              ConstrainedBox(
                constraints: const BoxConstraints(maxHeight: 300),
                child: ListView.builder(
                  shrinkWrap: true,
                  itemCount: _rows.length,
                  itemBuilder: (context, idx) {
                    final row = _rows[idx];
                    final rate = _parseRate(row.worker.id);
                    final gross = (row.units * rate).round();
                    final net = gross - row.advances + row.unpaidOutlays;
                    return Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(11),
                      decoration: BoxDecoration(color: canvas, borderRadius: BorderRadius.circular(12), border: Border.all(color: line)),
                      child: Row(
                        children: [
                          AvatarBadge(name: row.worker.name, avatarUrl: row.worker.avatarUrl, index: idx, size: 36),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(row.worker.name, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 14)),
                                Text('${formatUnits(row.units)} công × ${formatMoney(rate)} đ = ${formatMoney(gross)} đ', style: const TextStyle(color: muted, fontSize: 11.5)),
                                if (row.advances > 0 || row.unpaidOutlays > 0)
                                  Text(
                                    [
                                      if (row.advances > 0) 'Ứng -${formatMoney(row.advances)} đ',
                                      if (row.unpaidOutlays > 0) 'Chi hộ +${formatMoney(row.unpaidOutlays)} đ',
                                    ].join(' · '),
                                    style: const TextStyle(color: muted, fontSize: 11.5),
                                  ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              const Text('Thực nhận', style: TextStyle(color: muted, fontSize: 10.5)),
                              Text('${formatMoney(net)} đ', style: TextStyle(color: net < 0 ? red : green, fontWeight: FontWeight.w800, fontSize: 14)),
                            ],
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ),
              Container(
                margin: const EdgeInsets.only(top: 6),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(color: mint, borderRadius: BorderRadius.circular(10)),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Tổng thực nhận', style: TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13.5)),
                    Text('${formatMoney(totalNet)} đ', style: const TextStyle(color: green, fontWeight: FontWeight.w800, fontSize: 15)),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _saving ? null : () => setState(() => _step = 'rates'),
                      child: const Text('← Sửa đơn giá'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _saving ? null : () => _saveRates(finalize: false),
                      child: const Text('Lưu tạm'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: _saving ? null : () => _saveRates(finalize: true),
                  style: FilledButton.styleFrom(backgroundColor: orange),
                  icon: _saving
                      ? const SizedBox(width: 17, height: 17, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : const Icon(Icons.lock_outline_rounded, size: 18),
                  label: const Text('Chốt quyết toán dự án'),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
