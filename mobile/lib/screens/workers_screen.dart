import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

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
  List<Worker> _workers = const [];
  String? _projectFilter;
  bool _loading = false;
  String? _error;
  String? _loadedProject;
  int _seenRevision = -1;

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
    _search.dispose();
    super.dispose();
  }

  void _onStateChanged() {
    if (_loadedProject != widget.state.selectedProjectId || _seenRevision != widget.state.dataRevision) {
      _loadedProject = widget.state.selectedProjectId;
      _seenRevision = widget.state.dataRevision;
      _projectFilter = _loadedProject;
      _load();
    }
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await widget.state.api.getWorkers(projectId: _projectFilter);
      if (!mounted) return;
      setState(() {
        _workers = result;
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

  List<Worker> get _filteredWorkers {
    final q = normalizeVN(_search.text);
    if (q.isEmpty) return _workers;
    return _workers.where((w) => normalizeVN('${w.name} ${w.role} ${w.phone}').contains(q)).toList();
  }

  Future<bool> _openWorkerForm({Worker? editing}) async {
    final name = TextEditingController(text: editing?.name ?? '');
    final role = TextEditingController(text: editing?.role ?? '');
    final phone = TextEditingController(text: editing?.phone ?? '');
    final picker = ImagePicker();
    XFile? pickedAvatar;
    String currentAvatarUrl = editing?.avatarUrl ?? '';
    final errors = <String, String>{};

    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text(
            editing != null ? 'Sửa nhân công' : 'Thêm nhân công',
            style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 18),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  children: [
                    ClipOval(
                      child: SizedBox(
                        width: 54,
                        height: 54,
                        child: pickedAvatar != null
                            ? Image.file(File(pickedAvatar!.path), width: 54, height: 54, fit: BoxFit.cover, alignment: Alignment.center)
                            : AvatarBadge(name: name.text.isEmpty ? 'NV' : name.text, avatarUrl: currentAvatarUrl, size: 54),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          OutlinedButton.icon(
                            onPressed: () async {
                              final img = await picker.pickImage(source: ImageSource.gallery, imageQuality: 85, maxWidth: 900);
                              if (img != null) setDialogState(() => pickedAvatar = img);
                            },
                            style: OutlinedButton.styleFrom(minimumSize: const Size(0, 36), padding: const EdgeInsets.symmetric(horizontal: 10)),
                            icon: const Icon(Icons.photo_camera_outlined, size: 16, color: green),
                            label: Text(
                              (pickedAvatar != null || currentAvatarUrl.isNotEmpty) ? 'Đổi ảnh' : 'Chọn ảnh',
                              style: const TextStyle(fontSize: 12.5),
                            ),
                          ),
                          if (pickedAvatar != null || currentAvatarUrl.isNotEmpty)
                            TextButton(
                              onPressed: () => setDialogState(() {
                                pickedAvatar = null;
                                currentAvatarUrl = '';
                              }),
                              style: TextButton.styleFrom(foregroundColor: red, visualDensity: VisualDensity.compact),
                              child: const Text('Bỏ ảnh', style: TextStyle(fontSize: 12)),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: name,
                  textCapitalization: TextCapitalization.words,
                  onChanged: (_) => setDialogState(() => errors.remove('name')),
                  decoration: InputDecoration(labelText: 'Họ và tên *', errorText: errors['name']),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: role,
                  onChanged: (_) => setDialogState(() => errors.remove('role')),
                  decoration: InputDecoration(labelText: 'Chức vụ / Công việc *', hintText: 'Ví dụ: Thợ xây, Phụ hồ...', errorText: errors['role']),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: phone,
                  keyboardType: TextInputType.phone,
                  onChanged: (_) => setDialogState(() => errors.remove('phone')),
                  decoration: InputDecoration(labelText: 'Số điện thoại *', hintText: '09xx...', errorText: errors['phone']),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Hủy')),
            FilledButton(
              onPressed: () {
                final next = <String, String>{};
                if (name.text.trim().isEmpty) next['name'] = 'Không được bỏ trống';
                if (role.text.trim().isEmpty) next['role'] = 'Không được bỏ trống';
                if (phone.text.trim().isEmpty) {
                  next['phone'] = 'Không được bỏ trống';
                } else if (!isValidVNPhone(phone.text.trim())) {
                  next['phone'] = 'SĐT không hợp lệ (10 số 03/05/07/08/09)';
                }
                if (next.isNotEmpty) {
                  setDialogState(() {
                    errors
                      ..clear()
                      ..addAll(next);
                  });
                  return;
                }
                Navigator.pop(context, true);
              },
              child: const Text('Lưu'),
            ),
          ],
        ),
      ),
    );
    if (ok != true) {
      name.dispose();
      role.dispose();
      phone.dispose();
      return false;
    }

    try {
      var avatarUrl = currentAvatarUrl;
      if (pickedAvatar != null) {
        avatarUrl = await widget.state.api.uploadReceipt(pickedAvatar!.path);
      }
      if (editing != null) {
        await widget.state.api.updateWorker(
          editing.id,
          name: name.text.trim(),
          role: role.text.trim(),
          phone: phone.text.trim(),
          avatarUrl: avatarUrl,
        );
      } else {
        await widget.state.api.createWorker(
          name: name.text.trim(),
          role: role.text.trim(),
          phone: phone.text.trim(),
          avatarUrl: avatarUrl,
          projectId: _projectFilter,
        );
      }
      await widget.state.refreshProjects();
      widget.state.dataChanged();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(editing != null ? 'Đã cập nhật hồ sơ nhân công.' : 'Đã thêm nhân công mới.'),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
      name.dispose();
      role.dispose();
      phone.dispose();
      return true;
    } on ApiException catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.message)));
      name.dispose();
      role.dispose();
      phone.dispose();
      return false;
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
        backgroundColor: Colors.white,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
        builder: (context) => _WorkerDetailSheet(
          state: widget.state,
          initialDetail: detail,
          onEditWorker: (w) => _openWorkerForm(editing: w),
        ),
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
          padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
          children: [
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Nhân công',
                    style: TextStyle(color: ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.5),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton.icon(
                  onPressed: () => _openWorkerForm(),
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(0, 40),
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    textStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                  icon: const Icon(Icons.add_rounded, size: 17),
                  label: const Text('Thêm nhân công'),
                ),
              ],
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _search,
              onChanged: (_) => setState(() {}),
              textInputAction: TextInputAction.search,
              decoration: InputDecoration(
                hintText: 'Tìm nhân công theo tên...',
                prefixIcon: const Icon(Icons.search_rounded, color: muted),
                suffixIcon: _search.text.isEmpty
                    ? null
                    : IconButton(
                        onPressed: () {
                          _search.clear();
                          setState(() {});
                        },
                        icon: const Icon(Icons.close_rounded, color: muted),
                      ),
              ),
            ),
            const SizedBox(height: 10),
            DropdownButtonFormField<String?>(
              value: _projectFilter,
              isExpanded: true,
              decoration: const InputDecoration(
                labelText: 'Lọc theo dự án',
                prefixIcon: Icon(Icons.apartment_rounded, size: 19, color: green),
                isDense: true,
              ),
              items: [
                const DropdownMenuItem<String?>(value: null, child: Text('Tất cả dự án', overflow: TextOverflow.ellipsis)),
                ...widget.state.projects.map(
                  (project) => DropdownMenuItem<String?>(
                    value: project.id,
                    child: Text(project.name, overflow: TextOverflow.ellipsis),
                  ),
                ),
              ],
              onChanged: (value) {
                setState(() => _projectFilter = value);
                _load();
              },
            ),
            const SizedBox(height: 14),
            if (_error != null) ErrorNotice(message: _error!, onRetry: _load),
            if (_loading && _workers.isEmpty)
              const Padding(padding: EdgeInsets.all(32), child: Center(child: CircularProgressIndicator(color: green)))
            else if (_filteredWorkers.isEmpty)
              const EmptyPanel(
                title: 'Không tìm thấy nhân công phù hợp.',
                message: 'Thử đổi từ khóa, chọn dự án khác hoặc bấm Thêm nhân công.',
                icon: Icons.groups_outlined,
              )
            else
              // Exact Web .worker-list-clean card list
              ..._filteredWorkers.asMap().entries.map((entry) {
                final idx = entry.key;
                final worker = entry.value;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 9),
                  child: Material(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14),
                    child: InkWell(
                      onTap: () => _openDetail(worker),
                      borderRadius: BorderRadius.circular(14),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 12),
                        decoration: BoxDecoration(
                          border: Border.all(color: line),
                          borderRadius: BorderRadius.circular(14),
                          boxShadow: const [BoxShadow(color: Color(0x071D3B28), blurRadius: 3, offset: Offset(0, 1))],
                        ),
                        child: Row(
                          children: [
                            AvatarBadge(name: worker.name, avatarUrl: worker.avatarUrl, index: idx, size: 42),
                            const SizedBox(width: 11),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    worker.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 15),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    worker.role.isEmpty ? 'Nhân công' : worker.role,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(color: muted, fontSize: 13),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(Icons.chevron_right_rounded, color: muted, size: 20),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }),
          ],
        ),
      );
}

class _WorkerDetailSheet extends StatefulWidget {
  const _WorkerDetailSheet({
    required this.state,
    required this.initialDetail,
    required this.onEditWorker,
  });

  final AppState state;
  final WorkerDetail initialDetail;
  final Future<bool> Function(Worker worker) onEditWorker;

  @override
  State<_WorkerDetailSheet> createState() => _WorkerDetailSheetState();
}

class _WorkerDetailSheetState extends State<_WorkerDetailSheet> {
  late WorkerDetail _detail;
  late DateTime _month;
  DateTime? _selectedDate;
  String? _calendarProjectId;
  final Map<String, TextEditingController> _rateCtrls = {};
  final Set<String> _savingProjects = {};

  @override
  void initState() {
    super.initState();
    _detail = widget.initialDetail;
    final now = DateTime.now();
    _month = DateTime(now.year, now.month, 1);
    _selectedDate = DateTime(now.year, now.month, now.day);
    _syncRateControllers();
  }

  void _syncRateControllers() {
    for (final p in _detail.projects) {
      final text = p.dailyRate > 0 ? ThousandsSeparatorInputFormatter.formatDigits('${p.dailyRate}') : '';
      if (_rateCtrls.containsKey(p.id)) {
        _rateCtrls[p.id]!.text = text;
      } else {
        _rateCtrls[p.id] = TextEditingController(text: text);
      }
    }
  }

  @override
  void dispose() {
    for (final c in _rateCtrls.values) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _reloadDetail() async {
    try {
      final fresh = await widget.state.api.getWorkerDetail(_detail.worker.id);
      if (!mounted) return;
      setState(() {
        _detail = fresh;
        _syncRateControllers();
      });
    } catch (_) {}
  }

  Future<void> _saveRate(WorkerProjectSummary project) async {
    final rate = int.tryParse(_rateCtrls[project.id]?.text.replaceAll(RegExp(r'[^0-9]'), '') ?? '') ?? 0;
    setState(() => _savingProjects.add(project.id));
    try {
      await widget.state.api.updateWorkerProjectRate(project.id, _detail.worker.id, rate);
      widget.state.dataChanged();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Đã lưu mức công ${formatMoney(rate)} đ/ngày cho ${_detail.worker.name}.'), behavior: SnackBarBehavior.floating),
        );
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), behavior: SnackBarBehavior.floating));
      }
    } finally {
      if (mounted) setState(() => _savingProjects.remove(project.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    final worker = _detail.worker;
    final activeProjects = _detail.projects.where((p) => !p.settled).toList();
    final settledProjects = _detail.projects.where((p) => p.settled).toList();
    final monthPrefix = '${_month.year.toString().padLeft(4, '0')}-${_month.month.toString().padLeft(2, '0')}';
    final filteredShifts = _detail.shifts.where((shift) {
      if (!shift.workDate.startsWith(monthPrefix)) return false;
      if (_calendarProjectId != null && shift.projectId != _calendarProjectId) return false;
      return true;
    }).toList();

    final totals = <String, double>{};
    for (final shift in filteredShifts) {
      totals[shift.workDate] = (totals[shift.workDate] ?? 0) + shift.units;
    }
    final labels = totals.map((date, units) => MapEntry(date, '${formatUnits(units)}c'));
    final selectedKey = _selectedDate == null ? null : dayKey(_selectedDate!);
    final selectedShifts = filteredShifts.where((shift) => shift.workDate == selectedKey).toList();
    final meta = [worker.role.isEmpty ? 'Nhân công' : worker.role, worker.phone].where((t) => t.isNotEmpty).join(' · ');

    return SafeArea(
      child: SizedBox(
        height: MediaQuery.sizeOf(context).height * 0.9,
        child: ListView(
          padding: EdgeInsets.fromLTRB(16, 0, 16, 24 + MediaQuery.viewInsetsOf(context).bottom),
          children: [
            Row(
              children: [
                AvatarBadge(name: worker.name, avatarUrl: worker.avatarUrl, size: 52),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(worker.name, style: const TextStyle(color: ink, fontSize: 18, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 2),
                      Text(meta, style: const TextStyle(color: muted, fontSize: 13)),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                OutlinedButton.icon(
                  onPressed: () async {
                    final saved = await widget.onEditWorker(worker);
                    if (saved) await _reloadDetail();
                  },
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 38),
                    padding: const EdgeInsets.symmetric(horizontal: 11),
                    textStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                  icon: const Icon(Icons.edit_outlined, size: 15, color: green),
                  label: const Text('Sửa'),
                ),
              ],
            ),
            SectionHeading('Dự án đang theo (${activeProjects.length})'),
            if (activeProjects.isEmpty)
              const Text('Không có dự án đang theo.', style: TextStyle(color: muted, fontSize: 13))
            else
              ...activeProjects.map(
                (project) => Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: _calendarProjectId == project.id ? const Color(0xFFF2F9F4) : canvas,
                    border: Border.all(color: _calendarProjectId == project.id ? const Color(0xFF93BC98) : line),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    children: [
                      InkWell(
                        onTap: () => setState(() => _calendarProjectId = project.id),
                        child: Row(
                          children: [
                            const Icon(Icons.apartment_rounded, color: green, size: 19),
                            const SizedBox(width: 9),
                            Expanded(
                              child: Text(project.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontSize: 14, fontWeight: FontWeight.w700)),
                            ),
                            const SizedBox(width: 8),
                            StatusPill(label: '${formatUnits(project.units)} công'),
                          ],
                        ),
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _rateCtrls[project.id],
                              keyboardType: TextInputType.number,
                              inputFormatters: const [ThousandsSeparatorInputFormatter()],
                              decoration: const InputDecoration(
                                labelText: 'Tiền công / ngày (đ)',
                                hintText: '450.000',
                                suffixText: 'đ',
                                isDense: true,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          FilledButton(
                            onPressed: _savingProjects.contains(project.id) ? null : () => _saveRate(project),
                            style: FilledButton.styleFrom(minimumSize: const Size(0, 40), padding: const EdgeInsets.symmetric(horizontal: 12)),
                            child: _savingProjects.contains(project.id)
                                ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                                : const Text('Lưu giá'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            SectionHeading('Dự án đã quyết toán (${settledProjects.length})'),
            if (settledProjects.isEmpty)
              const Text('Không có dự án đã quyết toán.', style: TextStyle(color: muted, fontSize: 13))
            else
              ...settledProjects.map(
                (project) => InkWell(
                  onTap: () => setState(() => _calendarProjectId = project.id),
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: canvas, border: Border.all(color: line), borderRadius: BorderRadius.circular(12)),
                    child: Row(
                      children: [
                        const Icon(Icons.verified_outlined, color: muted, size: 19),
                        const SizedBox(width: 9),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(project.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontSize: 14, fontWeight: FontWeight.w700)),
                              if (project.settledAt.isNotEmpty)
                                Text('Quyết toán: ${formatDate(project.settledAt)}', style: const TextStyle(color: muted, fontSize: 12)),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        StatusPill.neutral('${formatUnits(project.units)} công'),
                      ],
                    ),
                  ),
                ),
              ),
            const SectionHeading('Lịch chấm công theo tháng'),
            if (_detail.projects.isNotEmpty) ...[
              DropdownButtonFormField<String?>(
                value: _calendarProjectId,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Chọn dự án để xem lịch công', isDense: true),
                items: [
                  const DropdownMenuItem<String?>(value: null, child: Text('Tất cả dự án')),
                  ..._detail.projects.map((p) => DropdownMenuItem<String?>(value: p.id, child: Text(p.name, overflow: TextOverflow.ellipsis))),
                ],
                onChanged: (v) => setState(() => _calendarProjectId = v),
              ),
              const SizedBox(height: 10),
            ],
            CalendarMonthView(
              month: _month,
              dayLabels: labels,
              selectedDate: _selectedDate,
              onMonthChanged: (month) => setState(() {
                _month = month;
                _selectedDate = null;
              }),
              onDateSelected: (date) => setState(() => _selectedDate = date),
            ),
            const SizedBox(height: 12),
            Text(
              _selectedDate == null ? 'Chọn ngày trên lịch để xem chi tiết' : 'Ngày ${formatDate(dayKey(_selectedDate!))}',
              style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 14),
            ),
            if (selectedShifts.isEmpty)
              const Padding(
                padding: EdgeInsets.only(top: 6),
                child: Text('Không có bản ghi chấm công trong ngày này.', style: TextStyle(color: muted, fontSize: 13)),
              )
            else
              ...selectedShifts.map(
                (shift) => Container(
                  margin: const EdgeInsets.only(top: 8),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(color: canvas, borderRadius: BorderRadius.circular(10), border: Border.all(color: line)),
                  child: Row(
                    children: [
                      const Icon(Icons.check_circle_outline_rounded, size: 18, color: green),
                      const SizedBox(width: 8),
                      Expanded(child: Text(_projectName(shift.projectId), style: const TextStyle(color: ink, fontSize: 13.5, fontWeight: FontWeight.w600))),
                      StatusPill(label: '${formatUnits(shift.units)} công'),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  String _projectName(String projectId) {
    for (final project in _detail.projects) {
      if (project.id == projectId) return project.name;
    }
    return 'Công trình';
  }
}
