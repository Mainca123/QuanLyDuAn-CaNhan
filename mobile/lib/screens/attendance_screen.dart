import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../widgets/common.dart';

class AttendanceScreen extends StatefulWidget {
  const AttendanceScreen({super.key, required this.state});
  final AppState state;

  @override
  State<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends State<AttendanceScreen> {
  ProjectSummary? _summary;
  List<Worker> _workers = const [];
  bool _loading = false;
  String? _error;
  late DateTime _month;
  DateTime? _selectedDate;
  String? _loadedProject;
  int _seenRevision = -1;

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _month = DateTime(now.year, now.month, 1);
    _selectedDate = DateTime(now.year, now.month, now.day);
    _loadedProject = widget.state.selectedProjectId;
    widget.state.addListener(_onStateChanged);
    _load();
  }

  @override
  void dispose() {
    widget.state.removeListener(_onStateChanged);
    super.dispose();
  }

  void _onStateChanged() {
    if (_loadedProject != widget.state.selectedProjectId || _seenRevision != widget.state.dataRevision) {
      _loadedProject = widget.state.selectedProjectId;
      _seenRevision = widget.state.dataRevision;
      final now = DateTime.now();
      _month = DateTime(now.year, now.month, 1);
      _selectedDate = DateTime(now.year, now.month, now.day);
      _load();
    }
  }

  Future<void> _load() async {
    final project = widget.state.selectedProject;
    if (project == null) {
      if (mounted) setState(() { _summary = null; _workers = const []; _loading = false; });
      return;
    }
    setState(() { _loading = true; _error = null; });
    try {
      final result = await Future.wait<Object>([
        widget.state.api.getProjectSummary(project.id),
        widget.state.api.getWorkers(projectId: project.id),
      ]);
      if (!mounted || widget.state.selectedProject?.id != project.id) return;
      setState(() {
        _summary = result[0] as ProjectSummary;
        _workers = result[1] as List<Worker>;
        _loading = false;
      });
    } on ApiException catch (error) {
      if (mounted) setState(() { _error = error.message; _loading = false; });
    }
  }

  Map<String, String> _calendarLabels(List<AttendanceRecord> shifts) {
    final totals = <String, double>{};
    for (final shift in shifts) {
      totals[shift.workDate] = (totals[shift.workDate] ?? 0) + shift.units;
    }
    return totals.map((date, total) => MapEntry(date, '${formatUnits(total)}c'));
  }

  Future<void> _openAttendance({required bool chooseDate}) async {
    final project = widget.state.selectedProject;
    if (project == null) return;
    DateTime date = DateTime.now();
    if (chooseDate) {
      final selected = await showDatePicker(
        context: context,
        initialDate: date,
        firstDate: DateTime(date.year - 5),
        lastDate: DateTime(date.year + 2),
        helpText: 'Chọn ngày chấm công',
      );
      if (selected == null || !mounted) return;
      date = selected;
    }
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) => _AttendanceEntrySheet(
        api: widget.state.api,
        project: project,
        workers: _workers,
        existing: _summary?.shifts.where((shift) => shift.workDate == dayKey(date)).toList() ?? const [],
        date: date,
      ),
    );
    if (saved == true) {
      widget.state.dataChanged();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Đã lưu bảng chấm công.'), behavior: SnackBarBehavior.floating));
    }
  }

  @override
  Widget build(BuildContext context) {
    final project = widget.state.selectedProject;
    if (project == null) {
      return const Padding(padding: EdgeInsets.all(20), child: EmptyPanel(title: 'Chưa có công trình', message: 'Chọn công trình để xem lịch chấm công.', icon: Icons.event_busy_outlined));
    }
    final shifts = _summary?.shifts ?? const <AttendanceRecord>[];
    final dateKey = _selectedDate == null ? '' : dayKey(_selectedDate!);
    final daily = shifts.where((shift) => shift.workDate == dateKey).toList()
      ..sort((a, b) => (_workerName(a.workerId)).compareTo(_workerName(b.workerId)));
    final workerMap = {for (final worker in _workers) worker.id: worker};
    return RefreshIndicator(
      onRefresh: _load,
      color: green,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(18, 8, 18, 24),
        children: [
          Row(children: [
            Expanded(child: Text('Chấm công theo ngày', style: Theme.of(context).textTheme.titleMedium?.copyWith(color: ink, fontWeight: FontWeight.w800))),
            Text('${shifts.length} bản ghi', style: const TextStyle(color: muted, fontSize: 11, fontWeight: FontWeight.w600)),
          ]),
          if (!project.settled) ...[
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: _AttendanceAction(icon: Icons.today_outlined, title: 'Hôm nay', subtitle: 'Mở bảng nhanh', onTap: () => _openAttendance(chooseDate: false))),
              const SizedBox(width: 10),
              Expanded(child: _AttendanceAction(icon: Icons.playlist_add_check_circle_outlined, title: 'Chấm hàng loạt', subtitle: 'Chọn ngày khác', onTap: () => _openAttendance(chooseDate: true))),
            ]),
          ] else ...[
            const SizedBox(height: 10),
            Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: const Color(0xFFF0F1EF), borderRadius: BorderRadius.circular(14)), child: const Row(children: [Icon(Icons.lock_outline, size: 17, color: muted), SizedBox(width: 8), Expanded(child: Text('Công trình đã quyết toán · Chấm công chỉ xem', style: TextStyle(color: muted, fontSize: 12, fontWeight: FontWeight.w600)))])),
          ],
          if (_error != null) ...[const SizedBox(height: 12), ErrorNotice(message: _error!, onRetry: _load)],
          const SectionHeading('Lịch tháng'),
          if (_loading && _summary == null)
            const Padding(padding: EdgeInsets.symmetric(vertical: 20), child: Center(child: CircularProgressIndicator(color: green)))
          else
            CalendarMonthView(
              month: _month,
              dayLabels: _calendarLabels(shifts),
              selectedDate: _selectedDate,
              onMonthChanged: (month) => setState(() { _month = month; _selectedDate = null; }),
              onDateSelected: (date) => setState(() => _selectedDate = date),
            ),
          const SectionHeading('Chi tiết ngày', action: null),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 12),
            decoration: BoxDecoration(color: mint, borderRadius: BorderRadius.circular(14)),
            child: Row(children: [
              const Icon(Icons.calendar_month_outlined, size: 17, color: green),
              const SizedBox(width: 8),
              Expanded(child: Text(_selectedDate == null ? 'Chọn một ngày trên lịch' : formatDate(dateKey), style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 12))),
              Text('${daily.length} người · ${formatUnits(daily.fold<double>(0, (sum, record) => sum + record.units))} công', style: const TextStyle(color: green, fontSize: 11, fontWeight: FontWeight.w800)),
            ]),
          ),
          if (daily.isEmpty)
            const Padding(padding: EdgeInsets.only(top: 11), child: EmptyPanel(title: 'Chưa có chấm công', message: 'Chọn ngày khác hoặc bắt đầu nhập bảng chấm công.'))
          else
            ...daily.map((record) {
              final worker = workerMap[record.workerId];
              return _AttendanceRow(workerName: worker?.name ?? _workerName(record.workerId), record: record);
            }),
          if (_summary != null && _summary!.shifts.isEmpty && !_loading) ...[
            const SizedBox(height: 15),
            const EmptyPanel(title: 'Chưa có bản ghi', message: 'Bắt đầu ghi nhận công theo ngày để xem tổng hợp theo tháng.'),
          ],
        ],
      ),
    );
  }

  String _workerName(String workerId) {
    for (final worker in _workers) {
      if (worker.id == workerId) return worker.name;
    }
    return 'Nhân công';
  }
}

class _AttendanceAction extends StatelessWidget {
  const _AttendanceAction({required this.icon, required this.title, required this.subtitle, required this.onTap});
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(17),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(17),
          child: Container(
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(border: Border.all(color: line), borderRadius: BorderRadius.circular(17)),
            child: Row(children: [
              Container(width: 38, height: 38, decoration: BoxDecoration(color: mint, borderRadius: BorderRadius.circular(12)), child: Icon(icon, color: green, size: 20)),
              const SizedBox(width: 9),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title, style: const TextStyle(color: ink, fontSize: 12, fontWeight: FontWeight.w800)), const SizedBox(height: 3), Text(subtitle, style: const TextStyle(color: muted, fontSize: 10))])),
            ]),
          ),
        ),
      );
}

class _AttendanceRow extends StatelessWidget {
  const _AttendanceRow({required this.workerName, required this.record});
  final String workerName;
  final AttendanceRecord record;

  @override
  Widget build(BuildContext context) {
    final unitLabel = record.units == 0 ? 'Nghỉ' : '${formatUnits(record.units)} công';
    return Container(
      margin: const EdgeInsets.only(top: 8),
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 11),
      decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(15)),
      child: Row(children: [
        CircleAvatar(radius: 18, backgroundColor: canvas, child: Text(initials(workerName), style: const TextStyle(color: green, fontSize: 10, fontWeight: FontWeight.w800))),
        const SizedBox(width: 10),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(workerName, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontSize: 12, fontWeight: FontWeight.w800)),
          Text(record.note.isEmpty ? 'Đã ghi nhận · ${shortDate(record.workDate)}' : record.note, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 10)),
        ])),
        Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6), decoration: BoxDecoration(color: record.units == 0 ? canvas : mint, borderRadius: BorderRadius.circular(10)), child: Text(unitLabel, style: TextStyle(color: record.units == 0 ? muted : green, fontSize: 10, fontWeight: FontWeight.w800))),
      ]),
    );
  }
}

class _AttendanceEntrySheet extends StatefulWidget {
  const _AttendanceEntrySheet({required this.api, required this.project, required this.workers, required this.existing, required this.date});
  final ApiService api;
  final Project project;
  final List<Worker> workers;
  final List<AttendanceRecord> existing;
  final DateTime date;

  @override
  State<_AttendanceEntrySheet> createState() => _AttendanceEntrySheetState();
}

class _AttendanceEntrySheetState extends State<_AttendanceEntrySheet> {
  late final Map<String, double> _units;
  late final Map<String, TextEditingController> _notes;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final existing = {for (final record in widget.existing) record.workerId: record};
    _units = {for (final worker in widget.workers) worker.id: existing[worker.id]?.units ?? 1};
    _notes = {for (final worker in widget.workers) worker.id: TextEditingController(text: existing[worker.id]?.note ?? '')};
  }

  @override
  void dispose() {
    for (final controller in _notes.values) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    setState(() { _saving = true; _error = null; });
    try {
      await widget.api.batchAttendance(
        projectId: widget.project.id,
        replace: true,
        records: widget.workers.map((worker) => <String, dynamic>{
              'workerId': worker.id,
              'workDate': dayKey(widget.date),
              'units': _units[worker.id] ?? 0,
              'note': _notes[worker.id]!.text.trim(),
            }).toList(),
      );
      if (mounted) Navigator.pop(context, true);
    } on ApiException catch (error) {
      setState(() { _error = error.message; _saving = false; });
    }
  }

  @override
  Widget build(BuildContext context) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(18, 0, 18, 20 + MediaQuery.viewInsetsOf(context).bottom),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Bảng chấm công · ${formatDate(dayKey(widget.date))}', style: Theme.of(context).textTheme.titleLarge?.copyWith(color: ink, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            const Text('Chọn công nhật cho từng người. Bản ghi trong ngày sẽ được cập nhật.', style: TextStyle(color: muted, fontSize: 11)),
            if (_error != null) ...[const SizedBox(height: 9), ErrorNotice(message: _error!)],
            const SizedBox(height: 10),
            if (widget.workers.isEmpty)
              const EmptyPanel(title: 'Chưa có nhân công trong công trình', message: 'Thêm nhân công trước khi chấm công.', icon: Icons.groups_outlined)
            else
              ConstrainedBox(
                constraints: const BoxConstraints(maxHeight: 410),
                child: ListView(
                  shrinkWrap: true,
                  children: widget.workers.map((worker) => Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.all(11),
                        decoration: BoxDecoration(color: canvas, borderRadius: BorderRadius.circular(15)),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Row(children: [
                            Expanded(child: Text(worker.name, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 12))),
                            Text(worker.role, style: const TextStyle(color: muted, fontSize: 10)),
                          ]),
                          const SizedBox(height: 7),
                          Wrap(spacing: 6, children: [
                            _UnitChip(label: 'Cả ngày', selected: _units[worker.id] == 1, onTap: () => setState(() => _units[worker.id] = 1)),
                            _UnitChip(label: 'Nửa ngày', selected: _units[worker.id] == .5, onTap: () => setState(() => _units[worker.id] = .5)),
                            _UnitChip(label: 'Nghỉ', selected: _units[worker.id] == 0, onTap: () => setState(() => _units[worker.id] = 0)),
                          ]),
                          const SizedBox(height: 7),
                          TextField(controller: _notes[worker.id], decoration: const InputDecoration(hintText: 'Ghi chú (không bắt buộc)', isDense: true, contentPadding: EdgeInsets.symmetric(horizontal: 11, vertical: 9))),
                        ]),
                      )).toList(),
                ),
              ),
            const SizedBox(height: 10),
            if (widget.workers.isNotEmpty)
              SizedBox(width: double.infinity, height: 48, child: FilledButton(onPressed: _saving ? null : _save, child: _saving ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('Lưu bảng chấm công'))),
          ]),
        ),
      );
}

class _UnitChip extends StatelessWidget {
  const _UnitChip({required this.label, required this.selected, required this.onTap});
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => ChoiceChip(
        label: Text(label),
        selected: selected,
        onSelected: (_) => onTap(),
        selectedColor: mint,
        backgroundColor: Colors.white,
        side: BorderSide(color: selected ? const Color(0xFFB6DCCA) : line),
        labelStyle: TextStyle(color: selected ? green : muted, fontSize: 10, fontWeight: FontWeight.w700),
        visualDensity: VisualDensity.compact,
        showCheckmark: false,
      );
}
