import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../widgets/common.dart';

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
                  TextField(controller: nameCtrl, textCapitalization: TextCapitalization.sentences, decoration: const InputDecoration(labelText: 'Tên công trình *')),
                  const SizedBox(height: 10),
                  TextField(controller: placeCtrl, decoration: const InputDecoration(labelText: 'Địa điểm thi công')),
                  const SizedBox(height: 10),
                  TextField(controller: budgetCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Ngân sách dự kiến (đ)', suffixText: 'đ')),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: InkWell(
                          onTap: () async {
                            final picked = await showDatePicker(
                              context: ctx,
                              initialDate: startDate,
                              firstDate: DateTime(now.year - 3),
                              lastDate: DateTime(now.year + 5),
                            );
                            if (picked != null) setSheetState(() => startDate = picked);
                          },
                          borderRadius: BorderRadius.circular(9),
                          child: InputDecorator(
                            decoration: const InputDecoration(labelText: 'Ngày bắt đầu', isDense: true),
                            child: Text(formatDate(dayKey(startDate)), style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13.5)),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: InkWell(
                          onTap: () async {
                            final picked = await showDatePicker(
                              context: ctx,
                              initialDate: endDate ?? startDate,
                              firstDate: DateTime(now.year - 3),
                              lastDate: DateTime(now.year + 5),
                            );
                            if (picked != null) setSheetState(() => endDate = picked);
                          },
                          borderRadius: BorderRadius.circular(9),
                          child: InputDecorator(
                            decoration: const InputDecoration(labelText: 'Ngày kết thúc', isDense: true),
                            child: Text(
                              endDate == null ? 'Chưa chọn' : formatDate(dayKey(endDate!)),
                              style: TextStyle(color: endDate == null ? muted : ink, fontWeight: FontWeight.w700, fontSize: 13.5),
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
                        if (nameCtrl.text.trim().isEmpty) return;
                        try {
                          final budget = int.tryParse(budgetCtrl.text.replaceAll(RegExp(r'[^0-9]'), '')) ?? 0;
                          final proj = await widget.state.api.createProject(
                            name: nameCtrl.text.trim(),
                            place: placeCtrl.text.trim(),
                            budget: budget,
                            startDate: dayKey(startDate),
                            endDate: endDate == null ? '' : dayKey(endDate!),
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
            const EmptyPanel(
              title: 'Chưa có công trình',
              message: 'Bấm "Tạo dự án" ở góc trên để bắt đầu quản lý công trình.',
              icon: Icons.domain_disabled_outlined,
            ),
          ] else ...[
            ProjectBanner(state: widget.state, project: project),
            if (_error != null) ...[
              const SizedBox(height: 12),
              ErrorNotice(message: _error!, onRetry: _load),
            ],
            if (!project.settled) ...[
              const SizedBox(height: 12),
              // Exact Web .quick-bar 2x2 grid
              Row(
                children: [
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: () => widget.onNavigate(2),
                      icon: const Icon(Icons.check_rounded, size: 17),
                      label: const Text('Chấm công hôm nay', maxLines: 1, overflow: TextOverflow.ellipsis),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => widget.onNavigate(3),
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
                      onPressed: () => widget.onNavigate(3),
                      icon: const Icon(Icons.arrow_forward_rounded, size: 17, color: green),
                      label: const Text('Thợ ứng tiền', maxLines: 1, overflow: TextOverflow.ellipsis),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => widget.onNavigate(3),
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
                    subtitle: '${stats.people} thợ có công · ${project.workerIds.length} thợ',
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
  Widget build(BuildContext context) => WebPanel(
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
              padding: const EdgeInsets.fromLTRB(14, 4, 14, 14),
              child: Row(
                children: [
                  BudgetDonutChart(
                    expenses: stats.expenses,
                    advances: stats.advances,
                    reimbursed: stats.reimbursed,
                    budget: stats.budget,
                    spent: stats.spent,
                    size: 104,
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      children: [
                        _LegendLine(color: const Color(0xFF328061), label: 'Chi trực tiếp', value: '${formatMoney(stats.expenses)} đ'),
                        const SizedBox(height: 7),
                        _LegendLine(color: const Color(0xFFE7B760), label: 'Thợ ứng tiền', value: '${formatMoney(stats.advances)} đ'),
                        const SizedBox(height: 7),
                        _LegendLine(color: const Color(0xFF6384AD), label: 'Chi hộ đã trả', value: '${formatMoney(stats.reimbursed)} đ'),
                        const SizedBox(height: 7),
                        _LegendLine(color: const Color(0xFFCDDFD0), label: 'Còn lại', value: '${formatMoney(stats.balance)} đ', negative: stats.balance < 0),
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
                        const Text('Chi hộ chờ trả', style: TextStyle(color: muted, fontSize: 12)),
                        const SizedBox(height: 2),
                        Text('${formatMoney(stats.pending)} đ', style: const TextStyle(color: ink, fontSize: 13.5, fontWeight: FontWeight.w800)),
                      ],
                    ),
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        const Text('Dự kiến còn sau trả', style: TextStyle(color: muted, fontSize: 12)),
                        const SizedBox(height: 2),
                        Text(
                          '${formatMoney(stats.available)} đ',
                          style: TextStyle(color: stats.available < 0 ? red : ink, fontSize: 13.5, fontWeight: FontWeight.w800),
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
  bool _saving = false;
  String? _error;

  Future<void> _addSelected() async {
    if (_selected.isEmpty) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.state.api.addWorkersToProject(widget.project.id, _selected.toList());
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
                      return CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        value: selected,
                        activeColor: green,
                        controlAffinity: ListTileControlAffinity.leading,
                        secondary: AvatarBadge(name: worker.name, avatarUrl: worker.avatarUrl, index: index, size: 34),
                        title: Text(worker.name, style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 14)),
                        subtitle: Text(worker.role.isEmpty ? worker.phone : worker.role, style: const TextStyle(color: muted, fontSize: 12)),
                        onChanged: (value) => setState(() => value == true ? _selected.add(worker.id) : _selected.remove(worker.id)),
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
  bool _saving = false;
  bool _saved = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    for (final row in widget.settlement?.rows ?? const <SettlementRow>[]) {
      _rates[row.worker.id] = TextEditingController(text: row.dailyRate == 0 ? '' : '${row.dailyRate}');
    }
    _saved = _rates.isNotEmpty && widget.settlement!.rows.every((row) => row.dailyRate > 0);
  }

  @override
  void dispose() {
    for (final controller in _rates.values) {
      controller.dispose();
    }
    super.dispose();
  }

  List<Map<String, dynamic>> _payload() => (widget.settlement?.rows ?? const <SettlementRow>[])
      .map((row) => <String, dynamic>{
            'workerId': row.worker.id,
            'dailyRate': int.tryParse(_rates[row.worker.id]?.text.replaceAll(RegExp(r'[^0-9]'), '') ?? '') ?? 0,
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
  Widget build(BuildContext context) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(18, 0, 18, 20 + MediaQuery.viewInsetsOf(context).bottom),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Quyết toán nhân công', style: TextStyle(color: ink, fontSize: 19, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(
                widget.startAtFinalStep
                    ? 'Đơn giá đã lưu. Xác nhận chốt để khóa chấm công và chi phí.'
                    : 'Bước 1: nhập đơn giá ngày công và lưu trước khi chốt.',
                style: const TextStyle(color: muted, fontSize: 13),
              ),
              if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
              const SizedBox(height: 12),
              if (_rates.isEmpty)
                const EmptyPanel(
                  title: 'Chưa có dữ liệu cần quyết toán',
                  message: 'Công trình chưa có nhân công phát sinh công, tạm ứng hoặc khoản chi hộ.',
                )
              else
                ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 320),
                  child: ListView(
                    shrinkWrap: true,
                    children: (widget.settlement?.rows ?? const <SettlementRow>[])
                        .map((row) => Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(color: canvas, borderRadius: BorderRadius.circular(12), border: Border.all(color: line)),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(row.worker.name, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 14)),
                                        const SizedBox(height: 2),
                                        Text('${formatUnits(row.units)} công · Ứng ${formatMoney(row.advances)} đ', style: const TextStyle(color: muted, fontSize: 12)),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  SizedBox(
                                    width: 124,
                                    child: TextField(
                                      controller: _rates[row.worker.id],
                                      keyboardType: TextInputType.number,
                                      decoration: const InputDecoration(labelText: 'Đơn giá/ngày', suffixText: 'đ', isDense: true),
                                    ),
                                  ),
                                ],
                              ),
                            ))
                        .toList(),
                  ),
                ),
              const SizedBox(height: 12),
              if (_rates.isNotEmpty)
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _saving ? null : () => _saveRates(finalize: false),
                    child: _saving
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : Text(_saved ? 'Lưu lại đơn giá' : 'Bước 1 · Lưu đơn giá'),
                  ),
                ),
              if (_rates.isEmpty) ...[
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: _saving ? null : () => _saveRates(finalize: true),
                    icon: const Icon(Icons.lock_outline_rounded, size: 18),
                    label: const Text('Chốt công trình không phát sinh'),
                  ),
                ),
              ],
              if (_saved && _rates.isNotEmpty) ...[
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: _saving ? null : () => _saveRates(finalize: true),
                    style: FilledButton.styleFrom(backgroundColor: orange),
                    icon: const Icon(Icons.lock_outline_rounded, size: 18),
                    label: const Text('Bước 2 · Chốt quyết toán'),
                  ),
                ),
              ],
            ],
          ),
        ),
      );
}
