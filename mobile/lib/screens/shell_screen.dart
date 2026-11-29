import 'package:flutter/material.dart';

import '../app_state.dart';
import '../services/update_service.dart';
import '../widgets/common.dart';
import 'attendance_screen.dart';
import 'finance_screen.dart';
import 'home_screen.dart';
import 'workers_screen.dart';

class ShellScreen extends StatefulWidget {
  const ShellScreen({super.key, required this.state});
  final AppState state;

  @override
  State<ShellScreen> createState() => _ShellScreenState();
}

class _ShellScreenState extends State<ShellScreen> {
  int _index = 0;
  late final List<Widget> _screens;

  static const _titles = ['Tổng quan', 'Nhân công', 'Chấm công', 'Chi phí'];

  @override
  void initState() {
    super.initState();
    _screens = [
      HomeScreen(state: widget.state, onNavigate: (index) => setState(() => _index = index)),
      WorkersScreen(state: widget.state),
      AttendanceScreen(state: widget.state),
      FinanceScreen(state: widget.state),
    ];
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) UpdateService.checkSilently(context);
    });
  }

  Future<void> _openMenu() async {
    final shouldLogout = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Đăng xuất khỏi ứng dụng?'),
        content: Text('Tài khoản ${widget.state.user?.name ?? ''} sẽ được đăng xuất trên thiết bị này.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Để sau')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Đăng xuất')),
        ],
      ),
    );
    if (shouldLogout == true) await widget.state.signOut();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(_titles[_index], style: const TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 19)),
            if (widget.state.selectedProject != null)
              Text(widget.state.selectedProject!.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 11, fontWeight: FontWeight.w500)),
          ]),
          actions: [
            IconButton(tooltip: 'Đăng xuất', onPressed: _openMenu, icon: const Icon(Icons.logout_rounded, color: ink)),
            const SizedBox(width: 6),
          ],
        ),
        body: IndexedStack(index: _index, children: _screens),
        bottomNavigationBar: NavigationBar(
          selectedIndex: _index,
          height: 68,
          backgroundColor: Colors.white,
          indicatorColor: mint,
          onDestinationSelected: (index) => setState(() => _index = index),
          destinations: const [
            NavigationDestination(icon: Icon(Icons.space_dashboard_outlined), selectedIcon: Icon(Icons.space_dashboard_rounded), label: 'Trang chủ'),
            NavigationDestination(icon: Icon(Icons.groups_outlined), selectedIcon: Icon(Icons.groups_rounded), label: 'Nhân công'),
            NavigationDestination(icon: Icon(Icons.event_note_outlined), selectedIcon: Icon(Icons.event_note_rounded), label: 'Chấm công'),
            NavigationDestination(icon: Icon(Icons.account_balance_wallet_outlined), selectedIcon: Icon(Icons.account_balance_wallet_rounded), label: 'Chi phí'),
          ],
        ),
      );
}
