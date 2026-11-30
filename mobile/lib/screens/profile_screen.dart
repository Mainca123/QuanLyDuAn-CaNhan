import 'package:flutter/material.dart';

import '../app_state.dart';
import '../services/api_service.dart';
import '../services/update_service.dart';
import '../widgets/common.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key, required this.state});
  final AppState state;

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _currentPw = TextEditingController();
  final _newPw = TextEditingController();
  final _confirmPw = TextEditingController();
  final Map<String, String> _pwErrors = {};
  bool _obscureCurrent = true;
  bool _obscureNew = true;
  bool _obscureConfirm = true;
  bool _savingPw = false;
  bool _checkingUpdate = false;
  String? _updateMessage;

  @override
  void dispose() {
    _currentPw.dispose();
    _newPw.dispose();
    _confirmPw.dispose();
    super.dispose();
  }

  Future<void> _submitPassword() async {
    final errs = <String, String>{};
    if (_currentPw.text.isEmpty) errs['current'] = 'Không được bỏ trống';
    if (_newPw.text.isEmpty) {
      errs['new'] = 'Không được bỏ trống';
    } else if (_newPw.text.length < 4) {
      errs['new'] = 'Mật khẩu mới cần ít nhất 4 ký tự';
    }
    if (_confirmPw.text.isEmpty) {
      errs['confirm'] = 'Không được bỏ trống';
    } else if (_confirmPw.text != _newPw.text) {
      errs['confirm'] = 'Mật khẩu xác nhận không khớp';
    }
    if (errs.isNotEmpty) {
      setState(() {
        _pwErrors
          ..clear()
          ..addAll(errs);
      });
      return;
    }

    setState(() {
      _pwErrors.clear();
      _savingPw = true;
    });
    try {
      await widget.state.api.changePassword(_currentPw.text, _newPw.text);
      _currentPw.clear();
      _newPw.clear();
      _confirmPw.clear();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã đổi mật khẩu thành công.'), behavior: SnackBarBehavior.floating),
        );
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => _pwErrors['current'] = e.message);
    } finally {
      if (mounted) setState(() => _savingPw = false);
    }
  }

  Future<void> _checkVersion() async {
    setState(() {
      _checkingUpdate = true;
      _updateMessage = null;
    });
    try {
      final msg = await UpdateService.checkManually(context);
      if (mounted && msg.isNotEmpty) {
        setState(() => _updateMessage = msg);
      }
    } finally {
      if (mounted) setState(() => _checkingUpdate = false);
    }
  }

  Future<void> _confirmLogout() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Đăng xuất khỏi ứng dụng?', style: TextStyle(color: ink, fontWeight: FontWeight.w800)),
        content: Text(
          'Tài khoản ${widget.state.user?.name ?? ''} sẽ được đăng xuất trên thiết bị này.',
          style: const TextStyle(color: muted, fontSize: 14, height: 1.4),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Hủy')),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: FilledButton.styleFrom(backgroundColor: red),
            child: const Text('Đăng xuất'),
          ),
        ],
      ),
    );
    if (ok == true) await widget.state.signOut();
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.state.user;
    return ListView(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
      children: [
        const Text('Cá nhân', style: TextStyle(color: ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.5)),
        const SizedBox(height: 12),
        WebPanel(
          padding: const EdgeInsets.all(14),
          child: Column(
            children: [
              Row(
                children: [
                  AvatarBadge(name: user?.name ?? 'CT', size: 52),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(user?.name ?? 'Chủ thầu', style: const TextStyle(color: ink, fontSize: 17, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 2),
                        const StatusPill(label: 'Tài khoản Chủ thầu'),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              const Divider(height: 1, color: line),
              const SizedBox(height: 10),
              _InfoRow(label: 'Tên đăng nhập', value: user?.username ?? '—'),
              const SizedBox(height: 8),
              _InfoRow(label: 'Số điện thoại', value: (user?.phone.isNotEmpty ?? false) ? user!.phone : 'Chưa cập nhật'),
            ],
          ),
        ),
        const SizedBox(height: 14),
        WebPanel(
          title: 'Đổi mật khẩu',
          subtitle: 'Cập nhật mật khẩu đăng nhập của bạn',
          icon: Icons.key_rounded,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextField(
                controller: _currentPw,
                obscureText: _obscureCurrent,
                onChanged: (_) => setState(() => _pwErrors.remove('current')),
                decoration: InputDecoration(
                  labelText: 'Mật khẩu hiện tại *',
                  errorText: _pwErrors['current'],
                  suffixIcon: IconButton(
                    onPressed: () => setState(() => _obscureCurrent = !_obscureCurrent),
                    icon: Icon(_obscureCurrent ? Icons.visibility_outlined : Icons.visibility_off_outlined, color: muted, size: 19),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _newPw,
                obscureText: _obscureNew,
                onChanged: (_) => setState(() => _pwErrors.remove('new')),
                decoration: InputDecoration(
                  labelText: 'Mật khẩu mới *',
                  errorText: _pwErrors['new'],
                  suffixIcon: IconButton(
                    onPressed: () => setState(() => _obscureNew = !_obscureNew),
                    icon: Icon(_obscureNew ? Icons.visibility_outlined : Icons.visibility_off_outlined, color: muted, size: 19),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _confirmPw,
                obscureText: _obscureConfirm,
                onChanged: (_) => setState(() => _pwErrors.remove('confirm')),
                decoration: InputDecoration(
                  labelText: 'Xác nhận mật khẩu mới *',
                  errorText: _pwErrors['confirm'],
                  suffixIcon: IconButton(
                    onPressed: () => setState(() => _obscureConfirm = !_obscureConfirm),
                    icon: Icon(_obscureConfirm ? Icons.visibility_outlined : Icons.visibility_off_outlined, color: muted, size: 19),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              FilledButton.icon(
                onPressed: _savingPw ? null : _submitPassword,
                icon: _savingPw
                    ? const SizedBox(width: 17, height: 17, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.lock_reset_rounded, size: 18),
                label: const Text('Đổi mật khẩu'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        WebPanel(
          title: 'Phiên bản ứng dụng',
          subtitle: 'Phiên bản hiện tại: v${UpdateService.currentVersion}',
          icon: Icons.system_update_rounded,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              OutlinedButton.icon(
                onPressed: _checkingUpdate ? null : _checkVersion,
                icon: _checkingUpdate
                    ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: green))
                    : const Icon(Icons.refresh_rounded, size: 18, color: green),
                label: Text(_checkingUpdate ? 'Đang kiểm tra...' : 'Kiểm tra & tải phiên bản mới'),
              ),
              if (_updateMessage != null) ...[
                const SizedBox(height: 8),
                Text(_updateMessage!, style: const TextStyle(color: muted, fontSize: 12.5, fontWeight: FontWeight.w600)),
              ],
            ],
          ),
        ),
        const SizedBox(height: 14),
        FilledButton.icon(
          onPressed: _confirmLogout,
          style: FilledButton.styleFrom(backgroundColor: red),
          icon: const Icon(Icons.logout_rounded, size: 18),
          label: const Text('Đăng xuất'),
        ),
      ],
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: muted, fontSize: 13.5)),
          Text(value, style: const TextStyle(color: ink, fontSize: 14, fontWeight: FontWeight.w700)),
        ],
      );
}
