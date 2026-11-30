import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../models/models.dart';

class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class ApiService {
  ApiService({http.Client? client}) : _client = client ?? http.Client();

  static const String configuredBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://quanlyduan-canhan.onrender.com/api',
  );

  final http.Client _client;
  final String baseUrl = configuredBaseUrl;
  String? _token;

  String? get token => _token;

  Future<void> restoreToken() async {
    final preferences = await SharedPreferences.getInstance();
    _token = preferences.getString('auth_token');
  }

  Future<void> _saveToken(String? token) async {
    _token = token;
    final preferences = await SharedPreferences.getInstance();
    if (token == null || token.isEmpty) {
      await preferences.remove('auth_token');
    } else {
      await preferences.setString('auth_token', token);
    }
  }

  Uri _uri(String path, [Map<String, String>? query]) {
    final root = baseUrl.replaceFirst(RegExp(r'/+$'), '');
    final suffix = path.startsWith('/') ? path : '/$path';
    return Uri.parse('$root$suffix').replace(queryParameters: query);
  }

  Map<String, String> _headers({bool json = true}) => {
        if (json) 'Content-Type': 'application/json',
        if (_token != null && _token!.isNotEmpty) 'Authorization': 'Bearer $_token',
      };

  dynamic _decode(http.Response response) {
    dynamic body;
    if (response.bodyBytes.isNotEmpty) {
      final text = utf8.decode(response.bodyBytes);
      try {
        body = jsonDecode(text);
      } catch (_) {
        body = text;
      }
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final message = body is Map ? body['error']?.toString() : null;
      throw ApiException(message?.isNotEmpty == true ? message! : 'Yêu cầu chưa thành công. Vui lòng thử lại.',
          statusCode: response.statusCode);
    }
    return body;
  }

  Future<dynamic> _request(String method, String path, {Object? body, Map<String, String>? query}) async {
    final uri = _uri(path, query);
    late http.Response response;
    try {
      if (method == 'GET') {
        response = await _client.get(uri, headers: _headers(json: false));
      } else if (method == 'POST') {
        response = await _client.post(uri, headers: _headers(), body: jsonEncode(body ?? <String, dynamic>{}));
      } else if (method == 'PATCH') {
        response = await _client.patch(uri, headers: _headers(), body: jsonEncode(body ?? <String, dynamic>{}));
      } else if (method == 'DELETE') {
        response = await _client.delete(uri, headers: _headers(json: false));
      } else {
        throw StateError('Unsupported HTTP method: $method');
      }
    } on SocketException {
      throw const ApiException('Không thể kết nối máy chủ. Hãy kiểm tra mạng và địa chỉ API.');
    } on http.ClientException {
      throw const ApiException('Không thể kết nối máy chủ. Hãy kiểm tra mạng và địa chỉ API.');
    }
    return _decode(response);
  }

  Future<AuthUser> login(String username, String password) async {
    final result = asJsonMap(await _request('POST', '/auth/login', body: {
      'username': username,
      'password': password,
    }));
    await _saveToken(stringValue(result['token']));
    return AuthUser.fromJson(result['user']);
  }

  Future<AuthUser> getMe() async {
    final result = asJsonMap(await _request('GET', '/auth/me'));
    return AuthUser.fromJson(result['user']);
  }

  Future<void> logout() => _saveToken(null);

  Future<void> changePassword(String currentPassword, String newPassword) async {
    await _request('POST', '/auth/change-password', body: {
      'currentPassword': currentPassword,
      'newPassword': newPassword,
    });
  }

  Future<List<Project>> getProjects() async =>
      asJsonList(await _request('GET', '/projects')).map(Project.fromJson).toList();

  Future<Project> createProject({
    required String name,
    String place = '',
    int budget = 0,
    String startDate = '',
    String endDate = '',
  }) async =>
      Project.fromJson(await _request('POST', '/projects', body: {
        'name': name,
        'place': place,
        'budget': budget,
        'startDate': startDate,
        'endDate': endDate,
      }));

  Future<ProjectSummary> getProjectSummary(String projectId) async => ProjectSummary.fromJson(
        await _request('GET', '/projects/${Uri.encodeComponent(projectId)}/summary'),
      );

  Future<SettlementData> getSettlement(String projectId) async => SettlementData.fromJson(
        await _request('GET', '/projects/${Uri.encodeComponent(projectId)}/settlement'),
      );

  Future<List<Worker>> getWorkers({String query = '', String? projectId}) async {
    final parameters = <String, String>{};
    if (query.trim().isNotEmpty) parameters['q'] = query.trim();
    if (projectId != null && projectId.isNotEmpty) parameters['projectId'] = projectId;
    return asJsonList(await _request('GET', '/workers', query: parameters.isEmpty ? null : parameters))
        .map(Worker.fromJson)
        .toList();
  }

  Future<WorkerDetail> getWorkerDetail(String workerId) async => WorkerDetail.fromJson(
        await _request('GET', '/workers/${Uri.encodeComponent(workerId)}/detail'),
      );

  Future<List<ExpenseCategory>> getCategories() async =>
      asJsonList(await _request('GET', '/categories')).map(ExpenseCategory.fromJson).toList();

  Future<void> addWorkersToProject(String projectId, List<String> workerIds, {Map<String, int>? rates}) async {
    await _request('POST', '/projects/${Uri.encodeComponent(projectId)}/workers', body: {
      'workerIds': workerIds,
      if (rates != null && rates.isNotEmpty) 'rates': rates,
    });
  }

  Future<void> updateWorkerProjectRate(String projectId, String workerId, int dailyRate) async {
    await _request(
      'PATCH',
      '/projects/${Uri.encodeComponent(projectId)}/workers/${Uri.encodeComponent(workerId)}/rate',
      body: {'dailyRate': dailyRate},
    );
  }

  Future<Project> startProjectEarly(String projectId) async =>
      Project.fromJson(await _request('POST', '/projects/${Uri.encodeComponent(projectId)}/start-early'));

  Future<Worker> createWorker({
    required String name,
    String role = '',
    String phone = '',
    String avatarUrl = '',
    String? projectId,
  }) async => Worker.fromJson(await _request('POST', '/workers', body: {
        'name': name,
        'role': role,
        'phone': phone,
        'avatarUrl': avatarUrl,
        if (projectId != null) 'projectId': projectId,
      }));

  Future<Worker> updateWorker(
    String workerId, {
    required String name,
    required String role,
    required String phone,
    required String avatarUrl,
  }) async =>
      Worker.fromJson(await _request('PATCH', '/workers/${Uri.encodeComponent(workerId)}', body: {
        'name': name,
        'role': role,
        'phone': phone,
        'avatarUrl': avatarUrl,
      }));

  Future<JsonMap> saveSettlement(String projectId, List<Map<String, dynamic>> rates,
          {required bool markSettled}) async =>
      asJsonMap(await _request('POST', '/projects/${Uri.encodeComponent(projectId)}/settlement', body: {
        'rates': rates,
        'markSettled': markSettled,
      }));

  Future<JsonMap> updatePayroll(String projectId, String workerId, bool salaryPaid) async =>
      asJsonMap(await _request(
          'PATCH',
          '/projects/${Uri.encodeComponent(projectId)}/payroll/${Uri.encodeComponent(workerId)}',
          body: {'salaryPaid': salaryPaid}));

  Future<JsonMap> batchAttendance({
    required String projectId,
    required List<Map<String, dynamic>> records,
    bool replace = true,
  }) async =>
      asJsonMap(await _request('POST', '/attendance/batch', body: {
        'projectId': projectId,
        'records': records,
        'replace': replace,
      }));

  Future<void> deleteAttendance(String shiftId) async {
    await _request('DELETE', '/attendance/${Uri.encodeComponent(shiftId)}');
  }

  Future<LedgerEntry> createEntry(Map<String, dynamic> data) async =>
      LedgerEntry.fromJson(await _request('POST', '/entries', body: data));

  Future<LedgerEntry> updateEntry(String entryId, Map<String, dynamic> data) async =>
      LedgerEntry.fromJson(await _request('PATCH', '/entries/${Uri.encodeComponent(entryId)}', body: data));

  Future<void> deleteEntry(String entryId) async {
    await _request('DELETE', '/entries/${Uri.encodeComponent(entryId)}');
  }

  Future<LedgerEntry> reimburseEntry(String entryId, {String? paidAt}) async =>
      LedgerEntry.fromJson(await _request(
        'POST',
        '/entries/${Uri.encodeComponent(entryId)}/reimburse',
        body: {if (paidAt != null) 'paidAt': paidAt},
      ));

  Future<String> uploadReceipt(String path) async {
    final request = http.MultipartRequest('POST', _uri('/uploads'));
    if (_token != null && _token!.isNotEmpty) {
      request.headers['Authorization'] = 'Bearer $_token';
    }
    request.files.add(await http.MultipartFile.fromPath('file', path));
    try {
      final streamed = await _client.send(request);
      final response = await http.Response.fromStream(streamed);
      final result = asJsonMap(_decode(response));
      return stringValue(result['url']);
    } on SocketException {
      throw const ApiException('Không thể tải ảnh lên. Hãy kiểm tra mạng và thử lại.');
    } on http.ClientException {
      throw const ApiException('Không thể tải ảnh lên. Hãy kiểm tra mạng và thử lại.');
    }
  }
}
