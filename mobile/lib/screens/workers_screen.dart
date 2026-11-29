import 'dart:async';

import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../widgets/common.dart';

class WorkersScreen extends StatefulWidget {
  const WorkersScreen({super.key, required this.state});
  final AppState state;

  @override
  State<WorkersScreen> createState() => _WorkersScreenState();
}

class _WorkersScreenState extends State<WorkersScreen> {
  final _search = TextEditingController();
  Timer? _debounce;
  List<Worker> _workers = const [];
  String? _projectFilter;
  bool _loading = false;
  String? _error;
  String? _loadedProject;

  @override
  void initState() {
    super.initState();
    _projectFilter = widget.state.selectedProjectId;
    _loadedProject = widget.state.selectedProjectId;
    widget.state.addListener(_onStateChanged);
    _load();
  }

  @override
  void dispose() {
    widget.state.removeListener(_onStateChanged);
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  void _onStateChanged() {
    if (_loadedProject != widget.state.selectedProjectId) {
      _loadedProject = widget.state.selectedProjectId;
      _projectFilter = _loadedProject;
      _load();
    }
  }

  void _searchChanged(String _) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 250), _load);
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final result = await widget.state.api.getWorkers(query: _search.text, projectId: _projectFilter);
      if (!mounted) return;
      setState(() { _workers = result; _loading = false; });
    } on ApiException catch (error) {
      if (mounted) setState(() { _error = error.message; _loading = false; });
    }
  }

  Future<void> _openDetail(Worker worker) async {
    try {
      final detail = await widget.state.api.getWorkerDetail(worker.id);
      if (!mounted) return;
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        showDragHandle: true,
        builder: (context) => _WorkerDetailSheet(detail: detail),
      );
    } on ApiException catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.message)));
    }
  }

  @override
  Widget build(BuildContext context) => RefreshIndicator(
        onRefresh: _load,
        color: green,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(18, 8, 18, 24),
          children: [
            TextField(
              controller: _search,
              onChanged: _searchChanged,
              textInputAction: TextInputAction.search,
              decoration: InputDecoration(
                hintText: 'Tìm theo tên hoặc công việc',
                prefixIcon: const Icon(Icons.search_rounded),
                suffixIcon: _search.text.isEmpty ? null : IconButton(onPressed: () { _search.clear(); _load(); }, icon: const Icon(Icons.close_rounded)),
              ),
            ),
            const SizedBox(height: 14),
            const Text('LỌC THEO CÔNG TRÌNH', style: TextStyle(color: muted, fontSize: 10, letterSpacing: .8, fontWeight: FontWeight.w800)),
            const SizedBox(height: 9),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(children: [
                _ProjectFilterChip(label: 'Tất cả', selected: _projectFilter == null, onTap: () { setState(() => _projectFilter = null); _load(); }),
                ...widget.state.projects.map((project) => Padding(
                      padding: const EdgeInsets.only(left: 7),
                      child: _ProjectFilterChip(label: project.name, selected: _projectFilter == project.id, onTap: () { setState(() => _projectFilter = project.id); _load(); }),
                    )),
              ]),
            ),
            const SizedBox(height: 14),
            if (_error != null) ErrorNotice(message: _error!, onRetry: _load),
            if (_loading && _workers.isEmpty)
              const Padding(padding: EdgeInsets.all(32), child: Center(child: CircularProgressIndicator(color: green)))
            else if (_workers.isEmpty)
              const EmptyPanel(title: 'Chưa tìm thấy nhân công', message: 'Thử đổi từ khóa hoặc bộ lọc công trình.', icon: Icons.groups_outlined)
            else ...[
              Text('${_workers.length} hồ sơ', style: const TextStyle(color: muted, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 7),
              ..._workers.map((worker) => _WorkerListItem(worker: worker, onTap: () => _openDetail(worker))),
            ],
          ],
        ),
      );
}

class _ProjectFilterChip extends StatelessWidget {
  const _ProjectFilterChip({required this.label, required this.selected, required this.onTap});
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => ChoiceChip(
        label: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
        selected: selected,
        onSelected: (_) => onTap(),
        selectedColor: mint,
        backgroundColor: Colors.white,
        side: BorderSide(color: selected ? const Color(0xFFB6DCCA) : line),
        labelStyle: TextStyle(color: selected ? green : muted, fontSize: 11, fontWeight: FontWeight.w700),
        visualDensity: VisualDensity.compact,
        showCheckmark: false,
      );
}

class _WorkerListItem extends StatelessWidget {
  const _WorkerListItem({required this.worker, required this.onTap});
  final Worker worker;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(17),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(17),
          child: Container(
            margin: const EdgeInsets.only(top: 8),
            padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 11),
            decoration: BoxDecoration(border: Border.all(color: line), borderRadius: BorderRadius.circular(17)),
            child: Row(children: [
              CircleAvatar(radius: 22, backgroundColor: mint, child: Text(initials(worker.name), style: const TextStyle(color: green, fontSize: 13, fontWeight: FontWeight.w800))),
              const SizedBox(width: 11),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(worker.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 13)),
                const SizedBox(height: 3),
                Text([worker.role, worker.phone].where((text) => text.isNotEmpty).join(' · ').isEmpty ? 'Chưa cập nhật thông tin' : [worker.role, worker.phone].where((text) => text.isNotEmpty).join(' · '), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 11)),
              ])),
              const Icon(Icons.chevron_right_rounded, color: Color(0xFF9AA7A2)),
            ]),
          ),
        ),
      );
}

class _WorkerDetailSheet extends StatefulWidget {
  const _WorkerDetailSheet({required this.detail});
  final WorkerDetail detail;

  @override
  State<_WorkerDetailSheet> createState() => _WorkerDetailSheetState();
}

class _WorkerDetailSheetState extends State<_WorkerDetailSheet> {
  late DateTime _month;
  DateTime? _selectedDate;

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _month = DateTime(now.year, now.month, 1);
    _selectedDate = DateTime(now.year, now.month, now.day);
  }

  @override
  Widget build(BuildContext context) {
    final worker = widget.detail.worker;
    final monthShifts = widget.detail.shifts.where((shift) => shift.workDate.startsWith('${_month.year.toString().padLeft(4, '0')}-${_month.month.toString().padLeft(2, '0')}')).toList();
    final totals = <String, double>{};
    for (final shift in monthShifts) {
      totals[shift.workDate] = (totals[shift.workDate] ?? 0) + shift.units;
    }
    final labels = totals.map((date, units) => MapEntry(date, '${formatUnits(units)}c'));
    final selectedKey = _selectedDate == null ? null : dayKey(_selectedDate!);
    final selectedShifts = monthShifts.where((shift) => shift.workDate == selectedKey).toList();
    return SafeArea(
      child: SizedBox(
        height: MediaQuery.sizeOf(context).height * .9,
        child: ListView(
          padding: EdgeInsets.fromLTRB(20, 0, 20, 24 + MediaQuery.viewInsetsOf(context).bottom),
          children: [
            Row(children: [
              CircleAvatar(radius: 27, backgroundColor: mint, child: Text(initials(worker.name), style: const TextStyle(color: green, fontWeight: FontWeight.w800))),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(worker.name, style: Theme.of(context).textTheme.titleLarge?.copyWith(color: ink, fontWeight: FontWeight.w800)),
                Text([worker.role, worker.phone].where((text) => text.isNotEmpty).join(' · ').ifEmpty('Nhân công'), style: const TextStyle(color: muted, fontSize: 12)),
              ])),
            ]),
            const SectionHeading('Công trình đã tham gia'),
            if (widget.detail.projects.isEmpty)
              const EmptyPanel(title: 'Chưa có công trình', message: 'Hồ sơ này chưa có lần chấm công nào.')
            else
              ...widget.detail.projects.map((project) => Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(15)),
                    child: Row(children: [
                      Icon(project.settled ? Icons.verified_outlined : Icons.construction_outlined, color: project.settled ? muted : green, size: 19),
                      const SizedBox(width: 9),
                      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(project.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontSize: 12, fontWeight: FontWeight.w800)),
                        Text(project.settled ? 'Đã quyết toán${project.settledAt.isEmpty ? '' : ' · ${formatDate(project.settledAt)}'}' : 'Đang thi công', style: const TextStyle(color: muted, fontSize: 10)),
                      ])),
                      Text('${formatUnits(project.units)} công', style: const TextStyle(color: green, fontWeight: FontWeight.w800, fontSize: 11)),
                    ]),
                  )),
            const SectionHeading('Lịch chấm công theo tháng'),
            CalendarMonthView(
              month: _month,
              dayLabels: labels,
              selectedDate: _selectedDate,
              onMonthChanged: (month) => setState(() { _month = month; _selectedDate = null; }),
              onDateSelected: (date) => setState(() => _selectedDate = date),
            ),
            const SizedBox(height: 10),
            Text(_selectedDate == null ? 'Các ngày trong tháng' : 'Ngày ${shortDate(dayKey(_selectedDate!))}', style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 13)),
            if (selectedShifts.isEmpty)
              const Padding(padding: EdgeInsets.only(top: 9), child: Text('Không có bản ghi chấm công trong ngày này.', style: TextStyle(color: muted, fontSize: 12)))
            else
              ...selectedShifts.map((shift) => Padding(
                    padding: const EdgeInsets.only(top: 7),
                    child: Row(children: [
                      const Icon(Icons.check_circle_outline, size: 17, color: green),
                      const SizedBox(width: 8),
                      Expanded(child: Text(_projectName(shift.projectId), style: const TextStyle(color: ink, fontSize: 12, fontWeight: FontWeight.w600))),
                      Text('${formatUnits(shift.units)} công', style: const TextStyle(color: green, fontWeight: FontWeight.w800, fontSize: 11)),
                    ]),
                  )),
          ],
        ),
      ),
    );
  }

  String _projectName(String projectId) {
    for (final project in widget.detail.projects) {
      if (project.id == projectId) return project.name;
    }
    return 'Công trình';
  }
}

extension _FallbackString on String {
  String ifEmpty(String fallback) => isEmpty ? fallback : this;
}
