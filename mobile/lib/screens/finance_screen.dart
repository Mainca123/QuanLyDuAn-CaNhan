import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../app_state.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../widgets/common.dart';

class FinanceScreen extends StatefulWidget {
  const FinanceScreen({super.key, required this.state});
  final AppState state;

  @override
  State<FinanceScreen> createState() => _FinanceScreenState();
}

class _FinanceScreenState extends State<FinanceScreen> {
  ProjectSummary? _summary;
  List<ExpenseCategory> _categories = const [];
  List<Worker> _workers = const [];
  String _filter = 'ALL';
  bool _loading = false;
  String? _error;
  String? _loadedProject;
  int _seenRevision = -1;

  static const _filters = <String, String>{'ALL': 'Tất cả', 'EXPENSE': 'Chi phí', 'ADVANCE': 'Tạm ứng', 'OUTLAY': 'Chi hộ'};

  @override
  void initState() {
    super.initState();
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
      _load();
    }
  }

  Future<void> _load() async {
    final project = widget.state.selectedProject;
    if (project == null) {
      if (mounted) setState(() { _summary = null; _loading = false; });
      return;
    }
    setState(() { _loading = true; _error = null; });
    try {
      final values = await Future.wait<Object>([
        widget.state.api.getProjectSummary(project.id),
        widget.state.api.getCategories(),
        widget.state.api.getWorkers(projectId: project.id),
      ]);
      if (!mounted || widget.state.selectedProject?.id != project.id) return;
      setState(() {
        _summary = values[0] as ProjectSummary;
        _categories = values[1] as List<ExpenseCategory>;
        _workers = values[2] as List<Worker>;
        _loading = false;
      });
    } on ApiException catch (error) {
      if (mounted) setState(() { _error = error.message; _loading = false; });
    }
  }

  Future<void> _openEntryForm(String type) async {
    final project = widget.state.selectedProject;
    if (project == null || project.settled) return;
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) => _EntryFormSheet(
        api: widget.state.api,
        project: project,
        type: type,
        categories: _categories,
        workers: _workers,
      ),
    );
    if (result == true) {
      widget.state.dataChanged();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Đã lưu giao dịch.'), behavior: SnackBarBehavior.floating));
    }
  }

  Future<void> _deleteEntry(LedgerEntry entry) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Xóa giao dịch này?'),
        content: Text('${entry.title.isEmpty ? _typeLabel(entry.type) : entry.title}\n${formatMoney(entry.amount)} đ · ${formatDate(entry.entryDate)}'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Giữ lại')),
          FilledButton.tonal(onPressed: () => Navigator.pop(context, true), style: FilledButton.styleFrom(foregroundColor: red), child: const Text('Xóa giao dịch')),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      await widget.state.api.deleteEntry(entry.id);
      widget.state.dataChanged();
    } on ApiException catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.message)));
    }
  }

  Future<void> _reimburse(LedgerEntry entry) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Đánh dấu đã hoàn tiền?'),
        content: Text('Ghi nhận chủ thầu đã hoàn ${formatMoney(entry.amount)} đ cho khoản chi hộ này.'),
        actions: [TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Để sau')), FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Xác nhận hoàn'))],
      ),
    );
    if (confirm != true) return;
    try {
      await widget.state.api.reimburseEntry(entry.id);
      widget.state.dataChanged();
    } on ApiException catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final project = widget.state.selectedProject;
    if (project == null) {
      return const Padding(padding: EdgeInsets.all(20), child: EmptyPanel(title: 'Chưa có công trình', message: 'Chọn công trình để theo dõi sổ thu chi.', icon: Icons.account_balance_wallet_outlined));
    }
    final stats = _summary?.stats;
    final entries = (_summary?.entries ?? const <LedgerEntry>[]).where((entry) => _filter == 'ALL' || entry.type == _filter).toList();
    final categoryMap = {for (final category in _categories) category.id: category.name};
    final workerMap = {for (final worker in _workers) worker.id: worker.name};
    return RefreshIndicator(
      onRefresh: _load,
      color: green,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(18, 8, 18, 24),
        children: [
          Row(children: [
            Expanded(child: Text('Tổng quan dòng tiền', style: Theme.of(context).textTheme.titleMedium?.copyWith(color: ink, fontWeight: FontWeight.w800))),
            Text('${_summary?.entries.length ?? 0} giao dịch', style: const TextStyle(color: muted, fontSize: 11, fontWeight: FontWeight.w600)),
          ]),
          if (_error != null) ...[const SizedBox(height: 12), ErrorNotice(message: _error!, onRetry: _load)],
          const SizedBox(height: 12),
          if (_loading && stats == null)
            const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: Center(child: CircularProgressIndicator(color: green)))
          else if (stats != null)
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 9,
              crossAxisSpacing: 9,
              childAspectRatio: 1.68,
              children: [
                KpiTile(compact: true, label: 'Đã sử dụng', value: '${formatMoney(stats.spent)} đ', icon: Icons.trending_up_rounded, color: orange),
                KpiTile(compact: true, label: 'Tạm ứng', value: '${formatMoney(stats.advances)} đ', icon: Icons.payments_outlined, color: const Color(0xFF5576A9)),
                KpiTile(compact: true, label: 'Chi hộ chờ hoàn', value: '${formatMoney(stats.pending)} đ', icon: Icons.hourglass_bottom_rounded, color: red),
                KpiTile(compact: true, label: 'Còn khả dụng', value: '${formatMoney(stats.available)} đ', icon: Icons.savings_outlined),
              ],
            ),
          if (!project.settled) ...[
            const SectionHeading('Tạo giao dịch'),
            Row(children: [
              Expanded(child: _NewEntryAction(icon: Icons.add_shopping_cart_rounded, label: 'Chi phí', onTap: () => _openEntryForm('EXPENSE'))),
              const SizedBox(width: 8),
              Expanded(child: _NewEntryAction(icon: Icons.payments_outlined, label: 'Tạm ứng', onTap: () => _openEntryForm('ADVANCE'))),
              const SizedBox(width: 8),
              Expanded(child: _NewEntryAction(icon: Icons.receipt_long_outlined, label: 'Chi hộ', onTap: () => _openEntryForm('OUTLAY'))),
            ]),
          ] else ...[
            const SizedBox(height: 12),
            Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: const Color(0xFFF0F1EF), borderRadius: BorderRadius.circular(14)), child: const Row(children: [Icon(Icons.lock_outline, size: 17, color: muted), SizedBox(width: 8), Expanded(child: Text('Công trình đã quyết toán · Sổ chi phí chỉ xem', style: TextStyle(color: muted, fontSize: 12, fontWeight: FontWeight.w600)))])),
          ],
          const SectionHeading('Sổ giao dịch'),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(children: _filters.entries.map((filter) => Padding(
                  padding: const EdgeInsets.only(right: 7),
                  child: ChoiceChip(
                    label: Text(filter.value),
                    selected: _filter == filter.key,
                    onSelected: (_) => setState(() => _filter = filter.key),
                    selectedColor: mint,
                    backgroundColor: Colors.white,
                    side: BorderSide(color: _filter == filter.key ? const Color(0xFFB6DCCA) : line),
                    labelStyle: TextStyle(color: _filter == filter.key ? green : muted, fontWeight: FontWeight.w700, fontSize: 11),
                    visualDensity: VisualDensity.compact,
                    showCheckmark: false,
                  ),
                )).toList()),
          ),
          const SizedBox(height: 8),
          if (entries.isEmpty)
            EmptyPanel(title: _summary?.entries.isEmpty == true ? 'Chưa có giao dịch' : 'Không có giao dịch phù hợp', message: project.settled ? 'Chưa có mục nào trong sổ giao dịch.' : 'Dùng các thao tác phía trên để ghi nhận dòng tiền.', icon: Icons.receipt_long_outlined)
          else
            ...entries.map((entry) => _LedgerItem(
                  entry: entry,
                  categoryName: categoryMap[entry.categoryId] ?? 'Không phân loại',
                  workerName: workerMap[entry.workerId],
                  readOnly: project.settled,
                  onDelete: () => _deleteEntry(entry),
                  onReimburse: () => _reimburse(entry),
                )),
        ],
      ),
    );
  }
}

String _typeLabel(String type) => switch (type) {
      'EXPENSE' => 'Chi phí công trình',
      'ADVANCE' => 'Tạm ứng nhân công',
      'OUTLAY' => 'Khoản chi hộ',
      _ => 'Giao dịch',
    };

class _NewEntryAction extends StatelessWidget {
  const _NewEntryAction({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(15),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(15),
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 13, horizontal: 5),
            decoration: BoxDecoration(border: Border.all(color: line), borderRadius: BorderRadius.circular(15)),
            child: Column(children: [Icon(icon, color: green, size: 20), const SizedBox(height: 6), Text(label, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 10))],),
          ),
        ),
      );
}

class _LedgerItem extends StatelessWidget {
  const _LedgerItem({required this.entry, required this.categoryName, required this.workerName, required this.readOnly, required this.onDelete, required this.onReimburse});
  final LedgerEntry entry;
  final String categoryName;
  final String? workerName;
  final bool readOnly;
  final VoidCallback onDelete;
  final VoidCallback onReimburse;

  @override
  Widget build(BuildContext context) {
    final isAdvance = entry.type == 'ADVANCE';
    final isOutlay = entry.type == 'OUTLAY';
    final paid = entry.paidAt.isNotEmpty;
    final accent = isAdvance ? const Color(0xFF5576A9) : isOutlay ? orange : green;
    final title = entry.title.isEmpty ? _typeLabel(entry.type) : entry.title;
    final detail = [
      if (entry.type != 'ADVANCE') categoryName,
      if (workerName != null && workerName!.isNotEmpty) workerName!,
      formatDate(entry.entryDate),
    ].join(' · ');
    return Container(
      margin: const EdgeInsets.only(top: 8),
      padding: const EdgeInsets.fromLTRB(12, 11, 7, 11),
      decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(16)),
      child: Row(children: [
        Container(width: 38, height: 38, decoration: BoxDecoration(color: accent.withOpacity(.1), borderRadius: BorderRadius.circular(12)), child: Icon(isAdvance ? Icons.payments_outlined : isOutlay ? Icons.receipt_long_outlined : Icons.shopping_bag_outlined, color: accent, size: 19)),
        const SizedBox(width: 10),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 12)),
          const SizedBox(height: 3),
          Text(detail, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 9)),
          if (isOutlay) ...[
            const SizedBox(height: 4),
            Text(paid ? 'Đã hoàn ${shortDate(entry.paidAt)}' : 'Chờ hoàn tiền', style: TextStyle(color: paid ? green : orange, fontSize: 9, fontWeight: FontWeight.w700)),
          ],
        ])),
        const SizedBox(width: 7),
        Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Text('${formatMoney(entry.amount)} đ', style: const TextStyle(color: ink, fontSize: 11, fontWeight: FontWeight.w800)),
          if (!readOnly && isOutlay && !paid)
            InkWell(onTap: onReimburse, child: const Padding(padding: EdgeInsets.only(top: 3), child: Text('Hoàn tiền', style: TextStyle(color: green, fontWeight: FontWeight.w800, fontSize: 9))))
          else if (!readOnly)
            InkWell(onTap: onDelete, child: const Padding(padding: EdgeInsets.only(top: 3), child: Text('Xóa', style: TextStyle(color: red, fontWeight: FontWeight.w700, fontSize: 9)))),
        ]),
      ]),
    );
  }
}

class _EntryFormSheet extends StatefulWidget {
  const _EntryFormSheet({required this.api, required this.project, required this.type, required this.categories, required this.workers});
  final ApiService api;
  final Project project;
  final String type;
  final List<ExpenseCategory> categories;
  final List<Worker> workers;

  @override
  State<_EntryFormSheet> createState() => _EntryFormSheetState();
}

class _EntryFormSheetState extends State<_EntryFormSheet> {
  final _title = TextEditingController();
  final _amount = TextEditingController();
  final _note = TextEditingController();
  final _picker = ImagePicker();
  DateTime _date = DateTime.now();
  String? _categoryId;
  String? _workerId;
  XFile? _receipt;
  bool _saving = false;
  String? _error;

  String get _typeTitle => switch (widget.type) {
        'ADVANCE' => 'Ghi tạm ứng',
        'OUTLAY' => 'Ghi khoản chi hộ',
        _ => 'Ghi chi phí',
      };

  @override
  void dispose() {
    _title.dispose();
    _amount.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _chooseDate() async {
    final date = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime(_date.year - 5),
      lastDate: DateTime(_date.year + 2),
      helpText: 'Chọn ngày giao dịch',
    );
    if (date != null) setState(() => _date = date);
  }

  Future<void> _pickReceipt() async {
    final image = await _picker.pickImage(source: ImageSource.gallery, imageQuality: 88, maxWidth: 1800);
    if (image != null) setState(() => _receipt = image);
  }

  Future<void> _save() async {
    final amount = int.tryParse(_amount.text.replaceAll(RegExp(r'[^0-9]'), '')) ?? 0;
    if (amount <= 0) {
      setState(() => _error = 'Nhập số tiền hợp lệ.');
      return;
    }
    if (widget.type != 'ADVANCE' && _title.text.trim().isEmpty) {
      setState(() => _error = 'Nhập nội dung giao dịch.');
      return;
    }
    if (widget.type == 'ADVANCE' && _workerId == null) {
      setState(() => _error = 'Chọn nhân công nhận tạm ứng.');
      return;
    }
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Xác nhận lưu giao dịch'),
        content: Text('${_title.text.trim().isEmpty ? _typeTitle : _title.text.trim()}\n${formatMoney(amount)} đ · ${formatDate(dayKey(_date))}'),
        actions: [TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Kiểm tra lại')), FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Lưu giao dịch'))],
      ),
    );
    if (confirm != true) return;
    setState(() { _saving = true; _error = null; });
    try {
      var receiptUrl = '';
      if (_receipt != null) receiptUrl = await widget.api.uploadReceipt(_receipt!.path);
      await widget.api.createEntry({
        'projectId': widget.project.id,
        'type': widget.type,
        'title': _title.text.trim(),
        'amount': amount,
        'entryDate': dayKey(_date),
        'categoryId': widget.type == 'ADVANCE' ? null : _categoryId,
        'workerId': widget.type == 'EXPENSE' ? null : _workerId,
        'paidAt': '',
        'receiptUrl': receiptUrl,
        'note': _note.text.trim(),
      });
      if (mounted) Navigator.pop(context, true);
    } on ApiException catch (error) {
      setState(() { _error = error.message; _saving = false; });
    }
  }

  @override
  Widget build(BuildContext context) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(19, 0, 19, 18 + MediaQuery.viewInsetsOf(context).bottom),
          child: SingleChildScrollView(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
              Text(_typeTitle, style: Theme.of(context).textTheme.titleLarge?.copyWith(color: ink, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(widget.project.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 12)),
              if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
              const SizedBox(height: 11),
              if (widget.type != 'ADVANCE') ...[
                TextField(controller: _title, textCapitalization: TextCapitalization.sentences, decoration: const InputDecoration(labelText: 'Nội dung giao dịch *', hintText: 'Ví dụ: Mua vật liệu xây dựng')),
                const SizedBox(height: 10),
                DropdownButtonFormField<String?>(
                  value: _categoryId,
                  decoration: const InputDecoration(labelText: 'Danh mục'),
                  items: [
                    const DropdownMenuItem<String?>(value: null, child: Text('Không phân loại')),
                    ...widget.categories.map((category) => DropdownMenuItem<String?>(value: category.id, child: Text(category.name))),
                  ],
                  onChanged: (value) => setState(() => _categoryId = value),
                ),
                const SizedBox(height: 10),
              ],
              if (widget.type != 'EXPENSE') ...[
                DropdownButtonFormField<String?>(
                  value: _workerId,
                  decoration: InputDecoration(labelText: widget.type == 'ADVANCE' ? 'Nhân công nhận tạm ứng *' : 'Nhân công liên quan (nếu có)'),
                  items: [
                    if (widget.type != 'ADVANCE') const DropdownMenuItem<String?>(value: null, child: Text('Không chọn')),
                    ...widget.workers.map((worker) => DropdownMenuItem<String?>(value: worker.id, child: Text(worker.name))),
                  ],
                  onChanged: (value) => setState(() => _workerId = value),
                ),
                const SizedBox(height: 10),
              ],
              TextField(controller: _amount, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Số tiền *', suffixText: 'đ', hintText: '0')),
              const SizedBox(height: 10),
              InkWell(
                onTap: _chooseDate,
                borderRadius: BorderRadius.circular(14),
                child: InputDecorator(decoration: const InputDecoration(labelText: 'Ngày giao dịch', prefixIcon: Icon(Icons.calendar_today_outlined)), child: Text(formatDate(dayKey(_date)), style: const TextStyle(color: ink, fontWeight: FontWeight.w700))),
              ),
              const SizedBox(height: 10),
              TextField(controller: _note, maxLines: 2, maxLength: 200, decoration: const InputDecoration(labelText: 'Ghi chú', hintText: 'Thông tin bổ sung')),
              const SizedBox(height: 4),
              Row(children: [
                OutlinedButton.icon(onPressed: _saving ? null : _pickReceipt, icon: const Icon(Icons.add_a_photo_outlined, size: 18), label: Text(_receipt == null ? 'Thêm hóa đơn' : 'Đổi ảnh')),
                const SizedBox(width: 10),
                if (_receipt != null) ...[
                  ClipRRect(borderRadius: BorderRadius.circular(8), child: Image.file(File(_receipt!.path), height: 42, width: 52, fit: BoxFit.cover)),
                  const SizedBox(width: 6),
                  IconButton(onPressed: () => setState(() => _receipt = null), icon: const Icon(Icons.close, color: muted), tooltip: 'Bỏ ảnh'),
                ] else
                  const Expanded(child: Text('JPG, PNG hoặc WebP · tối đa 10 MB', style: TextStyle(color: muted, fontSize: 10))),
              ]),
              const SizedBox(height: 12),
              SizedBox(width: double.infinity, height: 48, child: FilledButton(onPressed: _saving ? null : _save, child: _saving ? const SizedBox(width: 19, height: 19, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('Tiếp tục lưu'))),
            ]),
          ),
        ),
      );
}
