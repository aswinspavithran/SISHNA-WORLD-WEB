# TASK-005 — Local save system
- Status: DONE (local scope) | Branch: develop | Commit: 9dcf8e1
- Files: lib/save/{types,db,autosave}.ts, stores/{game,profile,settings}Store.ts, SettingsPanel import/export
- Verified: build passes; separate IndexedDB namespaces (sishna_world__sishna_player_save vs __aswin_developer_save);
  12s dirty autosave + visibilitychange save; export/import/reset in Settings
- Pending: Firestore cloud sync (needs Firebase env — tracked under TASK-019 deployment)
- Bugs: none known
- Next: cloud sync design when Firebase credentials exist
