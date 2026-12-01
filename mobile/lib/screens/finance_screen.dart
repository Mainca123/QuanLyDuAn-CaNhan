import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../app_state.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../widgets/common.dart';

class FinanceScreen extends StatefulWidget {
  const FinanceScreen({super.key, required this.state, this.onNavigate});
  final AppState state;
  final ValueChanged<int>? onNavigate;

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

  static const _filters = <String, String>{
    'ALL': 'Tất cả',
    'EXPENSE': 'Chi trực tiếp',
    'ADVANCE': 'Ứng tiền',
    'OUTLAY': 'Chi hộ',
  };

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
      if (mounted) {
        setState(() {
          _summary = null;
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
      if (mounted) {
        setState(() {
          _error = error.message;
          _loading = false;
        });
      }
    }
  }

  Future<void> _openEntryForm(String type, {LedgerEntry? editing}) async {
    final project = widget.state.selectedProject;
    if (project == null || project.settled) return;
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (context) => FinanceEntrySheet(
        api: widget.state.api,
        project: project,
        type: type,
        editing: editing,
        categories: _categories,
        workers: _workers,
      ),
    );
    if (result == true) {
      widget.state.dataChanged();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(editing != null ? 'Đã cập nhật giao dịch.' : 'Đã lưu giao dịch.'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }

  Future<void> _deleteEntry(LedgerEntry entry) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Xóa giao dịch này?', style: TextStyle(color: ink, fontWeight: FontWeight.w800)),
        content: Text(
          '${entry.title.isEmpty ? _typeLabel(entry.type) : entry.title}\n${formatMoney(entry.amount)} đ · ${formatDate(entry.entryDate)}',
          style: const TextStyle(color: muted, fontSize: 14, height: 1.4),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Giữ lại')),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            style: FilledButton.styleFrom(backgroundColor: red),
            child: const Text('Xóa'),
          ),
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

  Future<void> _markOutlayPaid(LedgerEntry entry) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Đánh dấu đã trả tiền?', style: TextStyle(color: ink, fontWeight: FontWeight.w800)),
        content: Text(
          'Xác nhận đã trả ${formatMoney(entry.amount)} đ cho người chi hộ khoản này?',
          style: const TextStyle(color: muted, fontSize: 14, height: 1.4),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Để sau')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Đã trả tiền')),
        ],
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

  void _previewReceipt(String rawUrl) {
    final resolvedUrl = rawUrl.startsWith('http')
        ? rawUrl
        : '${widget.state.api.baseUrl.replaceFirst(RegExp(r'/api/?$'), '')}$rawUrl';
    showDialog<void>(
      context: context,
      builder: (context) => Dialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 8, 8),
              child: Row(
                children: [
                  const Expanded(child: Text('Ảnh hóa đơn / chứng từ', style: TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 16))),
                  IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded, color: muted)),
                ],
              ),
            ),
            ConstrainedBox(
              constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.62),
              child: InteractiveViewer(
                child: Image.network(
                  resolvedUrl,
                  fit: BoxFit.contain,
                  errorBuilder: (_, __, ___) => const Padding(
                    padding: EdgeInsets.all(24),
                    child: Text('Không tải được ảnh hóa đơn.', style: TextStyle(color: muted)),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final project = widget.state.selectedProject;
    if (project == null) {
      return ListView(
        padding: const EdgeInsets.all(14),
        children: [
          const Text('Chi phí', style: TextStyle(color: ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.5)),
          const SizedBox(height: 10),
          if (widget.state.projects.isNotEmpty)
            SelectProjectPrompt(state: widget.state)
          else
            const EmptyPanel(title: 'Chưa có công trình', message: 'Chọn công trình để theo dõi sổ thu chi.', icon: Icons.account_balance_wallet_outlined),
        ],
      );
    }

    final stats = _summary?.stats;
    final entries = (_summary?.entries ?? const <LedgerEntry>[]).where((entry) => _filter == 'ALL' || entry.type == _filter).toList();
    final categoryMap = {for (final category in _categories) category.id: category.name};
    final workerMap = {for (final worker in _workers) worker.id: worker.name};

    return RefreshIndicator(
      onRefresh: _load,
      color: green,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
        children: [
          const Text('Chi phí', style: TextStyle(color: ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.5)),
          const SizedBox(height: 10),
          ProjectBanner(state: widget.state, project: project, compact: true),
          if (_error != null) ...[const SizedBox(height: 12), ErrorNotice(message: _error!, onRetry: _load)],
          const SizedBox(height: 14),
          if (_loading && stats == null)
            const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: Center(child: CircularProgressIndicator(color: green)))
          else if (stats != null)
            Builder(
              builder: (_) {
                final directSpend = stats.expenses + stats.reimbursed;
                final advances = stats.advances;
                final laborCost = stats.laborCost;
                final laborNet = math.max(0, laborCost - advances);
                final pending = stats.pending;
                final actualBalance = stats.budget - (directSpend + advances);
                final totalUsed = directSpend + advances + laborNet + pending;
                final projectedRemaining = stats.budget - totalUsed;
                return KpiGrid(
                  items: [
                    // Hàng 1: Chi trực tiếp (gồm chi hộ đã trả) & Chi hộ đợi trả
                    KpiCardData(
                      label: 'Chi trực tiếp',
                      value: '${formatMoney(directSpend)} đ',
                      subtitle: 'Gồm ${formatMoney(stats.reimbursed)} đ chi hộ đã trả',
                      icon: Icons.receipt_long_outlined,
                      iconBg: mintBg,
                      iconFg: mintFg,
                    ),
                    KpiCardData(
                      label: 'Chi hộ đợi trả',
                      value: '${formatMoney(pending)} đ',
                      subtitle: 'Chưa trả tiền cho người chi hộ',
                      icon: Icons.shopping_bag_outlined,
                      iconBg: pending > 0 ? amberBg : mintBg,
                      iconFg: pending > 0 ? amberFg : mintFg,
                    ),
                    // Hàng 2: Lương ứng trước & Tổng lương dự kiến cần trả
                    KpiCardData(
                      label: 'Lương ứng trước',
                      value: '${formatMoney(advances)} đ',
                      subtitle: 'Khoản thợ đã ứng trước',
                      icon: Icons.arrow_forward_rounded,
                      iconBg: amberBg,
                      iconFg: amberFg,
                    ),
                    KpiCardData(
                      label: 'Tổng lương dự kiến cần trả',
                      value: '${formatMoney(laborNet)} đ',
                      subtitle: 'Tổng lương ${formatMoney(laborCost)} đ − ứng',
                      icon: Icons.schedule_rounded,
                      iconBg: blueBg,
                      iconFg: blueFg,
                    ),
                    // Hàng 3: Ngân sách còn lại thực tế & Tiền dư dự kiến
                    KpiCardData(
                      label: 'Ngân sách còn lại thực tế',
                      value: '${formatMoney(actualBalance)} đ',
                      subtitle: 'Ngân sách trừ tiền đã xuất',
                      icon: Icons.account_balance_wallet_outlined,
                      iconBg: actualBalance < 0 ? redBg : blueBg,
                      iconFg: actualBalance < 0 ? red : blueFg,
                      valueColor: actualBalance < 0 ? red : ink,
                    ),
                    KpiCardData(
                      label: 'Tiền dư dự kiến',
                      value: '${formatMoney(projectedRemaining)} đ',
                      subtitle: projectedRemaining < 0 ? 'Vượt ngân sách dự kiến' : 'Trừ mọi khoản trực tiếp & dự kiến',
                      icon: Icons.pie_chart_outline_rounded,
                      iconBg: projectedRemaining < 0 ? redBg : mintBg,
                      iconFg: projectedRemaining < 0 ? red : mintFg,
                      valueColor: projectedRemaining < 0 ? red : ink,
                    ),
                  ],
                );
              },
            ),
          const SizedBox(height: 12),
          if (!project.settled)
            Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: () => _openEntryForm('EXPENSE'),
                        icon: const Icon(Icons.receipt_outlined, size: 17),
                        label: const Text('Chi trực tiếp', maxLines: 1, overflow: TextOverflow.ellipsis),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _openEntryForm('ADVANCE'),
                        icon: const Icon(Icons.arrow_forward_rounded, size: 17, color: green),
                        label: const Text('Thợ ứng tiền', maxLines: 1, overflow: TextOverflow.ellipsis),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _openEntryForm('OUTLAY'),
                        icon: const Icon(Icons.shopping_bag_outlined, size: 17, color: green),
                        label: const Text('Thợ chi hộ', maxLines: 1, overflow: TextOverflow.ellipsis),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => widget.onNavigate?.call(0),
                        icon: const Icon(Icons.pie_chart_outline_rounded, size: 17, color: green),
                        label: const Text('Quyết toán', maxLines: 1, overflow: TextOverflow.ellipsis),
                      ),
                    ),
                  ],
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
                  Expanded(child: Text('Công trình đã quyết toán · Sổ chi phí chỉ xem', style: TextStyle(color: muted, fontSize: 13, fontWeight: FontWeight.w600))),
                ],
              ),
            ),
          const SizedBox(height: 14),
          // Exact Web .fin-filter-bar segmented control
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(color: const Color(0xFFEFF4EF), borderRadius: BorderRadius.circular(11)),
            child: Row(
              children: _filters.entries.map((filter) {
                final selected = _filter == filter.key;
                return Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _filter = filter.key),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 2),
                      decoration: BoxDecoration(
                        color: selected ? Colors.white : Colors.transparent,
                        borderRadius: BorderRadius.circular(8),
                        boxShadow: selected ? const [BoxShadow(color: Color(0x18142C24), blurRadius: 3, offset: Offset(0, 1))] : null,
                      ),
                      alignment: Alignment.center,
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          filter.value,
                          maxLines: 1,
                          style: TextStyle(color: selected ? green : muted, fontWeight: FontWeight.w700, fontSize: 12.5),
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 10),
          if (entries.isEmpty)
            EmptyPanel(
              title: _summary?.entries.isEmpty == true ? 'Chưa có giao dịch' : 'Không có giao dịch phù hợp',
              message: project.settled ? 'Chưa có mục nào trong sổ giao dịch.' : 'Dùng các nút phía trên để ghi nhận chi phí, tạm ứng hoặc chi hộ.',
              icon: Icons.receipt_long_outlined,
            )
          else
            WebPanel(
              title: 'Sổ giao dịch (${entries.length})',
              icon: Icons.receipt_long_outlined,
              padding: EdgeInsets.zero,
              child: Column(
                children: entries
                    .map((entry) => _LedgerItem(
                          entry: entry,
                          categoryName: categoryMap[entry.categoryId] ?? 'Không phân loại',
                          workerName: workerMap[entry.workerId],
                          readOnly: project.settled,
                          onEdit: () => _openEntryForm(entry.type, editing: entry),
                          onDelete: () => _deleteEntry(entry),
                          onMarkPaid: () => _markOutlayPaid(entry),
                          onPreviewReceipt: entry.receiptUrl.isNotEmpty ? () => _previewReceipt(entry.receiptUrl) : null,
                        ))
                    .toList(),
              ),
            ),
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

class _LedgerItem extends StatelessWidget {
  const _LedgerItem({
    required this.entry,
    required this.categoryName,
    required this.workerName,
    required this.readOnly,
    required this.onEdit,
    required this.onDelete,
    required this.onMarkPaid,
    this.onPreviewReceipt,
  });

  final LedgerEntry entry;
  final String categoryName;
  final String? workerName;
  final bool readOnly;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final VoidCallback onMarkPaid;
  final VoidCallback? onPreviewReceipt;

  @override
  Widget build(BuildContext context) {
    final isAdvance = entry.type == 'ADVANCE';
    final isOutlay = entry.type == 'OUTLAY';
    final paid = entry.paidAt.isNotEmpty;
    final iconBg = isAdvance ? blueBg : isOutlay ? amberBg : mintBg;
    final iconFg = isAdvance ? blueFg : isOutlay ? amberFg : mintFg;
    final title = entry.title.isEmpty ? _typeLabel(entry.type) : entry.title;
    final detail = [
      if (entry.type != 'ADVANCE') categoryName,
      if (workerName != null && workerName!.isNotEmpty) workerName!,
      formatDate(entry.entryDate),
    ].join(' · ');

    return Container(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      decoration: const BoxDecoration(border: Border(top: BorderSide(color: line))),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(10)),
                child: Icon(
                  isAdvance ? Icons.payments_outlined : isOutlay ? Icons.receipt_long_outlined : Icons.shopping_bag_outlined,
                  color: iconFg,
                  size: 18,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 14.5)),
                    const SizedBox(height: 2),
                    Text(detail, style: const TextStyle(color: muted, fontSize: 12.5)),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Text('${formatMoney(entry.amount)} đ', style: const TextStyle(color: ink, fontSize: 14.5, fontWeight: FontWeight.w800)),
            ],
          ),
          if (isOutlay || onPreviewReceipt != null || !readOnly) ...[
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                if (isOutlay)
                  paid
                      ? StatusPill(label: 'Đã trả tiền · ${shortDate(entry.paidAt)}')
                      : StatusPill.amber('Chưa trả tiền'),
                if (onPreviewReceipt != null)
                  InkWell(
                    onTap: onPreviewReceipt,
                    borderRadius: BorderRadius.circular(6),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(color: blueBg, borderRadius: BorderRadius.circular(6)),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.image_outlined, size: 13, color: blueFg),
                          SizedBox(width: 4),
                          Text('Hóa đơn', style: TextStyle(color: blueFg, fontSize: 11.5, fontWeight: FontWeight.w700)),
                        ],
                      ),
                    ),
                  ),
                if (!readOnly && isOutlay && !paid)
                  TextButton(
                    onPressed: onMarkPaid,
                    style: TextButton.styleFrom(
                      foregroundColor: green,
                      minimumSize: Size.zero,
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    child: const Text('Đã trả tiền', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                  ),
                if (!readOnly)
                  TextButton(
                    onPressed: onEdit,
                    style: TextButton.styleFrom(
                      foregroundColor: ink,
                      minimumSize: Size.zero,
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    child: const Text('Sửa', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                  ),
                if (!readOnly)
                  TextButton(
                    onPressed: onDelete,
                    style: TextButton.styleFrom(
                      foregroundColor: red,
                      minimumSize: Size.zero,
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    child: const Text('Xóa', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class FinanceEntrySheet extends StatefulWidget {
  const FinanceEntrySheet({
    super.key,
    required this.api,
    required this.project,
    required this.type,
    this.editing,
    required this.categories,
    required this.workers,
  });
  final ApiService api;
  final Project project;
  final String type;
  final LedgerEntry? editing;
  final List<ExpenseCategory> categories;
  final List<Worker> workers;

  @override
  State<FinanceEntrySheet> createState() => _EntryFormSheetState();
}

class _EntryFormSheetState extends State<FinanceEntrySheet> {
  final _title = TextEditingController();
  final _amount = TextEditingController();
  final _note = TextEditingController();
  final _picker = ImagePicker();
  DateTime _date = DateTime.now();
  bool _outlayPaid = false;
  DateTime _paidDate = DateTime.now();
  String? _categoryId;
  String? _workerId;
  String _existingReceiptUrl = '';
  XFile? _receipt;
  bool _saving = false;
  final Map<String, String> _fieldErrors = {};
  String? _error;

  String get _typeTitle {
    final prefix = widget.editing != null ? 'Sửa ' : '';
    return switch (widget.type) {
      'ADVANCE' => '${prefix}Thợ ứng tiền',
      'OUTLAY' => '${prefix}Thợ chi hộ',
      _ => '${prefix}Chi trực tiếp',
    };
  }

  @override
  void initState() {
    super.initState();
    final e = widget.editing;
    if (e != null) {
      _title.text = e.title;
      _amount.text = ThousandsSeparatorInputFormatter.formatDigits('${e.amount}');
      _note.text = e.note;
      _date = DateTime.tryParse(e.entryDate) ?? DateTime.now();
      _categoryId = (e.categoryId != null && widget.categories.any((c) => c.id == e.categoryId)) ? e.categoryId : null;
      _workerId = (e.workerId != null && widget.workers.any((w) => w.id == e.workerId)) ? e.workerId : null;
      _outlayPaid = e.paidAt.isNotEmpty;
      _paidDate = DateTime.tryParse(e.paidAt) ?? _date;
      _existingReceiptUrl = e.receiptUrl;
    }
  }

  @override
  void dispose() {
    _title.dispose();
    _amount.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _chooseDate() async {
    final date = await pickVietnameseDate(
      context: context,
      initialDate: _date,
      firstDate: DateTime(_date.year - 5),
      lastDate: DateTime(_date.year + 2),
      helpText: 'Chọn ngày giao dịch',
    );
    if (date != null) setState(() => _date = date);
  }

  Future<void> _choosePaidDate() async {
    final date = await pickVietnameseDate(
      context: context,
      initialDate: _paidDate.isBefore(_date) ? _date : _paidDate,
      firstDate: _date,
      lastDate: DateTime(_date.year + 2),
      helpText: 'Chọn ngày trả tiền',
    );
    if (date != null) setState(() => _paidDate = date);
  }

  Future<void> _pickReceipt() async {
    final image = await _picker.pickImage(source: ImageSource.gallery, imageQuality: 88, maxWidth: 1800);
    if (image != null) setState(() => _receipt = image);
  }

  Future<void> _save() async {
    final amount = int.tryParse(_amount.text.replaceAll(RegExp(r'[^0-9]'), '')) ?? 0;
    final errs = <String, String>{};
    if (widget.type != 'ADVANCE' && _title.text.trim().isEmpty) errs['title'] = 'Không được bỏ trống';
    if (widget.type != 'ADVANCE' && (_categoryId == null || _categoryId!.isEmpty)) errs['category'] = 'Không được bỏ trống';
    if (widget.type != 'EXPENSE' && (_workerId == null || _workerId!.isEmpty)) errs['worker'] = 'Không được bỏ trống';
    if (amount <= 0) errs['amount'] = 'Không được bỏ trống';
    if (errs.isNotEmpty) {
      setState(() {
        _fieldErrors
          ..clear()
          ..addAll(errs);
        _error = null;
      });
      return;
    }
    setState(() => _fieldErrors.clear());
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Text(widget.editing != null ? 'Xác nhận cập nhật?' : 'Xác nhận lưu giao dịch', style: const TextStyle(color: ink, fontWeight: FontWeight.w800)),
        content: Text(
          '${_title.text.trim().isEmpty ? _typeTitle : _title.text.trim()}\n${formatMoney(amount)} đ · ${formatDate(dayKey(_date))}',
          style: const TextStyle(color: muted, fontSize: 14, height: 1.4),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Kiểm tra lại')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Lưu giao dịch')),
        ],
      ),
    );
    if (confirm != true) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      var receiptUrl = _existingReceiptUrl;
      if (_receipt != null) receiptUrl = await widget.api.uploadReceipt(_receipt!.path);
      final paidAtStr = (widget.type == 'OUTLAY' && _outlayPaid) ? dayKey(_paidDate.isBefore(_date) ? _date : _paidDate) : '';
      final payload = <String, dynamic>{
        'projectId': widget.project.id,
        'type': widget.type,
        'title': _title.text.trim(),
        'amount': amount,
        'entryDate': dayKey(_date),
        'categoryId': widget.type == 'ADVANCE' ? null : _categoryId,
        'workerId': widget.type == 'EXPENSE' ? null : _workerId,
        'paidAt': paidAtStr,
        'receiptUrl': receiptUrl,
        'note': _note.text.trim(),
      };
      if (widget.editing != null) {
        await widget.api.updateEntry(widget.editing!.id, payload);
      } else {
        await widget.api.createEntry(payload);
      }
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
          padding: EdgeInsets.fromLTRB(16, 0, 16, 18 + MediaQuery.viewInsetsOf(context).bottom),
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(_typeTitle, style: const TextStyle(color: ink, fontSize: 19, fontWeight: FontWeight.w800)),
                const SizedBox(height: 3),
                Text(widget.project.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 13)),
                if (_error != null) ...[const SizedBox(height: 10), ErrorNotice(message: _error!)],
                const SizedBox(height: 12),
                if (widget.type != 'ADVANCE') ...[
                  TextField(
                    controller: _title,
                    textCapitalization: TextCapitalization.sentences,
                    onChanged: (_) {
                      if (_fieldErrors.containsKey('title')) setState(() => _fieldErrors.remove('title'));
                    },
                    decoration: InputDecoration(
                      labelText: 'Nội dung giao dịch *',
                      hintText: 'Ví dụ: Mua vật liệu xây dựng',
                      errorText: _fieldErrors['title'],
                    ),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String?>(
                    value: _categoryId,
                    hint: const Text(' '),
                    decoration: InputDecoration(
                      labelText: 'Danh mục *',
                      errorText: _fieldErrors['category'],
                    ),
                    items: widget.categories
                        .map((category) => DropdownMenuItem<String?>(value: category.id, child: Text(category.name)))
                        .toList(),
                    onChanged: (value) => setState(() {
                      _categoryId = value;
                      _fieldErrors.remove('category');
                    }),
                  ),
                  const SizedBox(height: 10),
                ],
                if (widget.type != 'EXPENSE') ...[
                  DropdownButtonFormField<String?>(
                    value: _workerId,
                    hint: const Text(' '),
                    decoration: InputDecoration(
                      labelText: widget.type == 'ADVANCE' ? 'Nhân công nhận tạm ứng *' : 'Nhân công chi hộ *',
                      errorText: _fieldErrors['worker'],
                    ),
                    items: widget.workers
                        .map((worker) => DropdownMenuItem<String?>(value: worker.id, child: Text(worker.name)))
                        .toList(),
                    onChanged: (value) => setState(() {
                      _workerId = value;
                      _fieldErrors.remove('worker');
                    }),
                  ),
                  const SizedBox(height: 10),
                ],
                TextField(
                  controller: _amount,
                  keyboardType: TextInputType.number,
                  inputFormatters: const [ThousandsSeparatorInputFormatter()],
                  onChanged: (_) {
                    if (_fieldErrors.containsKey('amount')) setState(() => _fieldErrors.remove('amount'));
                  },
                  decoration: InputDecoration(
                    labelText: 'Số tiền *',
                    suffixText: 'đ',
                    hintText: '500.000',
                    errorText: _fieldErrors['amount'],
                  ),
                ),
                const SizedBox(height: 10),
                InkWell(
                  onTap: _chooseDate,
                  borderRadius: BorderRadius.circular(9),
                  child: InputDecorator(
                    decoration: const InputDecoration(labelText: 'Ngày giao dịch *', prefixIcon: Icon(Icons.calendar_today_outlined, size: 18)),
                    child: Text(formatDate(dayKey(_date)), style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 14)),
                  ),
                ),
                if (widget.type == 'OUTLAY') ...[
                  const SizedBox(height: 10),
                  const Text('Trạng thái thanh toán', style: TextStyle(color: muted, fontSize: 13, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => setState(() => _outlayPaid = false),
                          style: OutlinedButton.styleFrom(
                            backgroundColor: !_outlayPaid ? const Color(0xFFFFF3DC) : Colors.white,
                            foregroundColor: !_outlayPaid ? const Color(0xFF7A4F0C) : muted,
                            side: BorderSide(color: !_outlayPaid ? const Color(0xFFD4942A) : line, width: 1.5),
                          ),
                          child: const Text('Chưa trả tiền', maxLines: 1, overflow: TextOverflow.ellipsis),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => setState(() => _outlayPaid = true),
                          style: OutlinedButton.styleFrom(
                            backgroundColor: _outlayPaid ? green : Colors.white,
                            foregroundColor: _outlayPaid ? Colors.white : muted,
                            side: BorderSide(color: _outlayPaid ? green : line, width: 1.5),
                          ),
                          child: const Text('Đã trả tiền', maxLines: 1, overflow: TextOverflow.ellipsis),
                        ),
                      ),
                    ],
                  ),
                  if (_outlayPaid) ...[
                    const SizedBox(height: 10),
                    InkWell(
                      onTap: _choosePaidDate,
                      borderRadius: BorderRadius.circular(9),
                      child: InputDecorator(
                        decoration: const InputDecoration(labelText: 'Ngày trả tiền', prefixIcon: Icon(Icons.event_available_outlined, size: 18)),
                        child: Text(formatDate(dayKey(_paidDate)), style: const TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 14)),
                      ),
                    ),
                  ],
                ],
                const SizedBox(height: 10),
                TextField(
                  controller: _note,
                  maxLines: 2,
                  maxLength: 200,
                  decoration: const InputDecoration(labelText: 'Ghi chú', hintText: 'Thông tin bổ sung'),
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    OutlinedButton.icon(
                      onPressed: _saving ? null : _pickReceipt,
                      icon: const Icon(Icons.add_a_photo_outlined, size: 18, color: green),
                      label: Text(_receipt == null ? 'Thêm hóa đơn' : 'Đổi ảnh'),
                    ),
                    const SizedBox(width: 10),
                    if (_receipt != null) ...[
                      ClipRRect(borderRadius: BorderRadius.circular(8), child: Image.file(File(_receipt!.path), height: 42, width: 52, fit: BoxFit.cover)),
                      const SizedBox(width: 6),
                      IconButton(onPressed: () => setState(() => _receipt = null), icon: const Icon(Icons.close_rounded, color: muted), tooltip: 'Bỏ ảnh'),
                    ] else
                      const Expanded(child: Text('JPG, PNG hoặc WebP · tối đa 10 MB', style: TextStyle(color: muted, fontSize: 12))),
                  ],
                ),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _saving ? null : _save,
                    child: _saving
                        ? const SizedBox(width: 19, height: 19, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : const Text('Lưu giao dịch'),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
}
