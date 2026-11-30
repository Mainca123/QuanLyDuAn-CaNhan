import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';
import 'package:url_launcher/url_launcher.dart';

class AppUpdateInfo {
  const AppUpdateInfo({
    required this.version,
    required this.downloadUrl,
    required this.notes,
  });

  final String version;
  final String downloadUrl;
  final String notes;
}

class UpdateService {
  static const String currentVersion = String.fromEnvironment('APP_VERSION', defaultValue: '1.0.0');
  static const String githubRepo = String.fromEnvironment(
    'GITHUB_REPO',
    defaultValue: 'Mainca123/QuanLyDuAn-CaNhan',
  );

  static bool _checkedThisSession = false;

  /// Silently checks GitHub Releases on app open.
  /// Shows nothing when offline, up-to-date, or no release exists.
  static Future<void> checkSilently(BuildContext context) async {
    if (_checkedThisSession) return;
    _checkedThisSession = true;

    final update = await _fetchLatestIfNewer();
    if (update == null || !context.mounted) return;
    await _promptAndInstall(context, update);
  }

  /// Manual check triggered by user from Profile tab.
  static Future<String> checkManually(BuildContext context) async {
    final update = await _fetchLatestIfNewer();
    if (!context.mounted) return '';
    if (update == null) {
      return 'Bạn đang dùng phiên bản mới nhất (v$currentVersion).';
    }
    await _promptAndInstall(context, update);
    return 'Tìm thấy phiên bản mới v${update.version}.';
  }

  static Future<void> _promptAndInstall(BuildContext context, AppUpdateInfo update) async {
    final shouldUpdate = await showDialog<bool>(
      context: context,
      barrierDismissible: true,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Text('Có bản cập nhật mới (v${update.version})', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Phiên bản hiện tại: v$currentVersion', style: const TextStyle(fontSize: 13.5)),
            if (update.notes.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(update.notes, style: const TextStyle(fontSize: 13, height: 1.4)),
            ],
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Để sau'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Cập nhật ngay'),
          ),
        ],
      ),
    );

    if (shouldUpdate != true || !context.mounted) return;

    if (Platform.isAndroid && update.downloadUrl.toLowerCase().endsWith('.apk')) {
      await showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => _InAppApkUpdaterDialog(update: update),
      );
    } else {
      final uri = Uri.tryParse(update.downloadUrl);
      if (uri != null) {
        await launchUrl(uri, mode: LaunchMode.externalApplication);
      }
    }
  }

  static Future<AppUpdateInfo?> _fetchLatestIfNewer() async {
    try {
      final res = await http
          .get(
            Uri.parse('https://api.github.com/repos/$githubRepo/releases/latest'),
            headers: const {'Accept': 'application/vnd.github+json'},
          )
          .timeout(const Duration(seconds: 6));
      if (res.statusCode != 200) return null;

      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final rawTag = (data['tag_name'] as String? ?? '').trim();
      final latestVersion = rawTag.replaceFirst(RegExp(r'^v'), '');
      if (latestVersion.isEmpty || !_isNewer(latestVersion, currentVersion)) return null;

      final assets = (data['assets'] as List<dynamic>? ?? const []);
      String? apkUrl;
      for (final item in assets) {
        final map = item as Map<String, dynamic>;
        final name = (map['name'] as String? ?? '').toLowerCase();
        if (name.endsWith('.apk')) {
          apkUrl = map['browser_download_url'] as String?;
          break;
        }
      }
      final fallbackUrl = data['html_url'] as String? ?? '';
      final url = apkUrl ?? fallbackUrl;
      if (url.isEmpty) return null;

      return AppUpdateInfo(
        version: latestVersion,
        downloadUrl: url,
        notes: (data['body'] as String? ?? '').trim(),
      );
    } catch (_) {
      return null;
    }
  }

  static bool _isNewer(String latest, String current) {
    final l = latest.split('.').map((e) => int.tryParse(e) ?? 0).toList();
    final c = current.split('.').map((e) => int.tryParse(e) ?? 0).toList();
    final len = l.length > c.length ? l.length : c.length;
    for (var i = 0; i < len; i++) {
      final lv = i < l.length ? l[i] : 0;
      final cv = i < c.length ? c[i] : 0;
      if (lv > cv) return true;
      if (lv < cv) return false;
    }
    return false;
  }
}

class _InAppApkUpdaterDialog extends StatefulWidget {
  const _InAppApkUpdaterDialog({required this.update});
  final AppUpdateInfo update;

  @override
  State<_InAppApkUpdaterDialog> createState() => _InAppApkUpdaterDialogState();
}

class _InAppApkUpdaterDialogState extends State<_InAppApkUpdaterDialog> {
  double? _progress;
  int _receivedBytes = 0;
  int _totalBytes = 0;
  String _status = 'Đang kết nối máy chủ cập nhật...';
  String? _error;
  bool _cancelled = false;
  http.Client? _client;

  @override
  void initState() {
    super.initState();
    _startDownloadAndInstall();
  }

  @override
  void dispose() {
    _cancelled = true;
    _client?.close();
    super.dispose();
  }

  String _formatMb(int bytes) => (bytes / (1024 * 1024)).toStringAsFixed(1);

  Future<void> _startDownloadAndInstall() async {
    final client = http.Client();
    _client = client;
    try {
      final request = http.Request('GET', Uri.parse(widget.update.downloadUrl));
      final response = await client.send(request).timeout(const Duration(seconds: 30));
      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw Exception('Máy chủ trả về mã lỗi ${response.statusCode}');
      }

      final total = response.contentLength ?? 0;
      final dir = await getTemporaryDirectory();
      final apkFile = File('${dir.path}/CongTrinh-v${widget.update.version}.apk');
      if (await apkFile.exists()) {
        await apkFile.delete();
      }
      final sink = apkFile.openWrite();

      int received = 0;
      await for (final chunk in response.stream) {
        if (_cancelled) {
          await sink.close();
          return;
        }
        sink.add(chunk);
        received += chunk.length;
        if (mounted) {
          setState(() {
            _receivedBytes = received;
            _totalBytes = total;
            _progress = total > 0 ? (received / total).clamp(0.0, 1.0) : null;
            _status = total > 0
                ? 'Đang tải v${widget.update.version}... ${((received / total) * 100).round()}%'
                : 'Đang tải v${widget.update.version}... ${_formatMb(received)} MB';
          });
        }
      }
      await sink.flush();
      await sink.close();

      if (_cancelled || !mounted) return;
      setState(() {
        _progress = 1.0;
        _status = 'Đang mở trình cài đặt...';
      });

      final result = await OpenFilex.open(
        apkFile.path,
        type: 'application/vnd.android.package-archive',
      );

      if (!mounted) return;
      if (result.type == ResultType.done) {
        Navigator.pop(context);
      } else {
        setState(() {
          _error = result.message.isNotEmpty
              ? result.message
              : 'Không thể tự mở trình cài đặt. Vui lòng cấp quyền cài ứng dụng không rõ nguồn gốc hoặc tải qua trình duyệt.';
        });
      }
    } catch (e) {
      if (_cancelled || !mounted) return;
      setState(() {
        _error = 'Tải bản cập nhật thất bại. Bạn có thể mở trình duyệt để tải trực tiếp.';
      });
    } finally {
      client.close();
    }
  }

  Future<void> _openBrowserFallback() async {
    final uri = Uri.tryParse(widget.update.downloadUrl);
    if (uri != null) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
    if (mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Text('Cập nhật v${widget.update.version}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_error != null)
              Text(_error!, style: const TextStyle(color: Color(0xFFA32E32), fontSize: 13.5, height: 1.4))
            else ...[
              Text(_status, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
              const SizedBox(height: 12),
              LinearProgressIndicator(
                value: _progress,
                minHeight: 7,
                borderRadius: BorderRadius.circular(6),
              ),
              if (_totalBytes > 0) ...[
                const SizedBox(height: 8),
                Text(
                  '${_formatMb(_receivedBytes)} / ${_formatMb(_totalBytes)} MB',
                  style: const TextStyle(fontSize: 12, color: Color(0xFF52655C)),
                ),
              ],
            ],
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              _cancelled = true;
              Navigator.pop(context);
            },
            child: const Text('Đóng'),
          ),
          if (_error != null)
            FilledButton(
              onPressed: _openBrowserFallback,
              child: const Text('Mở trình duyệt'),
            ),
        ],
      );
}
