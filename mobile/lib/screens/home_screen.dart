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
      if (mounted) setState(() {
        _summary = null;
        _settlement = null;
        _loading = false;
      });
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
      if (mounted) setState(() {
        _error = error.message;
        _loading = false;
      });
    } catch (_) {
      if (mounted) setState(() {
        _error = 'Không thể tải dữ liệu công trình.';
        _loading = false;
      });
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
        builder: (sheetContext) => _AddWorkersSheet(
          state: widget.state,
          project: project,
          available: available,
          onDone: () async {
            await widget.state.refreshProjects();
            widget.state.dataChanged();
            if (mounted) Navigator.pop(sheetContext);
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
        padding: const EdgeInsets.all(20),
        children: [
          const SizedBox(height: 40),
          const EmptyPanel(title: 'Chưa có công trình', message: 'Kiểm tra kết nối hoặc tải lại danh sách công trình.', icon: Icons.domain_disabled_outlined),
          const SizedBox(height: 12),
          Center(child: FilledButton.icon(onPressed: _refreshProjects, icon: const Icon(Icons.refresh_rounded), label: const Text('Tải lại'))),
        ],
      );
    }
    final summary = _summary;
    final stats = summary?.stats;
    return RefreshIndicator(
      onRefresh: _load,
      color: green,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(18, 8, 18, 28),
        children: [
          ProjectBanner(state: widget.state, project: project),
          if (_error != null) ...[
            const SizedBox(height: 14),
            ErrorNotice(message: _error!, onRetry: _load),
          ],
          const SectionHeading('Tình hình công trình'),
          if (_loading && summary == null)
            const Padding(padding: EdgeInsets.symmetric(vertical: 26), child: Center(child: CircularProgressIndicator(color: green)))
          else if (stats != null)
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 1.58,
              children: [
                KpiTile(label: 'Ngân sách', value: '${formatMoney(stats.budget)} đ', icon: Icons.account_balance_outlined, color: const Color(0xFF5576A9)),
                KpiTile(label: 'Đã sử dụng', value: '${formatMoney(stats.spent)} đ', icon: Icons.trending_up_rounded, color: orange),
                KpiTile(label: 'Số dư ngân sách', value: '${formatMoney(stats.balance)} đ', icon: Icons.savings_outlined),
                KpiTile(label: 'Chi hộ chờ hoàn', value: '${formatMoney(stats.pending)} đ', icon: Icons.receipt_long_outlined, color: red),
              ],
            )
          else if (!_loading)
            const EmptyPanel(title: 'Chưa có số liệu', message: 'Kéo xuống để tải lại dữ liệu công trình.'),
          if (!project.settled) ...[
            const SectionHeading('Thao tác nhanh'),
            Row(children: [
              _QuickAction(icon: Icons.person_add_alt_1_rounded, label: 'Thêm người', onTap: () => _openAddWorkers(project)),
              const SizedBox(width: 9),
              _QuickAction(icon: Icons.fact_check_outlined, label: 'Chấm công', onTap: () => widget.onNavigate(2)),
              const SizedBox(width: 9),
              _QuickAction(icon: Icons.add_card_rounded, label: 'Ghi chi phí', onTap: () => widget.onNavigate(3)),
            ]),
          ],
          const SectionHeading('Nhân công & quyết toán'),
          _ActionCard(
            icon: Icons.groups_2_outlined,
            eyebrow: 'NHÂN LỰC',
            title: 'Thêm nhân công vào công trình',
            subtitle: 'Chọn người trong danh sách hoặc tạo hồ sơ mới.',
            actionLabel: 'Thêm nhân công',
            onTap: project.settled ? null : () => _openAddWorkers(project),
            disabledLabel: 'Công trình đã chốt',
          ),
          const SizedBox(height: 10),
          if (!project.settled)
            _ActionCard(
              icon: Icons.calculate_outlined,
              eyebrow: 'BƯỚC 1 / 2',
              title: 'Thiết lập đơn giá công nhật',
              subtitle: _ratesConfigured ? 'Đã lưu đơn giá. Tiếp tục chốt quyết toán ở bước 2.' : 'Đối chiếu số công và nhập đơn giá theo ngày.',
              actionLabel: _ratesConfigured ? 'Cập nhật đơn giá' : 'Thiết lập đơn giá',
              onTap: () => _openSettlement(project),
            )
          else
            _PayrollCard(
              rows: _settlement?.rows ?? const [],
              onToggle: (row) => _togglePaid(project, row),
            ),
          if (!project.settled && _ratesConfigured) ...[
            const SizedBox(height: 10),
            _ActionCard(
              icon: Icons.verified_outlined,
              eyebrow: 'BƯỚC 2 / 2',
              title: 'Chốt quyết toán công trình',
              subtitle: 'Khóa chấm công và chi phí, mở bảng theo dõi trả lương.',
              actionLabel: 'Chốt quyết toán',
              tone: orange,
              onTap: () => _openSettlement(project, startAtFinalStep: true),
              finalize: true,
            ),
          ],
          if (project.settled) ...[
            const SizedBox(height: 10),
            _ActionCard(
              icon: Icons.lock_outline_rounded,
              eyebrow: 'ĐÃ HOÀN TẤT',
              title: 'Công trình đã quyết toán',
              subtitle: project.settledAt.isEmpty ? 'Theo dõi tiến độ thanh toán lương bên dưới.' : 'Ngày chốt ${formatDate(project.settledAt)} · Theo dõi tiến độ thanh toán lương bên dưới.',
              actionLabel: 'Đã khóa dữ liệu',
              disabledLabel: 'Chỉ xem',
            ),
          ],
          if (summary != null && summary.shifts.isNotEmpty) ...[
            const SectionHeading('Gần đây'),
            ...summary.shifts.take(3).map((shift) {
              final matchingRows = _settlement?.rows.where((row) => row.worker.id == shift.workerId).toList() ?? const <SettlementRow>[];
              final worker = matchingRows.isEmpty ? null : matchingRows.first.worker.name;
              return Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(15)),
                child: Row(children: [
                  const Icon(Icons.event_available_outlined, color: green, size: 18),
                  const SizedBox(width: 10),
                  Expanded(child: Text(worker ?? 'Bản ghi chấm công', style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13))),
                  Text('${formatUnits(shift.units)} công · ${shortDate(shift.workDate)}', style: const TextStyle(color: muted, fontSize: 11)),
                ]),
              );
            }),
          ],
        ],
      ),
    );
  }
}

class _QuickAction extends StatelessWidget {
  const _QuickAction({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Expanded(
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(15),
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 13, horizontal: 7),
            decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(15)),
            child: Column(children: [Icon(icon, color: green, size: 20), const SizedBox(height: 5), Text(label, maxLines: 1, style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 10))],),
          ),
        ),
      );
}

class _ActionCard extends StatelessWidget {
  const _ActionCard({
    required this.icon,
    required this.eyebrow,
    required this.title,
    required this.subtitle,
    required this.actionLabel,
    this.onTap,
    this.disabledLabel,
    this.tone = green,
    this.finalize = false,
  });

  final IconData icon;
  final String eyebrow;
  final String title;
  final String subtitle;
  final String actionLabel;
  final VoidCallback? onTap;
  final String? disabledLabel;
  final Color tone;
  final bool finalize;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(19)),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(width: 42, height: 42, decoration: BoxDecoration(color: tone.withOpacity(.11), borderRadius: BorderRadius.circular(14)), child: Icon(icon, color: tone, size: 21)),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(eyebrow, style: TextStyle(color: tone, fontSize: 9, letterSpacing: .9, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text(title, style: const TextStyle(color: ink, fontSize: 14, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text(subtitle, style: const TextStyle(color: muted, fontSize: 12, height: 1.35)),
            const SizedBox(height: 11),
            if (onTap != null)
              SizedBox(
                height: 37,
                child: FilledButton.tonal(
                  onPressed: onTap,
                  style: FilledButton.styleFrom(backgroundColor: tone.withOpacity(.1), foregroundColor: tone, padding: const EdgeInsets.symmetric(horizontal: 13), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11))),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Text(finalize ? 'Bước 2 · $actionLabel' : actionLabel, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800)),
                    const SizedBox(width: 4),
                    const Icon(Icons.arrow_forward_rounded, size: 14),
                  ]),
                ),
              )
            else
              Text(disabledLabel ?? actionLabel, style: const TextStyle(color: muted, fontSize: 11, fontWeight: FontWeight.w700)),
          ])),
        ]),
      );
}

class _PayrollCard extends StatelessWidget {
  const _PayrollCard({required this.rows, required this.onToggle});
  final List<SettlementRow> rows;
  final ValueChanged<SettlementRow> onToggle;

  @override
  Widget build(BuildContext context) {
    final unpaid = rows.where((row) => !row.salaryPaid).length;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(19)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 42, height: 42, decoration: BoxDecoration(color: mint, borderRadius: BorderRadius.circular(14)), child: const Icon(Icons.payments_outlined, color: green)),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('BƯỚC 2 / 2 · BẢNG LƯƠNG', style: TextStyle(color: green, fontSize: 9, letterSpacing: .8, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text(unpaid == 0 ? 'Đã thanh toán đủ' : 'Còn $unpaid người chưa nhận', style: const TextStyle(color: ink, fontSize: 14, fontWeight: FontWeight.w800)),
          ])),
        ]),
        if (rows.isEmpty) ...[
          const SizedBox(height: 14),
          const Text('Chưa có công, tạm ứng hoặc khoản chi hộ cần quyết toán.', style: TextStyle(color: muted, fontSize: 12)),
        ] else ...[
          const SizedBox(height: 10),
          ...rows.map((row) => Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Row(children: [
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(row.worker.name, style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 12)),
                    Text('${formatUnits(row.units)} công · ${formatMoney(row.net)} đ thực nhận', style: const TextStyle(color: muted, fontSize: 10)),
                  ])),
                  TextButton(
                    onPressed: () => onToggle(row),
                    style: TextButton.styleFrom(foregroundColor: row.salaryPaid ? green : orange, visualDensity: VisualDensity.compact),
                    child: Text(row.salaryPaid ? 'Đã trả' : 'Đánh dấu đã trả', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800)),
                  ),
                ]),
              )),
        ],
      ]),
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
    setState(() { _saving = true; _error = null; });
    try {
      await widget.state.api.addWorkersToProject(widget.project.id, _selected.toList());
      await widget.onDone();
    } on ApiException catch (error) {
      setState(() { _error = error.message; _saving = false; });
    }
  }

  Future<void> _createNew() async {
    final name = TextEditingController();
    final role = TextEditingController();
    final phone = TextEditingController();
    final shouldCreate = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Tạo hồ sơ nhân công'),
        content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
          TextField(controller: name, textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'Họ và tên *')),
          const SizedBox(height: 10),
          TextField(controller: role, decoration: const InputDecoration(labelText: 'Công việc')),
          const SizedBox(height: 10),
          TextField(controller: phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Số điện thoại')),
        ])),
        actions: [TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Hủy')), FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Tạo'))],
      ),
    );
    if (shouldCreate != true) return;
    try {
      await widget.state.api.createWorker(name: name.text.trim(), role: role.text.trim(), phone: phone.text.trim(), projectId: widget.project.id);
      await widget.onDone();
    } on ApiException catch (error) {
      if (mounted) setState(() => _error = error.message);
    }
  }

  @override
  Widget build(BuildContext context) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Thêm nhân công', style: Theme.of(context).textTheme.titleLarge?.copyWith(color: ink, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            const Text('Chọn hồ sơ chưa được thêm vào công trình này.', style: TextStyle(color: muted, fontSize: 12)),
            if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
            const SizedBox(height: 10),
            if (widget.available.isEmpty)
              const EmptyPanel(title: 'Danh sách đã được cập nhật', message: 'Bạn có thể tạo hồ sơ nhân công mới bên dưới.')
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
                      title: Text(worker.name, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                      subtitle: Text(worker.role.isEmpty ? worker.phone : worker.role, style: const TextStyle(color: muted, fontSize: 11)),
                      onChanged: (value) => setState(() => value == true ? _selected.add(worker.id) : _selected.remove(worker.id)),
                    );
                  },
                ),
              ),
            const SizedBox(height: 10),
            Row(children: [
              Expanded(child: OutlinedButton.icon(onPressed: _saving ? null : _createNew, icon: const Icon(Icons.person_add_alt_1), label: const Text('Tạo hồ sơ'))),
              const SizedBox(width: 10),
              Expanded(child: FilledButton(onPressed: _saving || _selected.isEmpty ? null : _addSelected, child: _saving ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : Text('Thêm ${_selected.length} người'))),
            ]),
          ]),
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
            'dailyRate': int.tryParse(_rates[row.worker.id]?.text.replaceAll('.', '').replaceAll(',', '').trim() ?? '') ?? 0,
          })
      .toList();

  Future<void> _saveRates({required bool finalize}) async {
    if (finalize) {
      final confirm = await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Chốt quyết toán?'),
          content: const Text('Sau khi chốt, chấm công và ghi chi phí của công trình sẽ bị khóa. Bạn có thể theo dõi và đánh dấu thanh toán lương.'),
          actions: [TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Kiểm tra lại')), FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Chốt công trình'))],
        ),
      );
      if (confirm != true) return;
    }
    setState(() { _saving = true; _error = null; });
    try {
      await widget.api.saveSettlement(widget.project.id, _payload(), markSettled: finalize);
      if (finalize) {
        if (mounted) Navigator.pop(context, true);
      } else {
        if (mounted) Navigator.pop(context, true);
      }
    } on ApiException catch (error) {
      setState(() { _error = error.message; _saving = false; });
    }
  }

  @override
  Widget build(BuildContext context) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Quyết toán nhân công', style: Theme.of(context).textTheme.titleLarge?.copyWith(color: ink, fontWeight: FontWeight.w800)),
            const SizedBox(height: 5),
            Text(widget.startAtFinalStep ? 'Đơn giá đã lưu. Xác nhận chốt để khóa chấm công và chi phí.' : 'Bước 1: nhập đơn giá ngày công và lưu trước khi chốt.', style: const TextStyle(color: muted, fontSize: 12)),
            if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
            const SizedBox(height: 12),
            if (_rates.isEmpty)
              const EmptyPanel(title: 'Chưa có dữ liệu cần quyết toán', message: 'Công trình chưa có nhân công phát sinh công, tạm ứng hoặc khoản chi hộ.')
            else
              ConstrainedBox(
                constraints: const BoxConstraints(maxHeight: 320),
                child: ListView(
                  shrinkWrap: true,
                  children: (widget.settlement?.rows ?? const <SettlementRow>[]).map((row) => Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(color: canvas, borderRadius: BorderRadius.circular(15)),
                        child: Row(children: [
                          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text(row.worker.name, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 13)),
                            Text('${formatUnits(row.units)} công · ${formatMoney(row.advances)} đ tạm ứng', style: const TextStyle(color: muted, fontSize: 10)),
                          ])),
                          SizedBox(width: 122, child: TextField(
                            controller: _rates[row.worker.id],
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(labelText: 'Đơn giá / ngày', suffixText: 'đ', isDense: true),
                          )),
                        ]),
                      )).toList(),
                ),
              ),
            const SizedBox(height: 12),
            if (_rates.isNotEmpty)
              SizedBox(width: double.infinity, height: 48, child: FilledButton(onPressed: _saving ? null : () => _saveRates(finalize: false), child: _saving ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : Text(_saved ? 'Lưu lại đơn giá' : 'Bước 1 · Lưu đơn giá'))),
            if (_rates.isEmpty) ...[
              const SizedBox(height: 10),
              SizedBox(width: double.infinity, height: 48, child: OutlinedButton.icon(onPressed: _saving ? null : () => _saveRates(finalize: true), icon: const Icon(Icons.lock_outline), label: const Text('Chốt công trình không phát sinh'))),
            ],
            if (_saved && _rates.isNotEmpty) ...[
              const SizedBox(height: 8),
              SizedBox(width: double.infinity, height: 48, child: OutlinedButton.icon(onPressed: _saving ? null : () => _saveRates(finalize: true), icon: const Icon(Icons.lock_outline), label: const Text('Bước 2 · Chốt quyết toán'))),
            ],
          ]),
        ),
      );
}
