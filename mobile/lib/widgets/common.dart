import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';

import '../app_state.dart';
import '../models/models.dart';
import '../services/api_service.dart';

// Exact Web CSS design tokens (web/src/styles.css)
const forest = Color(0xFF142C24);
const heroStart = Color(0xFF173C31);
const heroMid = Color(0xFF1E493A);
const heroEnd = Color(0xFF2A5B44);
const green = Color(0xFF21664C);
const greenHover = Color(0xFF174F39);
const brandAccent = Color(0xFFCCE9A9);
const brandInk = Color(0xFF193D30);
const ink = Color(0xFF17261F);
const muted = Color(0xFF52655C);
const line = Color(0xFFE0E8E1);
const canvas = Color(0xFFF4F6F2);

const mintBg = Color(0xFFE4F2E8);
const mint = Color(0xFFE9F3EB);
const mintFg = Color(0xFF1D643E);
const amberBg = Color(0xFFFAF0DB);
const amberFg = Color(0xFF885C1D);
const orange = Color(0xFFB7741D);
const blueBg = Color(0xFFE9EFF8);
const blueFg = Color(0xFF3A5E91);
const red = Color(0xFFA32E32);
const redBg = Color(0xFFFDECEC);

String shortDate(String value) {
  final parsed = DateTime.tryParse(value);
  return parsed == null ? '—' : DateFormat('dd/MM').format(parsed);
}

Future<DateTime?> pickVietnameseDate({
  required BuildContext context,
  required DateTime initialDate,
  required DateTime firstDate,
  required DateTime lastDate,
  String helpText = 'Chọn ngày',
}) {
  return showDatePicker(
    context: context,
    initialDate: initialDate,
    firstDate: firstDate,
    lastDate: lastDate,
    locale: const Locale('vi', 'VN'),
    helpText: helpText,
    cancelText: 'Hủy',
    confirmText: 'Chọn',
    fieldLabelText: 'Nhập ngày',
    fieldHintText: 'dd/mm/yyyy',
    errorFormatText: 'Ngày không đúng định dạng (dd/mm/yyyy)',
    errorInvalidText: 'Ngày nằm ngoài khoảng cho phép',
  );
}

/// Strips Vietnamese diacritics for fuzzy search ("chinh" -> matches "Chính").
String normalizeVN(String input) {
  const from = 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ'
      'ÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ';
  const to = 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'
      'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd';
  final buf = StringBuffer();
  for (var i = 0; i < input.length; i++) {
    final ch = input[i];
    final idx = from.indexOf(ch);
    buf.write(idx >= 0 ? to[idx] : ch.toLowerCase());
  }
  return buf.toString().trim();
}

/// Auto-formats money input as 000.000.000 while typing.
class ThousandsSeparatorInputFormatter extends TextInputFormatter {
  const ThousandsSeparatorInputFormatter();

  static String formatDigits(String raw) {
    final digits = raw.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.isEmpty) return '';
    final cleaned = digits.replaceFirst(RegExp(r'^0+(?=\d)'), '');
    final chars = cleaned.split('').reversed.toList();
    final out = StringBuffer();
    for (var i = 0; i < chars.length; i++) {
      if (i > 0 && i % 3 == 0) out.write('.');
      out.write(chars[i]);
    }
    return out.toString().split('').reversed.join();
  }

  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final formatted = formatDigits(newValue.text);
    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }
}

bool isValidVNPhone(String raw) {
  final cleaned = raw.replaceAll(RegExp(r'[\s.-]'), '').replaceFirst(RegExp(r'^\+84'), '0');
  return RegExp(r'^(0(3|5|7|8|9)\d{8}|02\d{9})$').hasMatch(cleaned);
}

class StartEarlyBanner extends StatelessWidget {
  const StartEarlyBanner({super.key, required this.project, required this.state});
  final Project project;
  final AppState state;

  Future<void> _confirmStart(BuildContext context) async {
    final today = DateTime.now();
    final todayStr = dayKey(today);
    final plannedStart = DateTime.tryParse(project.startDate);
    String message = 'Cập nhật ngày khởi công sang hôm nay (${formatDate(todayStr)})?';
    if (plannedStart != null && project.endDate.isNotEmpty) {
      final plannedEnd = DateTime.tryParse(project.endDate);
      if (plannedEnd != null) {
        final diff = DateTime(today.year, today.month, today.day).difference(plannedStart);
        final shiftedEnd = plannedEnd.add(diff);
        message = 'Cập nhật ngày khởi công sang hôm nay (${formatDate(todayStr)}) và tự động dời ngày kết thúc dự kiến sang ${formatDate(dayKey(shiftedEnd))}?';
      }
    }
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Khởi công dự án sớm?', style: TextStyle(color: ink, fontWeight: FontWeight.w800)),
        content: Text(message, style: const TextStyle(color: muted, fontSize: 14, height: 1.4)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Hủy')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Khởi công ngay')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await state.api.startProjectEarly(project.id);
      await state.refreshProjects();
      state.dataChanged();
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã khởi công dự án và cập nhật mốc thời gian.'), behavior: SnackBarBehavior.floating),
        );
      }
    } on ApiException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), behavior: SnackBarBehavior.floating));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final todayStr = dayKey(DateTime.now());
    if (project.settled || project.startDate.isEmpty || project.startDate.compareTo(todayStr) <= 0) {
      return const SizedBox.shrink();
    }
    return Container(
      margin: const EdgeInsets.only(top: 12),
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF7E6),
        border: Border.all(color: const Color(0xFFEFD097)),
        borderRadius: BorderRadius.circular(13),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Chưa đến ngày khởi công (${formatDate(project.startDate)})',
            style: const TextStyle(color: Color(0xFF7A4F0C), fontWeight: FontWeight.w800, fontSize: 13.5),
          ),
          const SizedBox(height: 3),
          const Text(
            'Không thể chấm công trước ngày khởi công. Bấm bên dưới để khởi công sớm.',
            style: TextStyle(color: Color(0xFF8A6121), fontSize: 12.5, height: 1.35),
          ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: () => _confirmStart(context),
              icon: const Icon(Icons.play_arrow_rounded, size: 18),
              label: const Text('Khởi công ngay'),
            ),
          ),
        ],
      ),
    );
  }
}

class SelectProjectPrompt extends StatelessWidget {
  const SelectProjectPrompt({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => Container(
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [heroStart, heroMid, heroEnd],
          ),
          borderRadius: BorderRadius.circular(17),
        ),
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(
              children: [
                Icon(Icons.apartment_rounded, color: Color(0xFFD4E9D6), size: 16),
                SizedBox(width: 6),
                Text('CHỌN CÔNG TRÌNH', style: TextStyle(color: Color(0xFFD4E9D6), fontSize: 11, letterSpacing: 1.3, fontWeight: FontWeight.w700)),
              ],
            ),
            const SizedBox(height: 8),
            const Text(
              'Chọn công trình để xem chi tiết',
              style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            Text(
              'Bạn đang có ${state.projects.where((p) => !p.settled).length} công trình đang thi công. Chọn một công trình bên dưới để tránh thao tác nhầm.',
              style: const TextStyle(color: Color(0xFFE1EDE5), fontSize: 13, height: 1.4),
            ),
            const SizedBox(height: 14),
            Material(
              color: const Color(0xFFF8FBF7),
              borderRadius: BorderRadius.circular(9),
              child: InkWell(
                onTap: () => showProjectPicker(context, state),
                borderRadius: BorderRadius.circular(9),
                child: const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                  child: Row(
                    children: [
                      Icon(Icons.list_alt_rounded, color: green, size: 18),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text('Chọn công trình...', style: TextStyle(color: Color(0xFF1C362B), fontSize: 14, fontWeight: FontWeight.w700)),
                      ),
                      Icon(Icons.keyboard_arrow_down_rounded, color: green, size: 20),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      );
}

String initials(String name) {
  final parts = name.trim().split(RegExp(r'\s+')).where((part) => part.isNotEmpty).toList();
  if (parts.isEmpty) return '?';
  return parts.length == 1
      ? parts.first.substring(0, 1).toUpperCase()
      : '${parts.first.substring(0, 1)}${parts.last.substring(0, 1)}'.toUpperCase();
}

Future<void> showProjectPicker(BuildContext context, AppState state) async {
  if (state.projects.isEmpty) return;
  await showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
    builder: (context) => SafeArea(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.72),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(18, 2, 18, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Chuyển công trình', style: TextStyle(color: ink, fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text('${state.projects.length} công trình hiện có', style: const TextStyle(color: muted, fontSize: 13)),
              const SizedBox(height: 12),
              Flexible(
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: state.projects.length,
                  separatorBuilder: (_, __) => const Divider(height: 1, color: line),
                  itemBuilder: (context, index) {
                    final project = state.projects[index];
                    final selected = project.id == state.selectedProjectId;
                    return ListTile(
                      contentPadding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                      leading: Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: selected ? mintBg : canvas,
                          borderRadius: BorderRadius.circular(11),
                        ),
                        child: Icon(Icons.apartment_rounded, color: selected ? green : muted, size: 20),
                      ),
                      title: Text(
                        project.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: ink, fontWeight: selected ? FontWeight.w800 : FontWeight.w600, fontSize: 15),
                      ),
                      subtitle: Text(
                        [
                          if (project.place.isNotEmpty) project.place,
                          project.settled ? 'Đã quyết toán' : 'Đang thi công',
                        ].join(' · '),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: muted, fontSize: 12),
                      ),
                      trailing: selected ? const Icon(Icons.check_circle_rounded, color: green) : null,
                      onTap: () {
                        state.selectProject(project.id);
                        Navigator.pop(context);
                      },
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class ProjectBanner extends StatelessWidget {
  const ProjectBanner({super.key, required this.state, required this.project, this.compact = false});

  final AppState state;
  final Project project;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final count = project.workerIds.length;
    return Container(
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [heroStart, heroMid, heroEnd],
          stops: [0.0, 0.64, 1.0],
        ),
        borderRadius: BorderRadius.circular(17),
        boxShadow: const [BoxShadow(color: Color(0x33142C24), blurRadius: 16, offset: Offset(0, 6))],
      ),
      child: Padding(
        padding: EdgeInsets.all(compact ? 15 : 18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.apartment_rounded, color: Color(0xFFD4E9D6), size: 15),
                const SizedBox(width: 6),
                const Expanded(
                  child: Text(
                    'CÔNG TRÌNH ĐANG XEM',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(color: Color(0xFFD4E9D6), fontSize: 11, letterSpacing: 1.3, fontWeight: FontWeight.w700),
                  ),
                ),
                if (project.settled)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: Colors.white.withOpacity(0.16), borderRadius: BorderRadius.circular(6)),
                    child: const Text('Đã quyết toán', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700)),
                  ),
              ],
            ),
            SizedBox(height: compact ? 6 : 8),
            Text(
              project.name,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: Colors.white,
                fontSize: compact ? 18 : 21,
                fontWeight: FontWeight.w800,
                height: 1.2,
                letterSpacing: -0.4,
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 12,
              runSpacing: 6,
              children: [
                if (project.place.isNotEmpty)
                  _HeroMetaItem(icon: Icons.location_on_outlined, text: project.place),
                _HeroMetaItem(icon: Icons.groups_2_outlined, text: '$count nhân công'),
                if (!compact)
                  _HeroMetaItem(
                    icon: Icons.event_outlined,
                    text: project.endDate.isEmpty ? 'Chưa có hạn hoàn thành' : 'Đến ${formatDate(project.endDate)}',
                  ),
              ],
            ),
            if (state.projects.length > 1) ...[
              SizedBox(height: compact ? 12 : 14),
              Material(
                color: const Color(0xFFF8FBF7),
                borderRadius: BorderRadius.circular(9),
                child: InkWell(
                  onTap: () => showProjectPicker(context, state),
                  borderRadius: BorderRadius.circular(9),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    child: Row(
                      children: [
                        const Icon(Icons.swap_horiz_rounded, color: green, size: 18),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            project.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Color(0xFF1C362B), fontSize: 13.5, fontWeight: FontWeight.w700),
                          ),
                        ),
                        const SizedBox(width: 4),
                        const Text('Đổi', style: TextStyle(color: green, fontSize: 12.5, fontWeight: FontWeight.w700)),
                        const Icon(Icons.keyboard_arrow_down_rounded, color: green, size: 19),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _HeroMetaItem extends StatelessWidget {
  const _HeroMetaItem({required this.icon, required this.text});
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: const Color(0xFFD4E9D6)),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(color: Color(0xFFE1EDE5), fontSize: 13),
            ),
          ),
        ],
      );
}

class KpiCardData {
  const KpiCardData({
    required this.label,
    required this.value,
    required this.icon,
    this.subtitle,
    this.iconBg = mintBg,
    this.iconFg = mintFg,
    this.valueColor = ink,
  });

  final String label;
  final String value;
  final String? subtitle;
  final IconData icon;
  final Color iconBg;
  final Color iconFg;
  final Color valueColor;
}

/// Zero-overflow 2-column KPI grid using Row + Expanded (never fixed childAspectRatio).
class KpiGrid extends StatelessWidget {
  const KpiGrid({super.key, required this.items});
  final List<KpiCardData> items;

  @override
  Widget build(BuildContext context) {
    final rows = <Widget>[];
    for (var i = 0; i < items.length; i += 2) {
      final first = items[i];
      final second = i + 1 < items.length ? items[i + 1] : null;
      rows.add(
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(child: _KpiCard(data: first)),
              const SizedBox(width: 10),
              Expanded(child: second != null ? _KpiCard(data: second) : const SizedBox.shrink()),
            ],
          ),
        ),
      );
      if (i + 2 < items.length) rows.add(const SizedBox(height: 10));
    }
    return Column(children: rows);
  }
}

class _KpiCard extends StatelessWidget {
  const _KpiCard({required this.data});
  final KpiCardData data;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: Colors.white,
          border: Border.all(color: line),
          borderRadius: BorderRadius.circular(16),
          boxShadow: const [
            BoxShadow(color: Color(0x14142C24), blurRadius: 12, offset: Offset(0, 4)),
            BoxShadow(color: Color(0x0A142C24), blurRadius: 3, offset: Offset(0, 1)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 30,
                  height: 30,
                  decoration: BoxDecoration(
                    color: data.iconBg,
                    borderRadius: BorderRadius.circular(8),
                    boxShadow: const [BoxShadow(color: Color(0x1C142C24), blurRadius: 6, offset: Offset(0, 2))],
                  ),
                  child: Icon(data.icon, size: 17, color: data.iconFg),
                ),
                const SizedBox(width: 7),
                Expanded(
                  child: Text(
                    data.label,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: muted, fontSize: 12.5, fontWeight: FontWeight.w600, height: 1.2),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                data.value,
                style: TextStyle(color: data.valueColor, fontSize: 18, fontWeight: FontWeight.w800, letterSpacing: -0.4),
              ),
            ),
            if (data.subtitle != null && data.subtitle!.isNotEmpty) ...[
              const SizedBox(height: 3),
              Text(
                data.subtitle!,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(color: muted, fontSize: 11.5),
              ),
            ],
          ],
        ),
      );
}

class WebPanel extends StatelessWidget {
  const WebPanel({
    super.key,
    required this.child,
    this.title,
    this.subtitle,
    this.icon,
    this.trailing,
    this.padding = const EdgeInsets.fromLTRB(14, 0, 14, 14),
  });

  final Widget child;
  final String? title;
  final String? subtitle;
  final IconData? icon;
  final Widget? trailing;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) => Container(
        decoration: BoxDecoration(
          color: Colors.white,
          border: Border.all(color: line),
          borderRadius: BorderRadius.circular(16),
          boxShadow: const [
            BoxShadow(color: Color(0x14142C24), blurRadius: 12, offset: Offset(0, 4)),
            BoxShadow(color: Color(0x0A142C24), blurRadius: 3, offset: Offset(0, 1)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (title != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 13, 14, 10),
                child: Row(
                  children: [
                    if (icon != null) ...[
                      Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEBF3EB),
                          borderRadius: BorderRadius.circular(9),
                          boxShadow: const [BoxShadow(color: Color(0x1C142C24), blurRadius: 6, offset: Offset(0, 2))],
                        ),
                        child: Icon(icon, size: 17, color: const Color(0xFF27694F)),
                      ),
                      const SizedBox(width: 9),
                    ],
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title!, style: const TextStyle(color: ink, fontSize: 16, fontWeight: FontWeight.w800, letterSpacing: -0.3)),
                          if (subtitle != null && subtitle!.isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text(subtitle!, style: const TextStyle(color: muted, fontSize: 12.5)),
                          ],
                        ],
                      ),
                    ),
                    if (trailing != null) ...[const SizedBox(width: 8), trailing!],
                  ],
                ),
              ),
            Padding(padding: padding, child: child),
          ],
        ),
      );
}

class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    this.bg = mint,
    this.fg = const Color(0xFF20563B),
  });

  factory StatusPill.amber(String label) => StatusPill(label: label, bg: const Color(0xFFFFF0D8), fg: const Color(0xFF795213));
  factory StatusPill.neutral(String label) => StatusPill(label: label, bg: const Color(0xFFEFF2EF), fg: const Color(0xFF48594E));
  factory StatusPill.danger(String label) => StatusPill(label: label, bg: redBg, fg: red);

  final String label;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(6)),
        child: Text(label, style: TextStyle(color: fg, fontSize: 11.5, fontWeight: FontWeight.w700)),
      );
}

String resolveMediaUrl(String rawUrl) {
  final trimmed = rawUrl.trim();
  if (trimmed.isEmpty) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  final origin = ApiService.configuredBaseUrl.replaceFirst(RegExp(r'/api/?$'), '');
  final path = trimmed.startsWith('/') ? trimmed : '/$trimmed';
  return '$origin$path';
}

class AvatarBadge extends StatelessWidget {
  const AvatarBadge({super.key, required this.name, this.avatarUrl = '', this.index = 0, this.size = 38});
  final String name;
  final String avatarUrl;
  final int index;
  final double size;

  static const _bgTones = [Color(0xFFE3F0E4), Color(0xFFF7EBD5), Color(0xFFE9ECF7), Color(0xFFEFE6F2)];
  static const _fgTones = [Color(0xFF245E48), Color(0xFF7E551B), Color(0xFF455A85), Color(0xFF674377)];

  Widget _fallback() {
    final tone = index.abs() % 4;
    return Container(
      width: size,
      height: size,
      color: _bgTones[tone],
      alignment: Alignment.center,
      child: Text(
        initials(name),
        style: TextStyle(color: _fgTones[tone], fontSize: size * 0.34, fontWeight: FontWeight.w800),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final resolved = resolveMediaUrl(avatarUrl);
    return Container(
      width: size,
      height: size,
      decoration: const BoxDecoration(
        shape: BoxShape.circle,
        boxShadow: [BoxShadow(color: Color(0x20142C24), blurRadius: 6, offset: Offset(0, 2))],
      ),
      child: ClipOval(
        child: resolved.isEmpty
            ? _fallback()
            : Image.network(
                resolved,
                width: size,
                height: size,
                fit: BoxFit.cover,
                alignment: Alignment.center,
                errorBuilder: (_, __, ___) => _fallback(),
              ),
      ),
    );
  }
}

class BudgetDonutChart extends StatelessWidget {
  const BudgetDonutChart({
    super.key,
    required this.directSpend,
    required this.advances,
    required this.laborNet,
    required this.pending,
    required this.budget,
    this.size = 108,
  });

  final int directSpend;
  final int advances;
  final int laborNet;
  final int pending;
  final int budget;
  final double size;

  @override
  Widget build(BuildContext context) {
    final totalUsed = directSpend + advances + laborNet + pending;
    final pct = ((totalUsed / math.max(1, budget)) * 100).round();
    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          CustomPaint(
            size: Size.square(size),
            painter: _DonutPainter(
              directSpend: directSpend,
              advances: advances,
              laborNet: laborNet,
              pending: pending,
              budget: budget,
            ),
          ),
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '$pct%',
                style: const TextStyle(color: ink, fontSize: 18, fontWeight: FontWeight.w800, letterSpacing: -0.5),
              ),
              const Text('đã dùng', style: TextStyle(color: muted, fontSize: 10.5)),
            ],
          ),
        ],
      ),
    );
  }
}

class _DonutPainter extends CustomPainter {
  const _DonutPainter({
    required this.directSpend,
    required this.advances,
    required this.laborNet,
    required this.pending,
    required this.budget,
  });

  final int directSpend;
  final int advances;
  final int laborNet;
  final int pending;
  final int budget;

  @override
  void paint(Canvas canvas, Size size) {
    final stroke = size.width * 0.125;
    final rect = Rect.fromCircle(center: size.center(Offset.zero), radius: (size.width - stroke) / 2);
    final bgPaint = Paint()
      ..color = const Color(0xFFDCE9DD)
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke;
    canvas.drawArc(rect, 0, math.pi * 2, false, bgPaint);

    final totalUsed = directSpend + pending + advances + laborNet;
    final scale = math.max(1, math.max(budget, totalUsed)).toDouble();
    final segments = <(double, Color)>[
      (directSpend / scale, const Color(0xFF328061)),
      (pending / scale, const Color(0xFFD96B52)),
      (advances / scale, const Color(0xFFE7B760)),
      (laborNet / scale, const Color(0xFF4F7CAC)),
    ];

    var start = -math.pi / 2;
    for (final (ratio, color) in segments) {
      if (ratio <= 0) continue;
      final sweep = ratio.clamp(0.0, 1.0) * math.pi * 2;
      final paint = Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke;
      canvas.drawArc(rect, start, sweep, false, paint);
      start += sweep;
    }
  }

  @override
  bool shouldRepaint(covariant _DonutPainter oldDelegate) =>
      oldDelegate.directSpend != directSpend ||
      oldDelegate.advances != advances ||
      oldDelegate.laborNet != laborNet ||
      oldDelegate.pending != pending ||
      oldDelegate.budget != budget;
}

class SectionHeading extends StatelessWidget {
  const SectionHeading(this.title, {super.key, this.action, this.onAction});
  final String title;
  final String? action;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 18, bottom: 10),
        child: Row(
          children: [
            Expanded(child: Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: ink, letterSpacing: -0.2))),
            if (action != null)
              TextButton(
                onPressed: onAction,
                style: TextButton.styleFrom(
                  foregroundColor: green,
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  minimumSize: Size.zero,
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                child: Text(action!, style: const TextStyle(color: green, fontWeight: FontWeight.w700, fontSize: 13)),
              ),
          ],
        ),
      );
}

class EmptyPanel extends StatelessWidget {
  const EmptyPanel({super.key, required this.title, required this.message, this.icon = Icons.inbox_outlined});
  final String title;
  final String message;
  final IconData icon;

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
        decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(16)),
        child: Column(
          children: [
            Icon(icon, size: 30, color: const Color(0xFF547968)),
            const SizedBox(height: 8),
            Text(title, textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700, color: ink, fontSize: 14.5)),
            const SizedBox(height: 4),
            Text(message, textAlign: TextAlign.center, style: const TextStyle(color: muted, fontSize: 13, height: 1.4)),
          ],
        ),
      );
}

class CalendarMonthView extends StatelessWidget {
  const CalendarMonthView({
    super.key,
    required this.month,
    required this.dayLabels,
    this.selectedDate,
    this.onMonthChanged,
    this.onDateSelected,
  });

  final DateTime month;
  final Map<String, String> dayLabels;
  final DateTime? selectedDate;
  final ValueChanged<DateTime>? onMonthChanged;
  final ValueChanged<DateTime>? onDateSelected;

  @override
  Widget build(BuildContext context) {
    final first = DateTime(month.year, month.month, 1);
    final leading = (first.weekday + 6) % 7;
    final days = DateTime(month.year, month.month + 1, 0).day;
    final cells = ((leading + days + 6) ~/ 7) * 7;
    final todayKey = dayKey(DateTime.now());
    final rawTitle = DateFormat('MMMM yyyy', 'vi').format(month);
    final title = rawTitle.isEmpty ? rawTitle : rawTitle[0].toUpperCase() + rawTitle.substring(1);
    const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

    return Container(
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 14),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: line),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        children: [
          Row(
            children: [
              IconButton(
                onPressed: onMonthChanged == null ? null : () => onMonthChanged!(DateTime(month.year, month.month - 1, 1)),
                icon: const Icon(Icons.chevron_left_rounded, color: ink),
                visualDensity: VisualDensity.compact,
              ),
              Expanded(
                child: Text(title, textAlign: TextAlign.center, style: const TextStyle(color: ink, fontSize: 15, fontWeight: FontWeight.w800)),
              ),
              IconButton(
                onPressed: onMonthChanged == null ? null : () => onMonthChanged!(DateTime(month.year, month.month + 1, 1)),
                icon: const Icon(Icons.chevron_right_rounded, color: ink),
                visualDensity: VisualDensity.compact,
              ),
            ],
          ),
          const SizedBox(height: 2),
          Row(
            children: weekDays
                .map((day) => Expanded(
                      child: Center(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Text(day, style: const TextStyle(color: muted, fontSize: 12, fontWeight: FontWeight.w700)),
                        ),
                      ),
                    ))
                .toList(),
          ),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: cells,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 7,
              mainAxisExtent: 56,
              crossAxisSpacing: 4,
              mainAxisSpacing: 4,
            ),
            itemBuilder: (context, index) {
              final day = index - leading + 1;
              if (day < 1 || day > days) return const SizedBox.shrink();
              final date = DateTime(month.year, month.month, day);
              final key = dayKey(date);
              final label = dayLabels[key];
              final isToday = key == todayKey;
              final selected = selectedDate != null && dayKey(selectedDate!) == key;

              return Material(
                color: selected ? const Color(0xFFE7F3E7) : const Color(0xFFF8FAF7),
                borderRadius: BorderRadius.circular(8),
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: onDateSelected == null ? null : () => onDateSelected!(date),
                  child: Container(
                    padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 2),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: selected ? const Color(0xFF6AA47D) : const Color(0xFFE7EEE7)),
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          width: 24,
                          height: 24,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: isToday ? green : Colors.transparent,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            '$day',
                            style: TextStyle(
                              color: isToday ? Colors.white : ink,
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        if (label != null)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                            decoration: BoxDecoration(
                              color: const Color(0xFFE3EFE4),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                label,
                                maxLines: 1,
                                style: const TextStyle(color: Color(0xFF245740), fontSize: 10, fontWeight: FontWeight.w700),
                              ),
                            ),
                          )
                        else
                          const SizedBox(height: 14),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}

class ErrorNotice extends StatelessWidget {
  const ErrorNotice({super.key, required this.message, this.onRetry});
  final String message;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: redBg,
          border: Border.all(color: const Color(0xFFF3C5C6)),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          children: [
            const Icon(Icons.error_outline_rounded, color: red, size: 19),
            const SizedBox(width: 9),
            Expanded(child: Text(message, style: const TextStyle(color: Color(0xFF81282B), fontSize: 13.5, height: 1.35))),
            if (onRetry != null)
              TextButton(
                onPressed: onRetry,
                style: TextButton.styleFrom(foregroundColor: red, visualDensity: VisualDensity.compact),
                child: const Text('Thử lại', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
          ],
        ),
      );
}
