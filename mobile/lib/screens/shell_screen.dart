import 'package:flutter/material.dart';

import '../app_state.dart';
import '../services/update_service.dart';
import '../widgets/common.dart';
import 'attendance_screen.dart';
import 'finance_screen.dart';
import 'home_screen.dart';
import 'profile_screen.dart';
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

  @override
  void initState() {
    super.initState();
    _screens = [
      HomeScreen(state: widget.state, onNavigate: (index) => setState(() => _index = index)),
      WorkersScreen(state: widget.state),
      AttendanceScreen(state: widget.state),
      FinanceScreen(state: widget.state, onNavigate: (index) => setState(() => _index = index)),
      ProfileScreen(state: widget.state),
    ];
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) UpdateService.checkSilently(context);
    });
  }

  Future<void> _openAccountMenu() async {
    final user = widget.state.user;
    final shouldLogout = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Đăng xuất khỏi ứng dụng?', style: TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 18)),
        content: Text(
          'Tài khoản ${user?.name ?? ''} (${user?.username ?? ''}) sẽ được đăng xuất trên thiết bị này.',
          style: const TextStyle(color: muted, fontSize: 14, height: 1.4),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Hủy')),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            style: FilledButton.styleFrom(backgroundColor: red),
            child: const Text('Đăng xuất'),
          ),
        ],
      ),
    );
    if (shouldLogout == true) await widget.state.signOut();
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.state.user;
    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 58,
        bottom: const PreferredSize(preferredSize: Size.fromHeight(1), child: Divider(height: 1, color: line)),
        title: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(color: brandAccent, borderRadius: BorderRadius.circular(9)),
              child: const Icon(Icons.apartment_rounded, color: brandInk, size: 19),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('Công Trình', style: TextStyle(color: ink, fontWeight: FontWeight.w800, fontSize: 16.5, letterSpacing: -0.4, height: 1.1)),
                  Text(
                    user?.name.isNotEmpty == true ? user!.name : 'Quản lý dự án',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: muted, fontSize: 11.5, fontWeight: FontWeight.w500),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Đăng xuất',
            onPressed: _openAccountMenu,
            icon: const Icon(Icons.logout_rounded, color: muted, size: 21),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: IndexedStack(index: _index, children: _screens),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: line)),
          boxShadow: [BoxShadow(color: Color(0x12142A24), blurRadius: 16, offset: Offset(0, -3))],
        ),
        child: NavigationBar(
          selectedIndex: _index,
          height: 66,
          backgroundColor: Colors.white,
          surfaceTintColor: Colors.transparent,
          indicatorColor: const Color(0xFFEAF3E9),
          labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
          onDestinationSelected: (index) => setState(() => _index = index),
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.space_dashboard_outlined, color: muted),
              selectedIcon: Icon(Icons.space_dashboard_rounded, color: Color(0xFF1F5A42)),
              label: 'Trang chủ',
            ),
            NavigationDestination(
              icon: Icon(Icons.groups_outlined, color: muted),
              selectedIcon: Icon(Icons.groups_rounded, color: Color(0xFF1F5A42)),
              label: 'Nhân công',
            ),
            NavigationDestination(
              icon: Icon(Icons.event_note_outlined, color: muted),
              selectedIcon: Icon(Icons.event_note_rounded, color: Color(0xFF1F5A42)),
              label: 'Chấm công',
            ),
            NavigationDestination(
              icon: Icon(Icons.account_balance_wallet_outlined, color: muted),
              selectedIcon: Icon(Icons.account_balance_wallet_rounded, color: Color(0xFF1F5A42)),
              label: 'Chi phí',
            ),
            NavigationDestination(
              icon: Icon(Icons.person_outline_rounded, color: muted),
              selectedIcon: Icon(Icons.person_rounded, color: Color(0xFF1F5A42)),
              label: 'Cá nhân',
            ),
          ],
        ),
      ),
    );
  }
}
