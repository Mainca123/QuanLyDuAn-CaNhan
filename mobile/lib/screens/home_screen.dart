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

  Future<void> _refreshProjects() async {
    try {
      await widget.state.refreshProjects();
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
    if (project == null) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        children: [
          const SizedBox(height: 36),
          const EmptyPanel(
            title: 'Chưa có công trình',
            message: 'Kiểm tra kết nối hoặc tải lại danh sách công trình.',
            icon: Icons.domain_disabled_outlined,
          ),
          const SizedBox(height: 14),
          Center(
            child: FilledButton.icon(
              onPressed: _refreshProjects,
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: const Text('Tải lại'),
            ),
          ),
        ],
      );
    }

    final summary = _summary;
    final stats = summary?.stats;

    return RefreshIndicator(
      onRefresh: _load,
      color: green,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
        children: [
          ProjectBanner(state: widget.state, project: project),
          if (_error != null) ...[
            const SizedBox(height: 12),
            ErrorNotice(message: _error!, onRetry: _load),
          ],
          const SizedBox(height: 14),
          if (_loading && summary == null)
            const Padding(padding: EdgeInsets.symmetric(vertical: 28), child: Center(child: CircularProgressIndicator(color: green)))
          else if (stats != null) ...[
            KpiGrid(
              items: [
                KpiCardData(
                  label: 'Ngân sách',
                  value: '${formatMoney(stats.budget)} đ',
                  subtitle: 'Dự toán công trình',
                  icon: Icons.account_balance_outlined,
                  iconBg: blueBg,
                  iconFg: blueFg,
                ),
                KpiCardData(
                  label: 'Đã sử dụng',
                  value: '${formatMoney(stats.spent)} đ',
                  subtitle: 'Chi phí + tạm ứng',
                  icon: Icons.trending_up_rounded,
                  iconBg: amberBg,
                  iconFg: amberFg,
                ),
                KpiCardData(
                  label: 'Số dư ngân sách',
                  value: '${formatMoney(stats.balance)} đ',
                  subtitle: stats.balance < 0 ? 'Vượt dự toán' : 'Còn lại theo dự toán',
                  icon: Icons.savings_outlined,
                  iconBg: stats.balance < 0 ? redBg : mintBg,
                  iconFg: stats.balance < 0 ? red : mintFg,
                  valueColor: stats.balance < 0 ? red : ink,
                ),
                KpiCardData(
                  label: 'Chi hộ chờ hoàn',
                  value: '${formatMoney(stats.pending)} đ',
                  subtitle: 'Chưa hoàn lại',
                  icon: Icons.receipt_long_outlined,
                  iconBg: stats.pending > 0 ? redBg : mintBg,
                  iconFg: stats.pending > 0 ? red : mintFg,
                  valueColor: stats.pending > 0 ? red : ink,
                ),
              ],
            ),
            const SizedBox(height: 14),
            _BudgetAllocationPanel(stats: stats),
          ] else if (!_loading)
            const EmptyPanel(title: 'Chưa có số liệu', message: 'Kéo xuống để tải lại dữ liệu công trình.'),
          if (!project.settled) ...[
            const SizedBox(height: 14),
            WebPanel(
              title: 'Thao tác nhanh',
              subtitle: 'Ghi nhận công việc hàng ngày tại công trình',
              icon: Icons.bolt_rounded,
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: FilledButton.icon(
                          onPressed: () => widget.onNavigate(2),
                          icon: const Icon(Icons.fact_check_outlined, size: 18),
                          label: const Text('Chấm công', maxLines: 1, overflow: TextOverflow.ellipsis),
                        ),
                      ),
                      const SizedBox(width: 9),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => widget.onNavigate(3),
                          icon: const Icon(Icons.add_card_rounded, size: 18, color: green),
                          label: const Text('Ghi chi phí', maxLines: 1, overflow: TextOverflow.ellipsis),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 9),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () => _openAddWorkers(project),
                      icon: const Icon(Icons.person_add_alt_1_outlined, size: 18, color: green),
                      label: const Text('Thêm nhân công vào công trình'),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 14),
          if (!project.settled)
            WebPanel(
              title: 'Quyết toán công trình',
              subtitle: _ratesConfigured
                  ? 'Bước 1 đã xong · Sẵn sàng chốt quyết toán'
                  : 'Nhập đơn giá công nhật trước khi chốt quyết toán',
              icon: Icons.calculate_outlined,
              trailing: StatusPill.amber(_ratesConfigured ? 'Bước 2/2' : 'Bước 1/2'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  OutlinedButton.icon(
                    onPressed: () => _openSettlement(project),
                    icon: const Icon(Icons.edit_note_rounded, size: 19, color: green),
                    label: Text(_ratesConfigured ? 'Cập nhật đơn giá công nhật' : 'Bước 1 · Nhập đơn giá công nhật'),
                  ),
                  if (_ratesConfigured) ...[
                    const SizedBox(height: 9),
                    FilledButton.icon(
                      onPressed: () => _openSettlement(project, startAtFinalStep: true),
                      style: FilledButton.styleFrom(backgroundColor: orange),
                      icon: const Icon(Icons.verified_outlined, size: 18),
                      label: const Text('Bước 2 · Chốt quyết toán'),
                    ),
                  ],
                ],
              ),
            )
          else
            _PayrollPanel(
              settledAt: project.settledAt,
              rows: _settlement?.rows ?? const [],
              onToggle: (row) => _togglePaid(project, row),
            ),
          if (summary != null && summary.shifts.isNotEmpty) ...[
            const SizedBox(height: 14),
            WebPanel(
              title: 'Chấm công gần đây',
              icon: Icons.event_available_outlined,
              trailing: TextButton(
                onPressed: () => widget.onNavigate(2),
                style: TextButton.styleFrom(foregroundColor: green, visualDensity: VisualDensity.compact),
                child: const Text('Xem tất cả', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
              padding: const EdgeInsets.only(bottom: 6),
              child: Column(
                children: summary.shifts.take(4).toList().asMap().entries.map((entry) {
                  final idx = entry.key;
                  final shift = entry.value;
                  final matchingRows = _settlement?.rows.where((row) => row.worker.id == shift.workerId).toList() ?? const <SettlementRow>[];
                  final workerName = matchingRows.isEmpty ? 'Nhân công' : matchingRows.first.worker.name;
                  return Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: const BoxDecoration(border: Border(top: BorderSide(color: line))),
                    child: Row(
                      children: [
                        AvatarBadge(name: workerName, index: idx, size: 34),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(workerName, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 14)),
                              Text(formatDate(shift.workDate), style: const TextStyle(color: muted, fontSize: 12)),
                            ],
                          ),
                        ),
                        StatusPill(label: '${formatUnits(shift.units)} công'),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _BudgetAllocationPanel extends StatelessWidget {
  const _BudgetAllocationPanel({required this.stats});
  final ProjectStats stats;

  @override
  Widget build(BuildContext context) {
    final budget = stats.budget > 0 ? stats.budget : 1;
    final usedPct = ((stats.spent / budget) * 100).round();
    final expenseRatio = (stats.expenses / budget).clamp(0.0, 1.0);
    final advanceRatio = (stats.advances / budget).clamp(0.0, (1.0 - expenseRatio).clamp(0.0, 1.0));
    final remainRatio = (1.0 - expenseRatio - advanceRatio).clamp(0.0, 1.0);
    final overBudget = stats.spent > stats.budget && stats.budget > 0;

    return WebPanel(
      title: 'Phân bổ ngân sách',
      subtitle: overBudget ? 'Đã vượt ngân sách dự kiến' : 'Đã dùng $usedPct% dự toán',
      icon: Icons.pie_chart_outline_rounded,
      trailing: overBudget ? StatusPill.danger('$usedPct%') : StatusPill(label: '$usedPct%'),
      child: Column(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: SizedBox(
              height: 10,
              child: Row(
                children: [
                  if (expenseRatio > 0)
                    Expanded(flex: (expenseRatio * 1000).round().clamp(1, 1000), child: Container(color: const Color(0xFF328061))),
                  if (advanceRatio > 0)
                    Expanded(flex: (advanceRatio * 1000).round().clamp(1, 1000), child: Container(color: const Color(0xFFE7B760))),
                  if (remainRatio > 0)
                    Expanded(flex: (remainRatio * 1000).round().clamp(1, 1000), child: Container(color: const Color(0xFFCDDFD0))),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          _LegendLine(color: const Color(0xFF328061), label: 'Chi phí thực tế', value: '${formatMoney(stats.expenses)} đ'),
          const SizedBox(height: 6),
          _LegendLine(color: const Color(0xFFE7B760), label: 'Tạm ứng nhân công', value: '${formatMoney(stats.advances)} đ'),
          const SizedBox(height: 6),
          _LegendLine(color: const Color(0xFFCDDFD0), label: 'Ngân sách còn lại', value: '${formatMoney(stats.balance)} đ', negative: stats.balance < 0),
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
          Container(width: 10, height: 10, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3))),
          const SizedBox(width: 8),
          Expanded(child: Text(label, style: const TextStyle(color: muted, fontSize: 13))),
          Text(value, style: TextStyle(color: negative ? red : ink, fontSize: 13.5, fontWeight: FontWeight.w700)),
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
      title: 'Bảng trả lương',
      subtitle: settledAt.isEmpty ? 'Công trình đã quyết toán' : 'Đã chốt ngày ${formatDate(settledAt)}',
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
                      AvatarBadge(name: row.worker.name, index: idx, size: 36),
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
              const Text('Thêm nhân công', style: TextStyle(color: ink, fontSize: 19, fontWeight: FontWeight.w800)),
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
