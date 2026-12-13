# Nextin BiliClean V2.0

Public repository; targeted JSON ad and member-shop UI filtering. No external runtime dependencies, no account changes, no safety or age-control changes.

Import URL: https://raw.githubusercontent.com/SuperRaySG/nextin-biliclean/main/Nextin-BiliClean.sgmodule

Disable previous overlapping Bilibili modules when testing this version; restore the previously verified navigation rule if necessary. Requires HTTPS rewrite, trusted CA and Rule mode. 1 Script, 3 exact hostnames. Binary mode off. The script is pinned to a commit to avoid stale script caches.

V2.0 includes member-shop bottom navigation, explicit mall card metadata, Story commercial anchor and nested live ad flag, plus a narrowly scoped alternative app hostname. Normal videos, unknown data, nonad live cards and safety controls are preserved. No title blacklist. Protobuf/gRPC not yet implemented; no device validation. Source references: UserC23/bilibili-ads-loon, teaoea/shell BilibiliEnhance README, app2smile/rules navigation behavior. Original implementation, not copied external scripts.

Run `node Nextin-BiliClean.test.js` locally. Latest synthetic run used V8 with a Node API compatibility shim; results in Nextin-BiliClean-test-results.txt.
