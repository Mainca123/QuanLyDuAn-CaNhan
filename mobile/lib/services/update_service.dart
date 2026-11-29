import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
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

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Có bản cập nhật mới (v${update.version})'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Phiên bản hiện tại: v$currentVersion'),
            if (update.notes.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(update.notes, style: const TextStyle(fontSize: 13)),
            ],
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Để sau'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.pop(ctx);
              final uri = Uri.tryParse(update.downloadUrl);
              if (uri != null) {
                await launchUrl(uri, mode: LaunchMode.externalApplication);
              }
            },
            child: const Text('Cập nhật ngay'),
          ),
        ],
      ),
    );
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
