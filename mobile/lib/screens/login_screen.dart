import 'package:flutter/material.dart';

import '../app_state.dart';
import '../services/api_service.dart';
import '../services/update_service.dart';
import '../widgets/common.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.state});
  final AppState state;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _username = TextEditingController();
  final _password = TextEditingController();
  bool _loading = false;
  bool _obscure = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) UpdateService.checkSilently(context);
    });
  }

  @override
  void dispose() {
    _username.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_username.text.trim().isEmpty || _password.text.isEmpty) {
      setState(() => _error = 'Nhập tên đăng nhập và mật khẩu để tiếp tục.');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await widget.state.signIn(_username.text.trim(), _password.text);
    } on ApiException catch (error) {
      setState(() => _error = error.message);
    } catch (_) {
      setState(() => _error = 'Đăng nhập chưa thành công. Vui lòng thử lại.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(24, 24, 24, 32),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Container(
                    width: 62,
                    height: 62,
                    decoration: BoxDecoration(color: ink, borderRadius: BorderRadius.circular(20)),
                    child: const Icon(Icons.construction_rounded, color: Colors.white, size: 31),
                  ),
                  const SizedBox(height: 30),
                  Text('Quản lý công trình', style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: ink, fontWeight: FontWeight.w800, letterSpacing: -1)),
                  const SizedBox(height: 9),
                  const Text('Đăng nhập tài khoản chủ thầu để tiếp tục.', style: TextStyle(color: muted, fontSize: 15)),
                  const SizedBox(height: 29),
                  if (_error != null) ErrorNotice(message: _error!),
                  const Text('Tên đăng nhập hoặc số điện thoại', style: TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13)),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _username,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.username],
                    decoration: const InputDecoration(hintText: 'Ví dụ: nguyenvana hoặc 090... ', prefixIcon: Icon(Icons.person_outline)),
                  ),
                  const SizedBox(height: 17),
                  const Text('Mật khẩu', style: TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13)),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _password,
                    obscureText: _obscure,
                    onSubmitted: (_) => _submit(),
                    autofillHints: const [AutofillHints.password],
                    decoration: InputDecoration(
                      hintText: 'Nhập mật khẩu',
                      prefixIcon: const Icon(Icons.lock_outline),
                      suffixIcon: IconButton(
                        onPressed: () => setState(() => _obscure = !_obscure),
                        icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                      ),
                    ),
                  ),
                  const SizedBox(height: 23),
                  SizedBox(
                    width: double.infinity,
                    height: 52,
                    child: FilledButton(
                      onPressed: _loading ? null : _submit,
                      style: FilledButton.styleFrom(backgroundColor: green, foregroundColor: Colors.white, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15))),
                      child: _loading
                          ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                          : const Text('Đăng nhập', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                    ),
                  ),
                  const SizedBox(height: 18),
                  const Center(child: Text('Theo dõi nhân công, chấm công và dòng tiền', style: TextStyle(color: muted, fontSize: 12))),
                ]),
              ),
            ),
          ),
        ),
      );
}
