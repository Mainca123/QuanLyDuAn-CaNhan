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
      if (mounted) {
        setState(() {
          _summary = null;
          _workers = const [];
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
      if (mounted) {
        setState(() {
          _error = error.message;
          _loading = false;
        });
      }
    }
  }

  Map<String, String> _calendarLabels(List<AttendanceRecord> shifts) {
    final totals = <String, double>{};
    for (final shift in shifts) {
      totals[shift.workDate] = (totals[shift.workDate] ?? 0) + shift.units;
    }
    return totals.map((date, total) => MapEntry(date, '${formatUnits(total)}c'));
  }

  Future<void> _openAttendance({required bool chooseDate, DateTime? presetDate}) async {
    final project = widget.state.selectedProject;
    if (project == null) return;
    DateTime date = presetDate ?? DateTime.now();
    if (chooseDate) {
      final selected = await pickVietnameseDate(
        context: context,
        initialDate: _selectedDate ?? date,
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
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (context) => AttendanceEntrySheet(
        api: widget.state.api,
        project: project,
        workers: _workers,
        existing: _summary?.shifts.where((shift) => shift.workDate == dayKey(date)).toList() ?? const [],
        date: date,
      ),
    );
    if (saved == true) {
      setState(() {
        _selectedDate = date;
        _month = DateTime(date.year, date.month, 1);
      });
      widget.state.dataChanged();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã lưu bảng chấm công.'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }

  Future<void> _openMultiDayAttendance() async {
    final project = widget.state.selectedProject;
    if (project == null) return;
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (context) => _MultiDayAttendanceSheet(
        api: widget.state.api,
        project: project,
        workers: _workers,
        initialDate: _selectedDate ?? DateTime.now(),
      ),
    );
    if (saved == true) {
      widget.state.dataChanged();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã lưu chấm công nhiều ngày.'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final project = widget.state.selectedProject;
    if (project == null) {
      return ListView(
        padding: const EdgeInsets.all(14),
        children: [
          const Text('Chấm công', style: TextStyle(color: ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.5)),
          const SizedBox(height: 10),
          if (widget.state.projects.isNotEmpty)
            SelectProjectPrompt(state: widget.state)
          else
            const EmptyPanel(title: 'Chưa có công trình', message: 'Chọn công trình để xem lịch chấm công.', icon: Icons.event_busy_outlined),
        ],
      );
    }
    final shifts = _summary?.shifts ?? const <AttendanceRecord>[];
    final dateKey = _selectedDate == null ? '' : dayKey(_selectedDate!);
    final daily = shifts.where((shift) => shift.workDate == dateKey).toList()
      ..sort((a, b) => _workerName(a.workerId).compareTo(_workerName(b.workerId)));
    final dailyUnits = daily.fold<double>(0, (sum, record) => sum + record.units);
    final workerMap = {for (final worker in _workers) worker.id: worker};

    return RefreshIndicator(
      onRefresh: _load,
      color: green,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
        children: [
          const Text('Chấm công', style: TextStyle(color: ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.5)),
          const SizedBox(height: 10),
          ProjectBanner(state: widget.state, project: project, compact: true),
          StartEarlyBanner(project: project, state: widget.state),
          const SizedBox(height: 12),
          if (!project.settled)
            Row(
              children: [
                Expanded(
                  child: FilledButton.icon(
                    onPressed: () => _openAttendance(chooseDate: false),
                    icon: const Icon(Icons.check_rounded, size: 17),
                    label: const Text('Chấm công ngay', maxLines: 1, overflow: TextOverflow.ellipsis),
                  ),
                ),
                const SizedBox(width: 9),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _openMultiDayAttendance,
                    icon: const Icon(Icons.calendar_month_outlined, size: 17, color: green),
                    label: const Text('Chấm nhiều ngày', maxLines: 1, overflow: TextOverflow.ellipsis),
                  ),
                ),
              ],
            )
          else
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: const Color(0xFFEFF2EF), borderRadius: BorderRadius.circular(12), border: Border.all(color: line)),
              child: const Row(
                children: [
                  Icon(Icons.lock_outline_rounded, size: 18, color: muted),
                  SizedBox(width: 8),
                  Expanded(child: Text('Công trình đã quyết toán · Lịch chấm công chỉ xem', style: TextStyle(color: muted, fontSize: 13, fontWeight: FontWeight.w600))),
                ],
              ),
            ),
          if (_error != null) ...[const SizedBox(height: 12), ErrorNotice(message: _error!, onRetry: _load)],
          const SizedBox(height: 14),
          if (_loading && _summary == null)
            const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: Center(child: CircularProgressIndicator(color: green)))
          else
            CalendarMonthView(
              month: _month,
              dayLabels: _calendarLabels(shifts),
              selectedDate: _selectedDate,
              onMonthChanged: (month) => setState(() {
                _month = month;
                _selectedDate = null;
              }),
              onDateSelected: (date) => setState(() => _selectedDate = date),
            ),
          const SizedBox(height: 14),
          WebPanel(
            title: _selectedDate == null ? 'Chi tiết ngày' : 'Ngày ${formatDate(dateKey)}',
            subtitle: _selectedDate == null ? 'Chạm vào một ngày trên lịch' : '${daily.length} người · ${formatUnits(dailyUnits)} công',
            icon: Icons.fact_check_outlined,
            trailing: !project.settled && _selectedDate != null
                ? TextButton(
                    onPressed: () => _openAttendance(chooseDate: false, presetDate: _selectedDate),
                    style: TextButton.styleFrom(foregroundColor: green, visualDensity: VisualDensity.compact),
                    child: const Text('Chỉnh sửa', style: TextStyle(fontWeight: FontWeight.w700)),
                  )
                : null,
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                if (daily.isEmpty)
                  const Padding(
                    padding: EdgeInsets.fromLTRB(14, 12, 14, 18),
                    child: Text('Chưa có bản ghi chấm công trong ngày này.', style: TextStyle(color: muted, fontSize: 13.5)),
                  )
                else ...[
                  ...daily.asMap().entries.map((entry) {
                    final idx = entry.key;
                    final record = entry.value;
                    final worker = workerMap[record.workerId];
                    final workerName = worker?.name ?? _workerName(record.workerId);
                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      decoration: const BoxDecoration(border: Border(top: BorderSide(color: line))),
                      child: Row(
                        children: [
                          AvatarBadge(name: workerName, avatarUrl: worker?.avatarUrl ?? '', index: idx, size: 38),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(workerName, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontSize: 14, fontWeight: FontWeight.w700)),
                                if (record.note.isNotEmpty) ...[
                                  const SizedBox(height: 2),
                                  Text(record.note, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 12)),
                                ],
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          record.units == 0
                              ? StatusPill.neutral('Nghỉ')
                              : StatusPill(label: '${formatUnits(record.units)} công'),
                        ],
                      ),
                    );
                  }),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                    decoration: const BoxDecoration(
                      color: Color(0xFFF4F8F3),
                      border: Border(top: BorderSide(color: line)),
                      borderRadius: BorderRadius.vertical(bottom: Radius.circular(15)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Tổng công trong ngày', style: TextStyle(color: muted, fontSize: 13, fontWeight: FontWeight.w600)),
                        Text('${formatUnits(dailyUnits)} công', style: const TextStyle(color: ink, fontSize: 14, fontWeight: FontWeight.w800)),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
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

class AttendanceEntrySheet extends StatefulWidget {
  const AttendanceEntrySheet({super.key, required this.api, required this.project, required this.workers, required this.existing, required this.date});
  final ApiService api;
  final Project project;
  final List<Worker> workers;
  final List<AttendanceRecord> existing;
  final DateTime date;

  @override
  State<AttendanceEntrySheet> createState() => _AttendanceEntrySheetState();
}

class _AttendanceEntrySheetState extends State<AttendanceEntrySheet> {
  late final Map<String, double> _units;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final existing = {for (final record in widget.existing) record.workerId: record};
    _units = {for (final worker in widget.workers) worker.id: existing[worker.id]?.units ?? 1};
  }

  Future<void> _save() async {
    final workDate = dayKey(widget.date);
    if (widget.project.startDate.isNotEmpty && workDate.compareTo(widget.project.startDate) < 0) {
      setState(() {
        _error = 'Không thể chấm công trước ngày khởi công (${formatDate(widget.project.startDate)}). Hãy bấm "Khởi công ngay" nếu dự án bắt đầu sớm.';
      });
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.api.batchAttendance(
        projectId: widget.project.id,
        replace: true,
        records: widget.workers
            .map((worker) => <String, dynamic>{
                  'workerId': worker.id,
                  'workDate': dayKey(widget.date),
                  'units': _units[worker.id] ?? 0,
                  'note': '',
                })
            .toList(),
      );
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
          padding: EdgeInsets.fromLTRB(16, 0, 16, 20 + MediaQuery.viewInsetsOf(context).bottom),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Chấm công · ${formatDate(dayKey(widget.date))}', style: const TextStyle(color: ink, fontSize: 19, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              const Text('Chọn mức công nhật cho từng nhân công trong công trình.', style: TextStyle(color: muted, fontSize: 13)),
              if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
              const SizedBox(height: 12),
              if (widget.workers.isEmpty)
                const EmptyPanel(title: 'Chưa có nhân công trong công trình', message: 'Hãy thêm nhân công vào công trình trước khi chấm công.', icon: Icons.groups_outlined)
              else
                ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 410),
                  child: ListView.builder(
                    shrinkWrap: true,
                    itemCount: widget.workers.length,
                    itemBuilder: (context, idx) {
                      final worker = widget.workers[idx];
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(11),
                        decoration: BoxDecoration(color: canvas, borderRadius: BorderRadius.circular(12), border: Border.all(color: line)),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                AvatarBadge(name: worker.name, avatarUrl: worker.avatarUrl, index: idx, size: 38),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(worker.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 14)),
                                      if (worker.role.isNotEmpty)
                                        Text(worker.role, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 12)),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 8,
                              runSpacing: 6,
                              children: [
                                _UnitChip(label: 'Cả ngày (1)', selected: _units[worker.id] == 1, onTap: () => setState(() => _units[worker.id] = 1)),
                                _UnitChip(label: 'Nửa ngày (0.5)', selected: _units[worker.id] == 0.5, onTap: () => setState(() => _units[worker.id] = 0.5)),
                                _UnitChip(label: 'Nghỉ (0)', selected: _units[worker.id] == 0, onTap: () => setState(() => _units[worker.id] = 0)),
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ),
              const SizedBox(height: 12),
              if (widget.workers.isNotEmpty)
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _saving ? null : _save,
                    child: _saving
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : const Text('Lưu bảng chấm công'),
                  ),
                ),
            ],
          ),
        ),
      );
}

class _MultiDayAttendanceSheet extends StatefulWidget {
  const _MultiDayAttendanceSheet({
    required this.api,
    required this.project,
    required this.workers,
    required this.initialDate,
  });

  final ApiService api;
  final Project project;
  final List<Worker> workers;
  final DateTime initialDate;

  @override
  State<_MultiDayAttendanceSheet> createState() => _MultiDayAttendanceSheetState();
}

class _MultiDayAttendanceSheetState extends State<_MultiDayAttendanceSheet> {
  late DateTime _month;
  late final Set<String> _selectedDates;
  late final Set<String> _selectedWorkers;
  double _unit = 1;
  bool _saving = false;
  String? _datesError;
  String? _workersError;
  String? _error;

  @override
  void initState() {
    super.initState();
    _month = DateTime(widget.initialDate.year, widget.initialDate.month, 1);
    _selectedDates = {dayKey(widget.initialDate)};
    _selectedWorkers = widget.workers.map((w) => w.id).toSet();
  }

  Future<void> _save() async {
    setState(() {
      _datesError = _selectedDates.isEmpty ? 'Không được bỏ trống' : null;
      _workersError = _selectedWorkers.isEmpty ? 'Không được bỏ trống' : null;
    });
    if (_datesError != null || _workersError != null) return;

    final sortedDates = _selectedDates.toList()..sort();
    if (widget.project.startDate.isNotEmpty &&
        sortedDates.any((d) => d.compareTo(widget.project.startDate) < 0)) {
      setState(() {
        _datesError = 'Không thể chấm công trước ngày khởi công (${formatDate(widget.project.startDate)}).';
      });
      return;
    }
    final records = <Map<String, dynamic>>[];
    for (final d in sortedDates) {
      for (final wId in _selectedWorkers) {
        records.add({'workerId': wId, 'workDate': d, 'units': _unit, 'note': ''});
      }
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.api.batchAttendance(
        projectId: widget.project.id,
        replace: false,
        records: records,
      );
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
    final first = DateTime(_month.year, _month.month, 1);
    final leading = (first.weekday + 6) % 7;
    final daysInMonth = DateTime(_month.year, _month.month + 1, 0).day;
    final cells = ((leading + daysInMonth + 6) ~/ 7) * 7;
    const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

    return SafeArea(
      child: SizedBox(
        height: MediaQuery.sizeOf(context).height * 0.88,
        child: Column(
          children: [
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                children: [
                  const Text('Chấm công nhiều ngày', style: TextStyle(color: ink, fontSize: 19, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 3),
                  const Text('Chọn nhiều ngày và nhiều nhân công để chấm cùng lúc.', style: TextStyle(color: muted, fontSize: 12.5)),
                  if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(child: Text('1. Chọn ngày * (${_selectedDates.length} ngày)', style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 14))),
                      IconButton(
                        onPressed: () => setState(() => _month = DateTime(_month.year, _month.month - 1, 1)),
                        icon: const Icon(Icons.chevron_left_rounded, color: ink),
                        visualDensity: VisualDensity.compact,
                      ),
                      Text('Tháng ${_month.month}/${_month.year}', style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13)),
                      IconButton(
                        onPressed: () => setState(() => _month = DateTime(_month.year, _month.month + 1, 1)),
                        icon: const Icon(Icons.chevron_right_rounded, color: ink),
                        visualDensity: VisualDensity.compact,
                      ),
                    ],
                  ),
                  Row(
                    children: weekDays
                        .map((d) => Expanded(child: Center(child: Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: Text(d, style: const TextStyle(color: muted, fontSize: 11.5, fontWeight: FontWeight.w700))))))
                        .toList(),
                  ),
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: cells,
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 7, mainAxisExtent: 38, crossAxisSpacing: 4, mainAxisSpacing: 4),
                    itemBuilder: (context, index) {
                      final day = index - leading + 1;
                      if (day < 1 || day > daysInMonth) return const SizedBox.shrink();
                      final key = dayKey(DateTime(_month.year, _month.month, day));
                      final selected = _selectedDates.contains(key);
                      return InkWell(
                        borderRadius: BorderRadius.circular(8),
                        onTap: () => setState(() {
                          if (selected) {
                            _selectedDates.remove(key);
                          } else {
                            _selectedDates.add(key);
                          }
                          _datesError = null;
                        }),
                        child: Container(
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: selected ? green : const Color(0xFFF8FAF7),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: selected ? green : const Color(0xFFE1EAE2)),
                          ),
                          child: Text('$day', style: TextStyle(color: selected ? Colors.white : ink, fontWeight: FontWeight.w700, fontSize: 13)),
                        ),
                      );
                    },
                  ),
                  if (_datesError != null)
                    Padding(padding: const EdgeInsets.only(top: 6), child: Text(_datesError!, style: const TextStyle(color: red, fontSize: 12, fontWeight: FontWeight.w600))),
                  const SizedBox(height: 14),
                  const Text('2. Mức công áp dụng *', style: TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 14)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      _UnitChip(label: 'Cả ngày (1)', selected: _unit == 1, onTap: () => setState(() => _unit = 1)),
                      _UnitChip(label: 'Nửa ngày (0.5)', selected: _unit == 0.5, onTap: () => setState(() => _unit = 0.5)),
                      _UnitChip(label: 'Nghỉ (0)', selected: _unit == 0, onTap: () => setState(() => _unit = 0)),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(child: Text('3. Chọn nhân công * (${_selectedWorkers.length}/${widget.workers.length})', style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 14))),
                      TextButton(
                        onPressed: () => setState(() {
                          if (_selectedWorkers.length == widget.workers.length) {
                            _selectedWorkers.clear();
                          } else {
                            _selectedWorkers.addAll(widget.workers.map((w) => w.id));
                          }
                          _workersError = null;
                        }),
                        style: TextButton.styleFrom(foregroundColor: green, visualDensity: VisualDensity.compact),
                        child: Text(_selectedWorkers.length == widget.workers.length ? 'Bỏ chọn' : 'Chọn tất cả', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                      ),
                    ],
                  ),
                  if (_workersError != null)
                    Padding(padding: const EdgeInsets.only(bottom: 6), child: Text(_workersError!, style: const TextStyle(color: red, fontSize: 12, fontWeight: FontWeight.w600))),
                  ...widget.workers.asMap().entries.map((entry) {
                    final idx = entry.key;
                    final w = entry.value;
                    final checked = _selectedWorkers.contains(w.id);
                    return CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      value: checked,
                      activeColor: green,
                      controlAffinity: ListTileControlAffinity.leading,
                      secondary: AvatarBadge(name: w.name, avatarUrl: w.avatarUrl, index: idx, size: 36),
                      title: Text(w.name, style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 14)),
                      subtitle: Text(w.role.isEmpty ? 'Nhân công' : w.role, style: const TextStyle(color: muted, fontSize: 12)),
                      onChanged: (v) => setState(() {
                        if (v == true) {
                          _selectedWorkers.add(w.id);
                        } else {
                          _selectedWorkers.remove(w.id);
                        }
                        _workersError = null;
                      }),
                    );
                  }),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              child: SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _saving ? null : _save,
                  child: _saving
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Text('Lưu cho ${_selectedWorkers.length} người × ${_selectedDates.length} ngày'),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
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
        selectedColor: const Color(0xFFE8F1E8),
        backgroundColor: Colors.white,
        side: BorderSide(color: selected ? const Color(0xFF93BC98) : line),
        labelStyle: TextStyle(color: selected ? const Color(0xFF215740) : muted, fontSize: 12, fontWeight: FontWeight.w700),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        showCheckmark: false,
      );
}
