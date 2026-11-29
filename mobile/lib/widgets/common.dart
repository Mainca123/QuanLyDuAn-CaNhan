import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../app_state.dart';
import '../models/models.dart';

const ink = Color(0xFF183B36);
const green = Color(0xFF2E7A68);
const mint = Color(0xFFE5F2EC);
const canvas = Color(0xFFF5F7F5);
const muted = Color(0xFF77817E);
const line = Color(0xFFE7ECE9);
const orange = Color(0xFFBC7228);
const red = Color(0xFFB94A46);

String shortDate(String value) {
  final parsed = DateTime.tryParse(value);
  return parsed == null ? '—' : DateFormat('dd/MM').format(parsed);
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
    builder: (context) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Chọn công trình', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
            const SizedBox(height: 12),
            ...state.projects.map((project) => ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: CircleAvatar(
                    backgroundColor: project.id == state.selectedProjectId ? mint : canvas,
                    child: Icon(Icons.domain_outlined, color: project.id == state.selectedProjectId ? green : muted),
                  ),
                  title: Text(project.name, maxLines: 1, overflow: TextOverflow.ellipsis),
                  subtitle: Text(project.place.isEmpty ? 'Chưa có địa điểm' : project.place),
                  trailing: project.id == state.selectedProjectId ? const Icon(Icons.check_circle, color: green) : null,
                  onTap: () {
                    state.selectProject(project.id);
                    Navigator.pop(context);
                  },
                )),
          ],
        ),
      ),
    ),
  );
}

class ProjectBanner extends StatelessWidget {
  const ProjectBanner({super.key, required this.state, required this.project});

  final AppState state;
  final Project project;

  @override
  Widget build(BuildContext context) {
    final count = project.workerIds.length;
    return Material(
      color: ink,
      borderRadius: BorderRadius.circular(24),
      child: InkWell(
        borderRadius: BorderRadius.circular(24),
        onTap: () => showProjectPicker(context, state),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.apartment_rounded, color: Color(0xFFB5DCC9), size: 19),
                  const SizedBox(width: 8),
                  const Text('CÔNG TRÌNH ĐANG XEM', style: TextStyle(color: Color(0xFFB5DCC9), fontSize: 11, letterSpacing: 1.1, fontWeight: FontWeight.w700)),
                  const Spacer(),
                  const Icon(Icons.unfold_more_rounded, color: Colors.white70, size: 20),
                ],
              ),
              const SizedBox(height: 10),
              Text(project.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(color: Colors.white, fontWeight: FontWeight.w800, height: 1.15)),
              if (project.place.isNotEmpty) ...[
                const SizedBox(height: 5),
                Text(project.place, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xFFD1E0D9), fontSize: 13)),
              ],
              const SizedBox(height: 16),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  StatusBadge(label: project.settled ? 'Đã quyết toán' : 'Đang thi công', icon: project.settled ? Icons.verified_outlined : Icons.construction_rounded),
                  StatusBadge(label: '$count nhân công', icon: Icons.groups_2_outlined),
                  StatusBadge(label: project.endDate.isEmpty ? 'Chưa có ngày kết thúc' : 'Đến ${shortDate(project.endDate)}', icon: Icons.event_outlined),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.label, required this.icon});
  final String label;
  final IconData icon;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(color: Colors.white.withOpacity(.12), borderRadius: BorderRadius.circular(20), border: Border.all(color: Colors.white.withOpacity(.14))),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 14, color: const Color(0xFFB5DCC9)),
          const SizedBox(width: 5),
          Text(label, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w600)),
        ]),
      );
}

class KpiTile extends StatelessWidget {
  const KpiTile({super.key, required this.label, required this.value, required this.icon, this.color = green, this.compact = false});
  final String label;
  final String value;
  final IconData icon;
  final Color color;
  final bool compact;

  @override
  Widget build(BuildContext context) => Container(
        padding: EdgeInsets.all(compact ? 13 : 15),
        decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(18)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Icon(icon, size: 17, color: color),
            const SizedBox(width: 6),
            Expanded(child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 11, fontWeight: FontWeight.w600))),
          ]),
          const SizedBox(height: 11),
          Text(value, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: ink, fontSize: compact ? 15 : 18, fontWeight: FontWeight.w800, letterSpacing: -.3)),
        ]),
      );
}

class SectionHeading extends StatelessWidget {
  const SectionHeading(this.title, {super.key, this.action, this.onAction});
  final String title;
  final String? action;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 22, bottom: 11),
        child: Row(children: [
          Expanded(child: Text(title, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800, color: ink))),
          if (action != null)
            TextButton(onPressed: onAction, child: Text(action!, style: const TextStyle(color: green, fontWeight: FontWeight.w700))),
        ]),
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
        padding: const EdgeInsets.symmetric(vertical: 28, horizontal: 20),
        decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(20)),
        child: Column(children: [
          Icon(icon, size: 31, color: const Color(0xFF9BA9A3)),
          const SizedBox(height: 10),
          Text(title, style: const TextStyle(fontWeight: FontWeight.w700, color: ink)),
          const SizedBox(height: 4),
          Text(message, textAlign: TextAlign.center, style: const TextStyle(color: muted, fontSize: 13, height: 1.35)),
        ]),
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
    final title = DateFormat('MMMM yyyy', 'vi').format(month);
    final weekDays = const ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    return Container(
      padding: const EdgeInsets.fromLTRB(15, 13, 15, 15),
      decoration: BoxDecoration(color: Colors.white, border: Border.all(color: line), borderRadius: BorderRadius.circular(20)),
      child: Column(children: [
        Row(children: [
          IconButton(onPressed: onMonthChanged == null ? null : () => onMonthChanged!(DateTime(month.year, month.month - 1, 1)), icon: const Icon(Icons.chevron_left_rounded)),
          Expanded(child: Text(title, textAlign: TextAlign.center, style: const TextStyle(color: ink, fontWeight: FontWeight.w800))),
          IconButton(onPressed: onMonthChanged == null ? null : () => onMonthChanged!(DateTime(month.year, month.month + 1, 1)), icon: const Icon(Icons.chevron_right_rounded)),
        ]),
        Row(children: weekDays.map((day) => Expanded(child: Center(child: Padding(padding: const EdgeInsets.symmetric(vertical: 7), child: Text(day, style: const TextStyle(color: muted, fontSize: 10, fontWeight: FontWeight.w700)))))).toList()),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: cells,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 7, mainAxisExtent: 47),
          itemBuilder: (context, index) {
            final day = index - leading + 1;
            if (day < 1 || day > days) return const SizedBox.shrink();
            final date = DateTime(month.year, month.month, day);
            final key = dayKey(date);
            final label = dayLabels[key];
            final selected = selectedDate != null && dayKey(selectedDate!) == key;
            return InkWell(
              borderRadius: BorderRadius.circular(11),
              onTap: onDateSelected == null ? null : () => onDateSelected!(date),
              child: Container(
                margin: const EdgeInsets.all(2),
                decoration: BoxDecoration(color: selected ? mint : Colors.transparent, borderRadius: BorderRadius.circular(11)),
                child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Text('$day', style: TextStyle(color: selected ? green : ink, fontSize: 12, fontWeight: selected ? FontWeight.w800 : FontWeight.w500)),
                  if (label != null)
                    Text(label, maxLines: 1, overflow: TextOverflow.clip, style: TextStyle(color: selected ? green : muted, fontSize: 8, fontWeight: FontWeight.w700)),
                ]),
              ),
            );
          },
        ),
      ]),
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
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: const Color(0xFFFFF1EE), borderRadius: BorderRadius.circular(15)),
        child: Row(children: [
          const Icon(Icons.error_outline, color: red, size: 19),
          const SizedBox(width: 9),
          Expanded(child: Text(message, style: const TextStyle(color: Color(0xFF813C38), fontSize: 13))),
          if (onRetry != null) TextButton(onPressed: onRetry, child: const Text('Thử lại')),
        ]),
      );
}
