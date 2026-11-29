import 'package:flutter/foundation.dart';

import 'models/models.dart';
import 'services/api_service.dart';

class AppState extends ChangeNotifier {
  AppState({ApiService? api}) : api = api ?? ApiService();

  final ApiService api;
  AuthUser? user;
  List<Project> projects = const [];
  String? selectedProjectId;
  bool booting = true;
  int dataRevision = 0;

  Project? get selectedProject {
    for (final project in projects) {
      if (project.id == selectedProjectId) return project;
    }
    return projects.isEmpty ? null : projects.first;
  }

  Future<void> initialize() async {
    try {
      await api.restoreToken();
      if (api.token != null) {
        final restoredUser = await api.getMe();
        if (restoredUser.role == 'CONTRACTOR') {
          user = restoredUser;
          await refreshProjects(notify: false);
        } else {
          await api.logout();
        }
      }
    } on ApiException catch (error) {
      if (error.statusCode == 401 || error.statusCode == 403) await api.logout();
    } catch (_) {
      // A network outage should not prevent the user from reaching the login form.
    } finally {
      booting = false;
      notifyListeners();
    }
  }

  Future<void> signIn(String username, String password) async {
    final signedInUser = await api.login(username, password);
    if (signedInUser.role != 'CONTRACTOR') {
      await api.logout();
      throw const ApiException('Ứng dụng này dành cho tài khoản Chủ thầu.');
    }
    user = signedInUser;
    notifyListeners();
    try {
      await refreshProjects(notify: false);
    } catch (_) {
      projects = const [];
      selectedProjectId = null;
    }
    notifyListeners();
  }

  Future<void> signOut() async {
    await api.logout();
    user = null;
    projects = const [];
    selectedProjectId = null;
    notifyListeners();
  }

  Future<void> refreshProjects({bool notify = true}) async {
    projects = await api.getProjects();
    if (!projects.any((project) => project.id == selectedProjectId)) {
      selectedProjectId = projects.isEmpty ? null : projects.first.id;
    }
    if (notify) notifyListeners();
  }

  void selectProject(String id) {
    if (id == selectedProjectId) return;
    selectedProjectId = id;
    notifyListeners();
  }

  void dataChanged() {
    dataRevision += 1;
    notifyListeners();
  }
}
