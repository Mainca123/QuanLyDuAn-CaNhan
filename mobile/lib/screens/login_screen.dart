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
        backgroundColor: canvas,
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 410),
                child: Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    border: Border.all(color: line),
                    borderRadius: BorderRadius.circular(18),
                    boxShadow: const [BoxShadow(color: Color(0x0D142C24), blurRadius: 24, offset: Offset(0, 8))],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 44,
                            height: 44,
                            decoration: BoxDecoration(color: brandAccent, borderRadius: BorderRadius.circular(12)),
                            child: const Icon(Icons.apartment_rounded, color: brandInk, size: 24),
                          ),
                          const SizedBox(width: 12),
                          const Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Công Trình', style: TextStyle(color: ink, fontSize: 20, fontWeight: FontWeight.w800, letterSpacing: -0.5)),
                              SizedBox(height: 2),
                              Text('Quản lý dự án', style: TextStyle(color: muted, fontSize: 13)),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 22),
                      const Text('Tên đăng nhập / SĐT', style: TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13.5)),
                      const SizedBox(height: 6),
                      TextField(
                        controller: _username,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.username],
                        decoration: const InputDecoration(hintText: 'Nhập tên đăng nhập hoặc SĐT'),
                      ),
                      const SizedBox(height: 14),
                      const Text('Mật khẩu', style: TextStyle(color: ink, fontWeight: FontWeight.w700, fontSize: 13.5)),
                      const SizedBox(height: 6),
                      TextField(
                        controller: _password,
                        obscureText: _obscure,
                        onSubmitted: (_) => _submit(),
                        autofillHints: const [AutofillHints.password],
                        decoration: InputDecoration(
                          hintText: 'Nhập mật khẩu',
                          suffixIcon: IconButton(
                            tooltip: _obscure ? 'Hiển thị mật khẩu' : 'Ẩn mật khẩu',
                            onPressed: () => setState(() => _obscure = !_obscure),
                            icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined, color: muted, size: 20),
                          ),
                        ),
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 12),
                        ErrorNotice(message: _error!),
                      ],
                      const SizedBox(height: 18),
                      SizedBox(
                        width: double.infinity,
                        height: 46,
                        child: FilledButton(
                          onPressed: _loading ? null : _submit,
                          child: _loading
                              ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2.2, color: Colors.white))
                              : const Text('Đăng nhập'),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      );
}
